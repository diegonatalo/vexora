/**
 * O que a Helvetica padrão do PDF consegue escrever: ela usa a codificação
 * WinAnsi, e um caractere fora dela sai trocado por outro, sem erro nenhum.
 * `text.test.ts` compara esta lista com a da biblioteca que gera o PDF.
 */
const SUPPORTED =
  /^[\n\u0020-\u007e\u00a0-\u00ff\u2010\u2011\u202fŒœŠšŸŽžƒˆ˜–—‘’‚“”„†‡•…‰‹›€™]*$/;

/**
 * Símbolos comuns que a fonte não tem e o equivalente que diz a mesma coisa.
 * Fica de fora o que mudaria de sentido: em "●●○", o vazio não pode virar "•".
 */
const REPLACEMENTS: readonly (readonly [RegExp, string])[] = [
  [/≥|⩾/g, ">="],
  [/≤|⩽/g, "<="],
  [/≈/g, "~"],
  [/→|⟶|➔|➙|➜|➝|➞|➡/g, "->"],
  [/←|⟵|⬅/g, "<-"],
  [/↔/g, "<->"],
  [/⇒/g, "=>"],
  [/[\u2010-\u2012\u2212]/g, "-"], // hifens especiais, traço de algarismo e sinal de menos
  [/\u2015/g, "—"],
  // marcadores de lista, inclusive os do Word (U+F0B7 e U+F0A7)
  [/[●∙⦁‣▪■◆▶►▸➤➢\uf0b7\uf0a7]/g, "•"],
  [/[✓✔☑✅]/g, "•"],
  [/[◦⁃]/g, "-"],
  [/⋅/g, "·"],
  [/[⁄∕]/g, "/"],
  [/′/g, "'"],
  [/″/g, '"'],
  [/ʼ/g, "’"],
  [/μ/g, "µ"], // a letra grega e o símbolo de micro (só o segundo existe na fonte)
  [/ﬀ/g, "ff"],
  [/ﬁ/g, "fi"],
  [/ﬂ/g, "fl"],
  [/ﬃ/g, "ffi"],
  [/ﬄ/g, "ffl"],
];

/**
 * O texto como ele vai para o PDF: acentos compostos (NFC), espaços e hifens
 * comuns, sem caracteres invisíveis e com os símbolos trocados. O que a pessoa
 * digitou no perfil não muda.
 */
export function toPdfText(text: string): string {
  const clean = text
    .replace(/\r\n?|[\v\f\u0085\u2028\u2029]/g, "\n")
    .replace(/[\t\p{Zs}]/gu, " ")
    .replace(/(?!\n)[\p{Cc}\p{Default_Ignorable_Code_Point}]/gu, "")
    .normalize("NFC");
  return REPLACEMENTS.reduce(
    (result, [symbol, replacement]) => result.replace(symbol, replacement),
    clean,
  );
}

/** Os caracteres (com os acentos soltos deles) que sairiam trocados, sem repetir. */
export function unsupportedCharacters(text: string): string[] {
  const characters = toPdfText(text).match(/[\s\S]\p{M}*/gu) ?? [];
  return [...new Set(characters.filter((c) => !SUPPORTED.test(c)))];
}
