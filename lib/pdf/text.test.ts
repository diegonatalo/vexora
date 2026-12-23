// @vitest-environment node
import { Font } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import { FONT, FONT_BOLD } from "@/lib/pdf/fonts";
import { toPdfText, unsupportedCharacters } from "@/lib/pdf/text";

describe("toPdfText", () => {
  it.each([
    ["migração".normalize("NFD"), "migração"],
    ["≥ 30% e ≤ 5", ">= 30% e <= 5"],
    ["A → B ← C ↔ D", "A -> B <- C <-> D"],
    ["−5% e pós‑venda", "-5% e pós-venda"],
    ["● um ▪ dois \uf0b7 três", "• um • dois • três"],
    ["✓ feito", "• feito"],
    ["✔️ feito", "• feito"],
    ["R$\u00a010\u202fmil\u2003a\tb", "R$ 10 mil a b"],
    ["in\u200bvi\u00adsí\ufeffvel", "invisível"],
    ["linha 1\r\nlinha 2\u2028linha 3", "linha 1\nlinha 2\nlinha 3"],
    ["ﬁnanças em μs", "finanças em µs"],
    ["Ação – “ótimo” — R$ 5 € • nº 1ª", "Ação – “ótimo” — R$ 5 € • nº 1ª"],
  ])("%j -> %j", (input, expected) => {
    expect(toPdfText(input)).toBe(expected);
    expect(unsupportedCharacters(input)).toEqual([]);
  });

  it("não junta símbolos de sentido diferente: o vazio continua de fora", () => {
    expect(toPdfText("●●○")).toBe("••○");
    expect(unsupportedCharacters("●●○")).toEqual(["○"]);
  });
});

describe("unsupportedCharacters", () => {
  it("lista cada caractere uma vez, com o acento que não tem letra composta", () => {
    expect(unsupportedCharacters("Łukasz Łódź 😀 x̄ ok")).toEqual(["Ł", "ź", "😀", "x̄"]);
  });

  // A lista de `text.ts` é escrita à mão: aqui quem manda é a biblioteca do PDF.
  it.each([FONT, FONT_BOLD])("concorda com os caracteres que %s tem", async (fontFamily) => {
    await Font.load({ fontFamily });
    const font = Font.getFont({ fontFamily })?.data as unknown as {
      hasGlyphForCodePoint(codePoint: number): boolean;
    };
    const wrong: string[] = [];
    for (let code = 0x20; code <= 0xffff; code++) {
      const isSurrogate = code >= 0xd800 && code <= 0xdfff;
      // A biblioteca aceita os controles U+0080–U+009F porque lê o número como WinAnsi.
      const isControl = code >= 0x7f && code <= 0x9f;
      if (isSurrogate || isControl) continue;
      const character = String.fromCharCode(code);
      // Só quem `toPdfText` deixa como está chega à fonte.
      if (toPdfText(character) !== character) continue;
      if ((unsupportedCharacters(character).length === 0) !== font.hasGlyphForCodePoint(code)) {
        wrong.push(`U+${code.toString(16)}`);
      }
    }
    expect(wrong).toEqual([]);
  });
});
