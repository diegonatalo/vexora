import { describe, expect, it } from "vitest";
import { parseProfileInput, parseVersion } from "@/lib/profile-input";
import { LIMITS, createEmptyExperience, createEmptyProfile } from "@/lib/schema";

describe("parseProfileInput", () => {
  it("aceita um perfil válido como está", () => {
    const profile = { ...createEmptyProfile(), fullName: "Ana Souza" };
    expect(parseProfileInput(profile)).toEqual(profile);
  });

  it("esvazia um campo pela metade em vez de recusar o rascunho", () => {
    const profile = { ...createEmptyProfile(), fullName: "Ana", email: "ana@" };
    expect(parseProfileInput(profile)).toMatchObject({ fullName: "Ana", email: "" });
  });

  it("salva o rascunho com o fim vazio quando o fim vem antes do início", () => {
    const experience = { ...createEmptyExperience(), start: "05/2023", end: "01/2020" };
    const education = {
      id: "edu-1",
      course: "",
      institution: "",
      start: "03/2021",
      end: "12/2019",
      current: false,
      visible: true,
    };
    const profile = {
      ...createEmptyProfile(),
      fullName: "Ana",
      experiences: [experience],
      educations: [education],
    };
    const parsed = parseProfileInput(profile);
    expect(parsed).not.toBeNull();
    expect(parsed!.experiences[0]).toMatchObject({ start: "05/2023", end: "" });
    expect(parsed!.educations[0]).toMatchObject({ start: "03/2021", end: "" });
  });

  it("recusa o que não é perfil", () => {
    expect(parseProfileInput(null)).toBeNull();
    expect(parseProfileInput("texto")).toBeNull();
    expect(parseProfileInput({ nada: true })).toBeNull();
  });

  it("recusa um perfil acima do limite de tamanho", () => {
    const profile = createEmptyProfile();
    profile.skills = [{ title: "Muitas", items: ["x".repeat(LIMITS.profileBytes)], visible: true }];
    expect(parseProfileInput(profile)).toBeNull();
  });

  it("recusa o que não vira JSON", () => {
    const loop: Record<string, unknown> = {};
    loop.self = loop;
    expect(parseProfileInput(loop)).toBeNull();
  });
});

describe("parseVersion", () => {
  it("aceita só inteiros positivos", () => {
    expect(parseVersion(3)).toBe(3);
    for (const bad of [0, -1, 1.5, "2", null, undefined, Number.NaN]) {
      expect(parseVersion(bad)).toBeNull();
    }
  });
});
