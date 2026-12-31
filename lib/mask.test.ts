import { describe, expect, it } from "vitest";
import {
  BASE_GITHUB,
  BASE_LINKEDIN,
  changePhone,
  limitText,
  maskMonthYear,
  maskPhone,
  normalizeSocialProfile,
  normalizeSite,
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
    ["linkedin.com/in/ana", "https://linkedin.com/in/ana"],
    ["www.linkedin.com/in/ana", "https://www.linkedin.com/in/ana"],
    ["https://linkedin.com/in/ana", "https://linkedin.com/in/ana"],
    ["http://linkedin.com/in/ana", "http://linkedin.com/in/ana"],
    // o link do botão "Compartilhar" vem com rastreio
    ["https://www.linkedin.com/in/ana-souza?utm_source=share&utm_medium=android_app", "https://www.linkedin.com/in/ana-souza"],
    ["linkedin.com/in/ana#sobre", "https://linkedin.com/in/ana"],
    // o nome no lugar do usuário não vira um link quebrado
    ["Ana Souza", "Ana Souza"],
    ["", ""],
  ])("linkedin %j -> %j", (input, expected) => {
    expect(normalizeSocialProfile(input, BASE_LINKEDIN)).toBe(expected);
  });

  it("github usa a base do GitHub", () => {
    expect(normalizeSocialProfile("ana", BASE_GITHUB)).toBe(
      "https://github.com/ana",
    );
  });

  it.each([
    ["seusite.dev", "https://seusite.dev"],
    ["https://seusite.dev", "https://seusite.dev"],
    ["", ""],
  ])("site %j -> %j", (input, expected) => {
    expect(normalizeSite(input)).toBe(expected);
  });
});
