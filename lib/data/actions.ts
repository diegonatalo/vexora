"use server";

import { and, eq, sql } from "drizzle-orm";
import { consumeRateLimit } from "@/lib/account-rate-limit";
import { buildDataExport, type DataExport } from "@/lib/data-export";
import { db } from "@/lib/db";
import { profiles, user as users } from "@/lib/db/schema";
import { loadNewerProfile, toSaved } from "@/lib/data/queries";
import { parseProfileDraft, parseVersion, type SaveResult, type VersionCheck } from "@/lib/profile-input";
import { getCurrentUser } from "@/lib/session";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";

/*
 * Cada ação confere a sessão de novo e valida o que chegou: elas são endpoints
 * públicos, e o navegador pode mandar qualquer coisa. Toda escrita é limitada
 * às linhas da própria pessoa (user_id).
 *
 * O primeiro argumento é a conta para a qual a tela foi carregada. Ele não dá
 * acesso a nada: só faz a ação recusar quando outra conta entrou em outra aba,
 * em vez de gravar o currículo de uma pessoa na conta da outra.
 *
 * Cada salvamento conta no limite da conta (`WRITE_RATE`, `lib/account-rate-limit.ts`)
 * antes de validar ou gravar: passando dele, a ação devolve `busy` sem tocar no perfil.
 */

/**
 * Grava o perfil inteiro se ninguém salvou depois da versão que a tela tem.
 * Se outra aba ou aparelho salvou antes, não grava nada e devolve `conflict` com o
 * que está salvo: a tela antiga nunca apaga o que foi salvo em outro lugar, e a
 * pessoa decide entre o salvo e o desta aba sem perder o que digitou.
 * Um campo inválido não é guardado, e a resposta diz qual (`discarded`).
 */
export async function saveProfile(owner: unknown, input: unknown, baseVersion: unknown): Promise<SaveResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "unauthorized" };
  if (user.id !== owner) return { status: "account_changed" };
  const userId = user.id;
  if (!(await consumeRateLimit(writeLimitKey(userId), WRITE_RATE))) return { status: "busy" };
  const draft = parseProfileDraft(input);
  const version = parseVersion(baseVersion);
  if (!draft || version === null) return { status: "invalid" };
  const { profile, discarded } = draft;

  const [row] = await db
    .update(profiles)
    .set({ data: profile, version: sql`${profiles.version} + 1` })
    .where(and(eq(profiles.userId, userId), eq(profiles.id, profile.id), eq(profiles.version, version)))
    .returning({ version: profiles.version });
  if (row) return { status: "saved", version: row.version, discarded };

  const [current] = await db
    .select()
    .from(profiles)
    .where(and(eq(profiles.userId, userId), eq(profiles.id, profile.id)));
  // Sem a linha deste perfil na conta, o que chegou não é um currículo desta pessoa.
  return current ? { status: "conflict", ...toSaved(current) } : { status: "invalid" };
}

/**
 * Confere se outra aba ou aparelho salvou depois da versão que a tela tem. A tela
 * chama ao voltar ao primeiro plano, para avisar antes de a pessoa editar algo velho.
 */
export async function checkProfileVersion(owner: unknown, baseVersion: unknown): Promise<VersionCheck> {
  const user = await getCurrentUser();
  if (!user) return { status: "unauthorized" };
  if (user.id !== owner) return { status: "account_changed" };
  const version = parseVersion(baseVersion);
  if (version === null) return { status: "current" };
  const newer = await loadNewerProfile(user.id, version);
  return newer ? { status: "newer", ...newer } : { status: "current" };
}

/** Resposta de "Baixar meus dados": o arquivo, ou o motivo de não sair. */
export type DataExportResult =
  | { status: "ok"; data: DataExport }
  | { status: "unauthorized" }
  | { status: "account_changed" };

/** Tudo o que a conta guarda no banco, para a pessoa baixar (lib/data-export.ts). */
export async function exportMyData(owner: unknown): Promise<DataExportResult> {
  const current = await getCurrentUser();
  if (!current) return { status: "unauthorized" };
  if (current.id !== owner) return { status: "account_changed" };
  const [account] = await db
    .select({ name: users.name, email: users.email, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, current.id));
  if (!account) return { status: "unauthorized" };
  const [row] = await db.select().from(profiles).where(eq(profiles.userId, current.id)).limit(1);
  return { status: "ok", data: buildDataExport(account, row ? toSaved(row).profile : null, new Date()) };
}
