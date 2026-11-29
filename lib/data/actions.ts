"use server";

import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { parseProfileInput, parseVersion, type SaveResult } from "@/lib/profile-input";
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

async function requireUserId(owner: unknown) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sessão expirada. Entre de novo.");
  if (user.id !== owner) throw new Error("Outra conta entrou neste navegador.");
  return user.id;
}

/**
 * Grava o perfil inteiro se ninguém salvou depois da versão que a tela tem.
 * Se outra aba ou aparelho salvou antes, devolve `conflict` e não grava nada:
 * a tela antiga nunca apaga o que foi salvo em outro lugar.
 */
export async function saveProfile(owner: unknown, input: unknown, baseVersion: unknown): Promise<SaveResult> {
  const userId = await requireUserId(owner);
  const profile = parseProfileInput(input);
  const version = parseVersion(baseVersion);
  if (!profile || version === null) throw new Error("Dados inválidos.");

  const [row] = await db
    .update(profiles)
    .set({ data: profile, version: sql`${profiles.version} + 1` })
    .where(and(eq(profiles.userId, userId), eq(profiles.id, profile.id), eq(profiles.version, version)))
    .returning({ version: profiles.version });
  return row ? { status: "saved", version: row.version } : { status: "conflict" };
}
