import { describe, expect, it } from "vitest";
import { createEmptyExperience, createEmptyProfile } from "@/lib/schema";
import { sectionStatuses } from "@/lib/sections";

describe("statusDasSecoes", () => {
  it("marca tudo como não concluído em um perfil vazio", () => {
    const s = sectionStatuses(createEmptyProfile());
    expect(Object.values(s).some((x) => x.completed)).toBe(false);
  });

  it("conclui dados pessoais completos e a seção de experiência", () => {
    const p = createEmptyProfile();
    p.fullName = "Ana";
    p.desiredJobTitle = "Dev";
    p.cityState = "São Paulo, SP";
    p.phone = "(11) 90000-0000";
    p.email = "ana@exemplo.com";
    p.experiences = [{ ...createEmptyExperience(), jobTitle: "Dev" }, createEmptyExperience()];
    const s = sectionStatuses(p);
    expect(s.personal.completed).toBe(true);
    expect(s.experience).toEqual({ completed: true });
  });

  it("não conclui dados pessoais com e-mail inválido", () => {
    const p = createEmptyProfile();
    Object.assign(p, {
      fullName: "Ana",
      desiredJobTitle: "Dev",
      cityState: "SP",
      phone: "1",
      email: "ana@",
    });
    expect(sectionStatuses(p).personal.completed).toBe(false);
  });

  it("links só concluem com LinkedIn", () => {
    const p = createEmptyProfile();
    p.links.github = "https://github.com/ana";
    expect(sectionStatuses(p).links.completed).toBe(false);
    p.links.linkedin = "https://linkedin.com/in/ana";
    expect(sectionStatuses(p).links.completed).toBe(true);
  });

  it.each([
    ["linkedin", "Ana Souza"],
    ["linkedin", "https://ana@gmail.com"],
    ["github", "https://gitlab.com/ana"],
  ] as const)("links não concluem com %s errado: %j", (kind, url) => {
    const p = createEmptyProfile();
    p.links.linkedin = "https://linkedin.com/in/ana";
    p.links[kind] = url;
    expect(sectionStatuses(p).links.completed).toBe(false);
  });

  it("seção só com itens ocultos não conta como concluída", () => {
    const p = createEmptyProfile();
    p.experiences = [{ ...createEmptyExperience(), jobTitle: "Dev", visible: false }];
    expect(sectionStatuses(p).experience.completed).toBe(false);
  });

  it("item recém-adicionado, ainda em branco, não conclui a seção", () => {
    const p = createEmptyProfile();
    p.experiences = [createEmptyExperience()];
    p.educations = [{ id: "f", course: "", institution: "", start: "", end: "", current: false }];
    p.certifications = [{ id: "c", name: " ", institution: "", year: "" }];
    p.skills = [{ title: "Técnicas", items: [] }];
    const s = sectionStatuses(p);
    expect(s.experience.completed).toBe(false);
    expect(s.education.completed).toBe(false);
    expect(s.certifications.completed).toBe(false);
    expect(s.skills.completed).toBe(false);

    p.educations[0].course = "ADS";
    p.certifications[0].name = "Excel";
    expect(sectionStatuses(p).education.completed).toBe(true);
    expect(sectionStatuses(p).certifications.completed).toBe(true);
  });
});
