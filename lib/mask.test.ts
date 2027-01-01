import { describe, expect, it } from "vitest";
import {
  isRecognizedLink,
  normalizeLink,
  unrecognizedLinks,
  changePhone,
  limitText,
  maskMonthYear,
  maskPhone,
} from "@/lib/mask";

describe("limitText", () => {
  it.each([
    ["abc", "abc"],
    ["abcd", "abcd"],
    ["abcde", "abcd"],
    ["abc😀", "abc"],
    ["ab😀c", "ab😀"],
  ])("%j -> %j", (input, expected) => {
    expect(limitText(input, 4)).toBe(expected);
  });
});

describe("mascaraMesAno", () => {
  it.each([
    ["", ""],
    ["0", "0"],
    ["03", "03"],
    ["031", "03/1"],
    ["032022", "03/2022"],
    ["03/2022", "03/2022"],
    ["03/20222", "03/2022"],
    ["ab03c2022", "03/2022"],
    ["03/", "03"],
    // mês sem o zero, digitado ou colado
    ["3/", "03"],
    ["3/2022", "03/2022"],
    ["3-2022", "03/2022"],
    ["12/2022", "12/2022"],
  ])("%j -> %j", (input, expected) => {
    expect(maskMonthYear(input)).toBe(expected);
  });
});

describe("mascaraTelefone", () => {
  it.each([
    ["", ""],
    ["1", "(1"],
    ["11", "(11"],
    ["119", "(11) 9"],
    ["119876", "(11) 9876"],
    ["1198765", "(11) 9876-5"],
    ["1198765432", "(11) 9876-5432"],
    ["11987654321", "(11) 98765-4321"],
    ["(11) 98765-4321", "(11) 98765-4321"],
    ["119876543219999", "(11) 98765-4321"],
    ["abc", ""],
    // colado com o código do país
    ["+55 11 98765-4321", "(11) 98765-4321"],
    ["+5511987654321", "(11) 98765-4321"],
    ["(+55) (11) 98765-4321", "(11) 98765-4321"],
    ["+55 (011) 98765-4321", "(11) 98765-4321"],
    ["5511987654321", "(11) 98765-4321"],
    ["551134567890", "(11) 3456-7890"],
    ["(55) 11 98765-4321", "(11) 98765-4321"],
    ["0055 11 98765-4321", "(11) 98765-4321"],
    // colado com o 0 da discagem, com ou sem a operadora
    ["011 98765-4321", "(11) 98765-4321"],
    ["(011) 3456-7890", "(11) 3456-7890"],
    ["0 15 11 98765-4321", "(11) 98765-4321"],
    // 55 também é DDD
    ["55987654321", "(55) 98765-4321"],
    ["5534567890", "(55) 3456-7890"],
    ["+55 55 98765-4321", "(55) 98765-4321"],
    ["055 98765-4321", "(55) 98765-4321"],
    ["(55) 98765-43210", "(55) 98765-4321"],
    // de outro país: como a pessoa escreveu
    ["+351 912 345 678", "+351 912 345 678"],
    ["(+351) 912-345-678", "(+351) 912-345-678"],
    ["Tel.: +351 912 345 678", "+351 912 345 678"],
    ["+1 (212) 555-0123", "+1 (212) 555-0123"],
    ["+56 9 6123 4567", "+56 9 6123 4567"],
    ["+351 912 345 678, ramal 1234567890", "+351 912 345 678, ramal 123456"],
  ])("%j -> %j", (input, expected) => {
    expect(maskPhone(input)).toBe(expected);
  });

  it.each(["+5511987654321", "5511987654321", "011987654321", "11987654321"])(
    "dá o mesmo número digitando %s tecla por tecla",
    (typed) => {
      const value = [...typed].reduce((shown, key) => changePhone(shown, shown + key), "");
      expect(value).toBe("(11) 98765-4321");
    },
  );
});

describe("changePhone", () => {
  it.each(["+351 912 345 678", "+1 (212) 555-0123", "+54 9 11 2345-6789"])(
    "o número de outro país %s fica igual digitado tecla por tecla",
    (typed) => {
      expect([...typed].reduce((shown, key) => changePhone(shown, shown + key), "")).toBe(typed);
    },
  );

  it("no limite de tamanho, o número de outro país não perde o fim", () => {
    const full = "+351 912 345 678, ramal 123456";
    expect(changePhone(full, full.replace("912", "9012"))).toBe(full);
    expect(changePhone(full, full.replace("912", "92"))).toBe(full.replace("912", "92"));
  });

  it.each([
    ["(11) 98765-4321", "(11) 987650-4321"],
    ["(11) 98765-4321", "(11) 98765-43219"],
    ["(11) 98765-4321", "0(11) 98765-4321"],
    ["(55) 98765-4321", "(55) 987165-4321"],
  ])("número completo %j não aceita o dígito a mais de %j", (shown, input) => {
    expect(changePhone(shown, input)).toBe(shown);
  });

  it.each([
    // fixo com 10 dígitos ainda cresce
    ["(11) 3456-7890", "(11) 93456-7890", "(11) 93456-7890"],
    // apagar e trocar um dígito
    ["(11) 98765-4321", "(11) 9876-4321", "(11) 9876-4321"],
    ["(11) 98765-4321", "(11) 98769-4321", "(11) 98769-4321"],
    // outro número colado por cima do completo
    ["(11) 98765-4321", "+55 (21) 91234-5678", "(21) 91234-5678"],
    ["(11) 98765-4321", "021 91234-5678", "(21) 91234-5678"],
  ])("%j com %j vira %j", (shown, input, expected) => {
    expect(changePhone(shown, input)).toBe(expected);
  });
});

describe("links", () => {
  it.each([
    ["ana-souza", "https://linkedin.com/in/ana-souza"],
    ["@ana-souza", "https://linkedin.com/in/ana-souza"],
    ["  ana  ", "https://linkedin.com/in/ana"],
    ["in/ana-souza", "https://linkedin.com/in/ana-souza"],
    ["/in/ana-souza/", "https://linkedin.com/in/ana-souza"],
    ["https://in/ana-souza", "https://linkedin.com/in/ana-souza"],
    ["joão-silva", "https://linkedin.com/in/joão-silva"],
    ["jo%C3%A3o-silva", "https://linkedin.com/in/jo%C3%A3o-silva"],
    ["linkedin.com/in/ana", "https://linkedin.com/in/ana"],
    ["//linkedin.com/in/ana", "https://linkedin.com/in/ana"],
    ["www.linkedin.com/in/ana", "https://www.linkedin.com/in/ana"],
    ["https://br.linkedin.com/in/ana/", "https://br.linkedin.com/in/ana/"],
    ["https://LinkedIn.com/in/Ana", "https://LinkedIn.com/in/Ana"],
    ["https://linkedin.com/in/ana", "https://linkedin.com/in/ana"],
    ["http://linkedin.com/in/ana", "http://linkedin.com/in/ana"],
    // o link do botão "Compartilhar" vem com rastreio
    ["https://www.linkedin.com/in/ana-souza?utm_source=share&utm_medium=android_app", "https://www.linkedin.com/in/ana-souza"],
    ["https://www.linkedin.com/in/ana-souza/?originalSubdomain=br", "https://www.linkedin.com/in/ana-souza/"],
    ["linkedin.com/in/ana#sobre", "https://linkedin.com/in/ana"],
    ["", ""],
  ])("linkedin %j -> %j", (input, expected) => {
    expect(normalizeLink("linkedin", input)).toBe(expected);
    if (expected) expect(isRecognizedLink("linkedin", expected)).toBe(true);
  });

  it.each([
    ["ana", "https://github.com/ana"],
    ["@ana_corp", "https://github.com/ana_corp"],
    ["github.com/ana", "https://github.com/ana"],
    ["https://www.github.com/ana?tab=repositories", "https://www.github.com/ana"],
    ["https://github.com/ana/projeto", "https://github.com/ana/projeto"],
  ])("github %j -> %j", (input, expected) => {
    expect(normalizeLink("github", input)).toBe(expected);
    expect(isRecognizedLink("github", expected)).toBe(true);
  });

  it.each([
    ["seusite.dev", "https://seusite.dev"],
    ["https://seusite.dev", "https://seusite.dev"],
    ["medium.com/@ana?x=1", "https://medium.com/@ana?x=1"],
  ])("portfolio %j -> %j", (input, expected) => {
    expect(normalizeLink("portfolio", input)).toBe(expected);
    expect(isRecognizedLink("portfolio", expected)).toBe(true);
  });

  // o que não dá para entender fica como foi digitado, sem virar um link que não abre
  it.each([
    ["linkedin", "Ana Souza"],
    ["linkedin", "ana@gmail.com"],
    ["linkedin", "https://ana@gmail.com"],
    ["linkedin", "ana.souza"],
    ["linkedin", "ana.dev"],
    ["linkedin", "https://github.com/ana"],
    ["linkedin", "https://linkedin.com"],
    ["linkedin", "https://www.linkedin.com/in/"],
    ["linkedin", "https://www.linkedin.com/company/acme"],
    ["linkedin", "https://www.linkedin.com/profile/view?id=123"],
    ["linkedin", "https://linkedin.com.exemplo.com/in/ana"],
    ["linkedin", "https://exemplo.com/?u=https://linkedin.com/in/ana"],
    ["linkedin", "javascript:alert(1)"],
    ["github", "in/ana"],
    ["github", "ana@gmail.com"],
    ["github", "joão"],
    ["github", "https://gitlab.com/ana?ref=1"],
    ["github", "https://github.com/"],
    ["portfolio", "ana"],
    ["portfolio", "in/ana"],
    ["portfolio", "ana@gmail.com"],
    ["portfolio", "Meu Site"],
  ] as const)("%s: %j fica como está e não é reconhecido", (kind, input) => {
    expect(normalizeLink(kind, input)).toBe(input);
    expect(isRecognizedLink(kind, input)).toBe(false);
  });

  it("unrecognizedLinks ignora os vazios", () => {
    expect(unrecognizedLinks({ linkedin: "", github: "", portfolio: " " })).toEqual([]);
    expect(unrecognizedLinks({ linkedin: "https://ana.dev", github: "", portfolio: "ana" })).toEqual(["linkedin", "portfolio"]);
  });
});
