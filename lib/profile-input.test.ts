import { describe, expect, it } from "vitest";
import { parseProfileDraft, parseProfileInput, parseStoredProfile, parseVersion, sameProfile } from "@/lib/profile-input";
import { LIMITS, createEmptyExperience, createEmptyProfile } from "@/lib/schema";
import { completeProfile } from "@/tests/fixtures";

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

  it("um início fora do padrão não leva o fim junto", () => {
    const experience = { ...createEmptyExperience(), start: "13/2022", end: "01/2022" };
    const parsed = parseProfileInput({ ...createEmptyProfile(), experiences: [experience] });
    expect(parsed!.experiences[0]).toMatchObject({ start: "", end: "01/2022" });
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

describe("parseProfileDraft", () => {
  it("diz quais campos preenchidos não foram guardados", () => {
    const profile = {
      ...createEmptyProfile(),
      fullName: "Ana",
      email: "josé@exemplo.com",
      experiences: [createEmptyExperience(), { ...createEmptyExperience(), start: "05/2023", end: "01/2020" }],
    };
    profile.links.linkedin = "https://";
    const draft = parseProfileDraft(profile)!;
    expect(draft.profile).toMatchObject({ fullName: "Ana", email: "" });
    expect(draft.discarded.sort()).toEqual(["E-mail", "Experiência 2 (Fim)", "LinkedIn"]);
  });

  it("com tudo válido, a lista vem vazia", () => {
    expect(parseProfileDraft({ ...createEmptyProfile(), fullName: "Ana " })?.discarded).toEqual([]);
  });
});

describe("parseStoredProfile", () => {
  it("o que está salvo abre igual", () => {
    const profile = { ...completeProfile(), id: "p1" };
    expect(parseStoredProfile(profile)).toEqual(profile);
  });

  it("sem uma lista ou um link, abre com o resto preservado", () => {
    const full = completeProfile();
    const { linkedin, github } = full.links;
    const stored: Record<string, unknown> = { ...full, links: { linkedin, github } };
    delete stored.languages;
    expect(parseStoredProfile(stored)).toEqual({
      ...full,
      links: { linkedin, github, portfolio: "" },
      languages: [],
    });
  });

  it("um link salvo antes de o campo conferir o domínio não se perde ao abrir nem ao salvar", () => {
    const full = completeProfile();
    full.links = { linkedin: "https://ana@gmail.com", github: "https://gitlab.com/ana", portfolio: "https://ana" };
    const opened = parseStoredProfile(full)!;
    expect(opened.links).toEqual(full.links);
    expect(parseProfileDraft({ ...opened, fullName: "Ana" })).toMatchObject({ profile: { links: full.links }, discarded: [] });
  });

  it('o "in/ana" que foi salvo como https://in/ana abre com o endereço certo', () => {
    const full = completeProfile();
    full.links.linkedin = "https://in/ana-souza";
    expect(parseStoredProfile(full)!.links.linkedin).toBe("https://linkedin.com/in/ana-souza");
  });

  it("devolve null para o que não dá para ler, em vez de um perfil vazio", () => {
    for (const bad of [null, "texto", [], {}, { perfil: completeProfile() }, { ...completeProfile(), experiences: "x" }]) {
      expect(parseStoredProfile(bad)).toBeNull();
    }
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

describe("sameProfile", () => {
  it("ignora a ordem das chaves, como volta do jsonb do Postgres", () => {
    const profile = { ...createEmptyProfile(), fullName: "Ana" };
    const reordered = Object.fromEntries(Object.entries(profile).reverse());
    expect(JSON.stringify(reordered)).not.toBe(JSON.stringify(profile));
    expect(sameProfile(reordered, profile)).toBe(true);
  });

  it("compara como o servidor grava: textos aparados e campos pela metade esvaziados", () => {
    const typed = { ...createEmptyProfile(), fullName: "Ana ", email: "ana@" };
    const stored = { ...typed, fullName: "Ana", email: "" };
    expect(sameProfile(stored, typed)).toBe(true);
  });

  it("perfis diferentes não são o mesmo", () => {
    const profile = createEmptyProfile();
    expect(sameProfile({ ...profile, fullName: "Ana" }, { ...profile, fullName: "Bia" })).toBe(false);
  });
});
