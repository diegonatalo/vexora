// @vitest-environment node
import { eq, sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { assertDevDatabase } from "@/lib/dev-database";
import { sameProfile } from "@/lib/profile-input";
import { createEmptyProfile, type Profile } from "@/lib/schema";
import type { Account } from "@/types/account";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";

/*
 * saveProfile, checkProfileVersion e loadProfile contra um Postgres de verdade: a regra
 * de versão (`WHERE version = ...`), o `onConflictDoNothing` da primeira visita e o
 * filtro por `user_id`.
 *
 * Banco de TESTE, nunca o de produção: cada teste apaga as tabelas. No computador, ponha em
 * TEST_DATABASE_URL (.env.local) um banco descartável, local ou com nome terminado em _dev_test;
 * sem a variável, estes testes são pulados. No CI, é o Postgres descartável do ci.yml.
 */

// Lido antes dos imports simulados abaixo, que abrem a conexão com esta URL.
const { url } = vi.hoisted(() => {
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // sem .env.local (CI): as variáveis vêm do ambiente
  }
  return { url: process.env.TEST_DATABASE_URL };
});
if (url) assertDevDatabase(process.env, ["TEST_DATABASE_URL"]);
const sameAsApp = url === process.env.DATABASE_URL && !process.env.CI;

// Fora do Next, o `server-only` sempre lança: aqui ele não faz nada, como no servidor.
vi.mock("server-only", () => ({}));
// A conexão do app, trocada por uma com o banco de teste.
vi.mock("@/lib/db", async () => {
  const { Pool } = await import("pg");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const schema = await import("@/lib/db/schema");
  const pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL, max: 5 });
  return { db: drizzle(pool, { schema }) };
});
// A sessão vem do Better Auth pelos cabeçalhos da requisição; aqui, de quem o teste escolher.
const session = vi.hoisted(() => ({ user: null as Account | null }));
vi.mock("@/lib/session", () => ({ getCurrentUser: async () => session.user }));

import { checkProfileVersion, saveProfile } from "@/lib/data/actions";
import { loadProfile } from "@/lib/data/queries";
import { db } from "@/lib/db";
import { profiles, rateLimit, user } from "@/lib/db/schema";

const ana: Account = { id: "ana", name: "Ana", email: "ana@example.com" };
const bia: Account = { id: "bia", name: "Bia", email: "bia@example.com" };

const named = (profile: Profile, fullName: string): Profile => ({ ...profile, fullName });
const rowOf = async (userId: string) => (await db.select().from(profiles).where(eq(profiles.userId, userId)))[0];

describe.skipIf(!url || sameAsApp)("dados do currículo no Postgres", () => {
  beforeAll(async () => {
    // o mesmo `drizzle/` do deploy: o teste roda contra o schema de verdade
    await migrate(db, { migrationsFolder: "drizzle" });
  });

  afterAll(async () => {
    await db.$client.end();
  });

  beforeEach(async () => {
    await db.execute(sql`TRUNCATE "user", session, account, verification, rate_limit, profiles CASCADE`);
    await db.insert(user).values([ana, bia]);
    session.user = ana;
  });

  describe("loadProfile", () => {
    it("na primeira visita cria um currículo vazio, na versão 1", async () => {
      const first = await loadProfile(ana.id);
      expect(first.version).toBe(1);
      expect(first.profile.fullName).toBe("");
      expect(await loadProfile(ana.id)).toEqual(first);
    });

    it("duas primeiras visitas ao mesmo tempo criam um currículo só", async () => {
      const [a, b] = await Promise.all([loadProfile(ana.id), loadProfile(ana.id)]);
      expect(a.profile.id).toBe(b.profile.id);
      expect(await db.select().from(profiles).where(eq(profiles.userId, ana.id))).toHaveLength(1);
    });
  });

  it("um currículo ilegível não abre vazio nem é trocado por outro", async () => {
    const { profile, version } = await loadProfile(ana.id);
    const broken = { ...profile, experiences: "ilegível" } as unknown as Profile;
    await db.update(profiles).set({ data: broken }).where(eq(profiles.userId, ana.id));
    await expect(loadProfile(ana.id)).rejects.toThrow("não pôde ser lido");
    expect((await rowOf(ana.id)).data).toEqual(broken);
    expect((await rowOf(ana.id)).version).toBe(version);
  });

  describe("saveProfile", () => {
    it("com a versão certa grava e sobe a versão", async () => {
      const { profile, version } = await loadProfile(ana.id);
      expect(await saveProfile(ana.id, named(profile, "Ana Souza"), version)).toEqual({
        status: "saved",
        version: 2,
        discarded: [],
      });
      expect(await saveProfile(ana.id, named(profile, "Ana S."), 2)).toMatchObject({ status: "saved", version: 3 });
      const row = await rowOf(ana.id);
      expect(row.version).toBe(3);
      expect(row.data.fullName).toBe("Ana S.");
    });

    it("com uma versão velha não grava e devolve o que está salvo", async () => {
      const { profile, version } = await loadProfile(ana.id);
      await saveProfile(ana.id, named(profile, "Outra aba"), version);

      const result = await saveProfile(ana.id, named(profile, "Aba antiga"), version);
      expect(result).toMatchObject({ status: "conflict", version: 2, profile: { fullName: "Outra aba" } });
      expect((await rowOf(ana.id)).data.fullName).toBe("Outra aba");
    });

    it("resposta perdida: o conflito devolve o perfil que a própria aba gravou, reconhecível por ela", async () => {
      const { profile, version } = await loadProfile(ana.id);
      // como o formulário guarda: texto com espaço no fim e e-mail pela metade
      const typed = { ...profile, fullName: "Ana Souza ", email: "ana@" };
      // o e-mail inválido não é guardado, e a resposta diz isso
      expect(await saveProfile(ana.id, typed, version)).toEqual({ status: "saved", version: 2, discarded: ["E-mail"] });

      // a resposta se perdeu: a aba tenta de novo com a versão antiga
      const result = await saveProfile(ana.id, typed, version);
      if (result.status !== "conflict") throw new Error(`esperava conflito, veio ${result.status}`);
      expect(result.version).toBe(2);
      // o jsonb não guarda a ordem das chaves e o servidor gravou o texto aparado:
      // comparar o JSON cru nunca casaria; a comparação da tela casa
      expect(JSON.stringify(result.profile)).not.toBe(JSON.stringify(typed));
      expect(sameProfile(result.profile, typed)).toBe(true);
      expect(sameProfile(result.profile, { ...typed, fullName: "Outra" })).toBe(false);
      // e volta na ordem do schema, como o loadProfile
      expect(Object.keys(result.profile)).toEqual(Object.keys((await loadProfile(ana.id)).profile));
    });

    it("outra conta não toca no currículo, nem com o id e a versão dele", async () => {
      const { profile, version } = await loadProfile(ana.id);
      await loadProfile(bia.id);
      session.user = bia;

      expect(await saveProfile(bia.id, named(profile, "Bia invadindo"), version)).toEqual({ status: "invalid" });
      const row = await rowOf(ana.id);
      expect(row.version).toBe(1);
      expect(row.data.fullName).toBe("");
    });

    it("sem sessão ou com outra conta no navegador, recusa sem gravar", async () => {
      const { profile, version } = await loadProfile(ana.id);
      session.user = null;
      expect(await saveProfile(ana.id, named(profile, "X"), version)).toEqual({ status: "unauthorized" });
      session.user = bia;
      expect(await saveProfile(ana.id, named(profile, "X"), version)).toEqual({ status: "account_changed" });
      expect((await rowOf(ana.id)).version).toBe(1);
    });

    it("passando do limite de salvamentos da conta, devolve busy sem gravar; a outra conta segue", async () => {
      const { profile, version } = await loadProfile(ana.id);
      await loadProfile(bia.id);
      // a conta já gastou a janela inteira
      await db
        .insert(rateLimit)
        .values({ id: "r1", key: writeLimitKey(ana.id), count: WRITE_RATE.max, lastRequest: Date.now() });

      expect(await saveProfile(ana.id, named(profile, "Script"), version)).toEqual({ status: "busy" });
      expect((await rowOf(ana.id)).version).toBe(1);

      session.user = bia;
      const other = await loadProfile(bia.id);
      expect(await saveProfile(bia.id, named(other.profile, "Bia"), other.version)).toMatchObject({ status: "saved" });
    });

    it("cada salvamento conta no limite da conta", async () => {
      const { profile, version } = await loadProfile(ana.id);
      await saveProfile(ana.id, named(profile, "Ana"), version);
      const [row] = await db.select().from(rateLimit).where(eq(rateLimit.key, writeLimitKey(ana.id)));
      expect(row.count).toBe(1);
    });

    it("recusa versão inválida e perfil que não é currículo", async () => {
      const { profile } = await loadProfile(ana.id);
      expect(await saveProfile(ana.id, profile, 0)).toEqual({ status: "invalid" });
      expect(await saveProfile(ana.id, "nada", 1)).toEqual({ status: "invalid" });
      expect(await saveProfile(ana.id, { ...createEmptyProfile(), id: "outro" }, 1)).toEqual({ status: "invalid" });
    });
  });

  describe("checkProfileVersion", () => {
    it("em dia não devolve o currículo; depois de outro salvamento devolve o salvo", async () => {
      const { profile, version } = await loadProfile(ana.id);
      expect(await checkProfileVersion(ana.id, version)).toEqual({ status: "current" });

      await saveProfile(ana.id, named(profile, "Outra aba"), version);
      expect(await checkProfileVersion(ana.id, version)).toMatchObject({
        status: "newer",
        version: 2,
        profile: { fullName: "Outra aba" },
      });
      expect(await checkProfileVersion(ana.id, 2)).toEqual({ status: "current" });
    });

    it("só olha o currículo da própria conta", async () => {
      const { profile, version } = await loadProfile(ana.id);
      await saveProfile(ana.id, named(profile, "Ana"), version);
      await loadProfile(bia.id);
      session.user = bia;
      expect(await checkProfileVersion(bia.id, 1)).toEqual({ status: "current" });
      expect(await checkProfileVersion(ana.id, 1)).toEqual({ status: "account_changed" });
    });
  });
});
