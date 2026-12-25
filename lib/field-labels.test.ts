import { describe, expect, it } from "vitest";
import { fieldLabel } from "@/lib/field-labels";

describe("fieldLabel", () => {
  it.each([
    [["email"], "E-mail"],
    [["links", "linkedin"], "LinkedIn"],
    [["experiences", 1, "end"], "Experiência 2 (Fim)"],
    [["experiences", 0, "bullets", 2], "Experiência 1 (Tópico 3)"],
    [["educations", 0, "start"], "Formação 1 (Início)"],
    [["certifications", 2, "year"], "Certificação 3 (Ano)"],
    [["skills", 0, "items", 3], "Habilidades, grupo 1 (Habilidades)"],
    [["languages", 0], "Idioma 1"],
  ])("%j -> %j", (path, expected) => {
    expect(fieldLabel(path)).toBe(expected);
  });
});
