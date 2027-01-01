import { isValidLink, TEXT_LIMITS, type Profile } from "@/lib/schema";

/** Corta o texto no limite sem deixar meio emoji no fim (o Postgres recusa). */
export function limitText(text: string, limit: number): string {
  return text.length <= limit ? text : text.slice(0, limit).replace(/[\uD800-\uDBFF]$/, "");
}

/** Formata a digitação como MM/AAAA: "032022" -> "03/2022", e "3/2022" -> "03/2022". */
export function maskMonthYear(input: string): string {
  // Um dígito só antes do separador é o mês sem o zero.
  const padded = input.replace(/^\s*([1-9])\s*[/.-]/, "0$1");
  const digits = padded.replace(/\D/g, "").slice(0, 6);
  return digits.length <= 2
    ? digits
    : `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

/** Só DDD e número: tira o +55, o 0 da discagem e o código da operadora (0 15 11...). */
function nationalDigits(input: string): string {
  const digits = input.replace(/\D/g, "");
  const local = digits.replace(/^0+/, "");
  const hasTrunk = local !== digits;
  // Sem o "+", 55 também é um DDD (Santa Maria): só é o país quando sobra dígito,
  // e "(55) 9..." com um dígito a mais é o número já completo recebendo outra tecla.
  const hasCountry =
    local.startsWith("55") &&
    (/^\D*\+/.test(input) ||
      local.length >= 13 ||
      (local.length === 12 && !input.startsWith("(55) 9")));
  return hasCountry || (hasTrunk && local.length >= 12)
    ? local.slice(2).replace(/^0+/, "")
    : local;
}

/** O número de outro país, a partir do "+" ("(+351) 912..."), ou null se for brasileiro. */
function foreignPhone(input: string): string | null {
  const written = /^\D*?(\(?\+\D*\d.*)$/.exec(input)?.[1];
  return written && !written.replace(/\D/g, "").startsWith("55") ? written : null;
}

/**
 * Formata a digitação como telefone: "11987654321" -> "(11) 98765-4321".
 * Aceita o número colado com +55 ou com 0 na frente. O de outro país
 * ("+351 912 345 678") fica como a pessoa escreveu, até o limite do schema.
 */
export function maskPhone(input: string): string {
  // Começo de um "+55" digitado: fica na tela até chegar o DDD.
  const prefix = input.trim();
  if (/^\+5{0,2}$/.test(prefix)) return prefix;
  const foreign = foreignPhone(input);
  if (foreign) return limitText(foreign, TEXT_LIMITS.phone);
  const d = nationalDigits(input).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const middle = d.length <= 10 ? 6 : 7;
  const start = `(${d.slice(0, 2)}) ${d.slice(2, middle)}`;
  return d.length <= middle ? start : `${start}-${d.slice(middle)}`;
}

/** O caractere que `input` tem a mais que `shown`, em qualquer posição, ou null. */
function addedCharacter(shown: string, input: string): string | null {
  if (input.length !== shown.length + 1) return null;
  let at = 0;
  while (at < shown.length && shown[at] === input[at]) at++;
  return input.slice(at + 1) === shown.slice(at) ? input[at] : null;
}

/**
 * O telefone depois de uma mudança no campo: com o número completo (11 dígitos), um
 * dígito a mais não entra, em vez de empurrar o último para fora. "(55) 1..." ainda
 * não está completo: é o país de um número digitado sem o "+". O de outro país para no
 * limite de tamanho, do mesmo jeito.
 */
export function changePhone(shown: string, input: string): string {
  const added = addedCharacter(shown, input);
  if (added === null) return maskPhone(input);
  if (foreignPhone(shown)) return shown.length >= TEXT_LIMITS.phone ? shown : maskPhone(input);
  const digits = shown.replace(/\D/g, "");
  const complete = digits.length === 11 && !/^55[^9]/.test(digits);
  return complete && /\d/.test(added) ? shown : maskPhone(input);
}

/** O endereço de um perfil sem o que vem depois dele: o rastreio (`?utm_…`) de quem compartilha e a âncora. */
export const withoutParams = (url: string): string => url.replace(/[?#].*$/, "");

export type LinkKind = keyof Profile["links"];

/**
 * O endereço que cada campo espera: o domínio da rede com um usuário (uma empresa ou a página
 * inicial não servem) ou, no portfólio, um site. Em nenhum deles cabe um e-mail ("https://ana@…").
 */
const LINK_ADDRESS: Record<LinkKind, RegExp> = {
  // "www.", "br." e "m." são o mesmo LinkedIn; "mwlite" é o do navegador do celular
  linkedin: /^https?:\/\/(?:[a-z]{1,3}\.)?linkedin\.com\/(?:mwlite\/(?:profile\/)?)?(?:in|pub)\/[^\s/?#@:]+(?:[/?#]\S*)?$/i,
  github: /^https?:\/\/(?:www\.)?github\.com\/[a-z\d][\w-]*(?:[/?#]\S*)?$/i,
  portfolio: /^https?:\/\/[^\s/?#@]+\.[^\s/?#@]+(?:[/?#].*)?$/i,
};

/** O link é do lugar certo para o campo, além de ser um endereço que o servidor guarda. */
export const isRecognizedLink = (kind: LinkKind, url: string): boolean =>
  LINK_ADDRESS[kind].test(url) && isValidLink(kind, url);

/** Só o usuário: "ana-souza", "@ana-souza" e, no LinkedIn, "in/ana-souza" (também com o https:// na frente). */
const USERNAME = {
  linkedin: /^(?:(?:https?:\/\/)?\/*in\/+|\/*)@?([\p{L}\p{N}_%-]+)\/*$/iu,
  github: /^\/*@?([\w-]+)\/*$/,
};

const PROFILE_BASE = { linkedin: "https://linkedin.com/in/", github: "https://github.com/" };

const withHttps = (text: string) => (/^https?:\/\//i.test(text) ? text : `https://${text.replace(/^\/+/, "")}`);

/**
 * O link de um campo, completo: ganha o https://, e nos perfis também sai do usuário sozinho e
 * perde o rastreio. O que não dá para entender (um nome com espaço, um e-mail, outro site no
 * lugar do perfil) fica como foi digitado, e o campo avisa (`lib/editor-schema.ts`).
 */
export function normalizeLink(kind: LinkKind, input: string): string {
  const typed = input.trim();
  if (kind === "portfolio") {
    const site = withHttps(typed);
    return isRecognizedLink(kind, site) ? site : typed;
  }
  const text = withoutParams(typed);
  const username = USERNAME[kind].exec(text)?.[1];
  const profile = username ? PROFILE_BASE[kind] + username : withHttps(text);
  return isRecognizedLink(kind, profile) ? profile : typed;
}

const LINK_KINDS: LinkKind[] = ["linkedin", "github", "portfolio"];

/** Os links preenchidos que não são do lugar certo. */
export const unrecognizedLinks = (links: Profile["links"]): LinkKind[] =>
  LINK_KINDS.filter((kind) => links[kind].trim() !== "" && !isRecognizedLink(kind, links[kind]));
