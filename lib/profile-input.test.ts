import { describe, expect, it } from "vitest";
import { parseProfileInput, parseVersion } from "@/lib/profile-input";
import { LIMITS, createEmptyProfile } from "@/lib/schema";

describe("parseProfileInput", () => {
  it("aceita um perfil válido como está", () => {
    const profile = { ...createEmptyProfile(), fullName: "Ana Souza" };
    expect(parseProfileInput(profile)).toEqual(profile);
  });

  it("esvazia um campo pela metade em vez de recusar o rascunho", () => {
    const profile = { ...createEmptyProfile(), fullName: "Ana", email: "ana@" };
    expect(parseProfileInput(profile)).toMatchObject({ fullName: "Ana", email: "" });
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
