"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { loadNewerProfile } from "@/lib/data/queries";
import { parseProfileInput, parseVersion, type SaveResult, type VersionCheck } from "@/lib/profile-input";
import { getCurrentUser } from "@/lib/session";

/*
 * Cada ação confere a sessão de novo e valida o que chegou: elas são endpoints
 * públicos, e o navegador pode mandar qualquer coisa. Toda escrita é limitada
 * às linhas da própria pessoa (user_id).
 *
 * O primeiro argumento é a conta para a qual a tela foi carregada. Ele não dá
 * acesso a nada: só faz a ação recusar quando outra conta entrou em outra aba,
 * em vez de gravar o currículo de uma pessoa na conta da outra.
 */

/**
 * Grava o perfil inteiro se ninguém salvou depois da versão que a tela tem.
 * Se outra aba ou aparelho salvou antes, não grava nada e devolve `conflict` com o
 * que está salvo: a tela antiga nunca apaga o que foi salvo em outro lugar, e a
 * pessoa decide entre o salvo e o desta aba sem perder o que digitou.
 */
export async function saveProfile(owner: unknown, input: unknown, baseVersion: unknown): Promise<SaveResult> {
  const user = await getCurrentUser();
  if (!user) return { status: "unauthorized" };
  if (user.id !== owner) return { status: "account_changed" };
  const userId = user.id;
  const profile = parseProfileInput(input);
  const version = parseVersion(baseVersion);
  if (!profile || version === null) return { status: "invalid" };

  const [row] = await db
    .update(profiles)
    .set({ data: profile, version: sql`${profiles.version} + 1` })
    .where(and(eq(profiles.userId, userId), eq(profiles.id, profile.id), eq(profiles.version, version)))
    .returning({ version: profiles.version });
  if (row) return { status: "saved", version: row.version };

  const [current] = await db
    .select({ version: profiles.version, data: profiles.data })
    .from(profiles)
    .where(and(eq(profiles.userId, userId), eq(profiles.id, profile.id)));
  // Sem a linha deste perfil na conta, o que chegou não é um currículo desta pessoa.
  return current ? { status: "conflict", version: current.version, profile: current.data } : { status: "invalid" };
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
