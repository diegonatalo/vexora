import { fieldLabel } from "@/lib/field-labels";
import { isRecognizedLink, normalizeLink } from "@/lib/mask";
import { createEmptyProfile, LIMITS, profileSchema, type Profile } from "@/lib/schema";
import { sanitize } from "@/lib/sanitize";

/** O perfil salvo e a versão dele, que a tela manda de volta ao salvar. */
export type SavedProfile = { profile: Profile; version: number };

/**
 * Resposta de um salvamento. Os casos esperados voltam como resultado (não como erro),
 * para a tela mostrar a saída certa: no conflito vem o que está salvo, para a pessoa
 * escolher sem perder o que digitou; sessão expirada, outra conta e dado inválido têm
 * cada um a sua mensagem; `busy` é salvamento demais em pouco tempo (`WRITE_RATE`).
 * Só falha inesperada (rede, banco) chega como exceção.
 * Em `saved`, `discarded` traz os campos inválidos que não foram guardados, com o nome
 * que têm na tela ("E-mail", "Experiência 2 (Fim)").
 */
export type SaveResult =
  | { status: "saved"; version: number; discarded: string[] }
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
 * (data, e-mail) é esvaziado em vez de recusar tudo (lib/sanitize.ts), e `discarded`
 * diz quais foram. Acima de `LIMITS.profileBytes` é recusado antes de qualquer validação.
 */
export function parseProfileDraft(input: unknown): { profile: Profile; discarded: string[] } | null {
  let json: string | undefined;
  try {
    json = JSON.stringify(input);
  } catch {
    return null;
  }
  if (json === undefined || new TextEncoder().encode(json).length > LIMITS.profileBytes) return null;
  const discarded = new Set<string>();
  const profile = sanitize(profileSchema, input, (path) => discarded.add(fieldLabel(path)));
  return profile && { profile, discarded: [...discarded] };
}

/** Só o perfil de `parseProfileDraft`. */
export function parseProfileInput(input: unknown): Profile | null {
  return parseProfileDraft(input)?.profile ?? null;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * O LinkedIn salvo. Por um tempo, "in/ana" digitado no campo foi guardado como "https://in/ana",
 * que não abre: volta como o endereço certo. Qualquer outro fica como estava.
 */
function repairLinkedin(stored: unknown): unknown {
  if (typeof stored !== "string") return stored;
  const repaired = normalizeLink("linkedin", stored);
  return !isRecognizedLink("linkedin", stored) && isRecognizedLink("linkedin", repaired) ? repaired : stored;
}

/**
 * O perfil como está no banco. O que foi gravado antes de um campo existir ganha o padrão
 * dele, e o resto fica como estava. `null` se não dá para ler: quem chama não pode trocar
 * por um vazio, porque a próxima edição gravaria por cima do original.
 */
export function parseStoredProfile(data: unknown): Profile | null {
  // sem o id não é um perfil: completar com o padrão o abriria vazio
  if (!isRecord(data) || typeof data.id !== "string") return null;
  const empty = createEmptyProfile();
  const links = isRecord(data.links) ? { ...empty.links, ...data.links } : null;
  return parseProfileInput({
    ...empty,
    ...data,
    links: links ? { ...links, linkedin: repairLinkedin(links.linkedin) } : (data.links ?? empty.links),
  });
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
