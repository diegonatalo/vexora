import { LIMITS, profileSchema, type Profile } from "@/lib/schema";
import { sanitize } from "@/lib/sanitize";

/** O perfil salvo e a versão dele, que a tela manda de volta ao salvar. */
export type SavedProfile = { profile: Profile; version: number };

/**
 * Resposta de um salvamento. Os casos esperados voltam como resultado (não como erro),
 * para a tela mostrar a saída certa: no conflito vem o que está salvo, para a pessoa
 * escolher sem perder o que digitou; sessão expirada, outra conta e dado inválido têm
 * cada um a sua mensagem; `busy` é salvamento demais em pouco tempo (`WRITE_RATE`).
 * Só falha inesperada (rede, banco) chega como exceção.
 */
export type SaveResult =
  | { status: "saved"; version: number }
  | { status: "conflict"; version: number; profile: Profile }
  | { status: "unauthorized" }
  | { status: "account_changed" }
  | { status: "invalid" }
  | { status: "busy" };

/**
 * Resposta da conferência feita quando a aba volta ao primeiro plano: `current` se a
 * versão da tela ainda é a salva; `newer` com o que está salvo se outra aba ou aparelho
 * salvou depois. Sessão expirada e outra conta voltam como no salvamento.
 */
export type VersionCheck =
  | { status: "current" }
  | { status: "newer"; version: number; profile: Profile }
  | { status: "unauthorized" }
  | { status: "account_changed" };

/**
 * O perfil que chegou do navegador, pronto para gravar, ou `null` se não serve.
 * Rascunhos são salvos enquanto a pessoa digita, então um campo pela metade
 * (data, e-mail) é esvaziado em vez de recusar tudo (lib/sanitize.ts).
 * Acima de `LIMITS.profileBytes` é recusado antes de qualquer validação.
 */
export function parseProfileInput(input: unknown): Profile | null {
  let json: string | undefined;
  try {
    json = JSON.stringify(input);
  } catch {
    return null;
  }
  if (json === undefined || new TextEncoder().encode(json).length > LIMITS.profileBytes) return null;
  return sanitize(profileSchema, input);
}

/** Versão de salvamento válida (inteiro positivo), ou `null`. */
export function parseVersion(input: unknown): number | null {
  return typeof input === "number" && Number.isSafeInteger(input) && input > 0 ? input : null;
}

/** JSON com as chaves dos objetos em ordem alfabética: a ordem em que chegaram não conta. */
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner: unknown) =>
    inner && typeof inner === "object" && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : inner,
  );
}

/**
 * Se dois perfis gravam o mesmo currículo. Compara como o servidor grava
 * (`parseProfileInput`: textos aparados, campos pela metade esvaziados) e sem
 * depender da ordem das chaves, que o `jsonb` do Postgres não preserva.
 */
export function sameProfile(a: unknown, b: unknown): boolean {
  return stableJson(parseProfileInput(a) ?? a) === stableJson(parseProfileInput(b) ?? b);
}
