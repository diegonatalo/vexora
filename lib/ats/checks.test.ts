import { describe, expect, it } from "vitest";
import {
  checkCharacters,
  checkFitsOnOnePage,
  checkSingleColumn,
  checkContact,
  checkStandardDates,
  checkFont,
  checkNoImages,
  checkSelectableText,
  checkStandardTitles,
  runChecks,
  type AtsContext,
} from "@/lib/ats/checks";
import { buildCv } from "@/lib/pdf/cv-model";
import { parseProfileInput } from "@/lib/profile-input";
import type { Measurement } from "@/types/pdf";
import {
  createEmptyExperience,
  createEmptyProfile,
  type Profile,
} from "@/lib/schema";

function profile(): Profile {
  const p = createEmptyProfile();
  p.fullName = "Ana Souza";
  p.email = "ana@exemplo.com";
  p.phone = "(11) 90000-0000";
  p.links.linkedin = "https://linkedin.com/in/ana";
  p.summary = "Resumo curto.";
  p.experiences = [
    {
      ...createEmptyExperience(),
      jobTitle: "Dev",
      company: "Acme",
      start: "01/2021",
      current: true,
      bullets: ["Fiz algo", "", ""],
    },
  ];
  p.educations = [
    {
      id: "f",
      course: "Ciência da Computação",
      institution: "USP",
      start: "02/2016",
      end: "12/2019",
      current: false,
    },
  ];
  return p;
}

const OK_TEXT =
  "Ana Souza\nRESUMO PROFISSIONAL\nResumo curto.\nEXPERIÊNCIA PROFISSIONAL\nDev — Acme\nFORMAÇÃO ACADÊMICA\nCiência da Computação";

function ctx(
  over: Partial<AtsContext> = {},
  p: Profile = profile(),
): AtsContext {
  const pdf: Measurement = {
    pages: 1,
    text: OK_TEXT,
    images: 0,
    pastMargin: [],
    usedPct: 60,
    freeLines: 10,
  };
  return { profile: p, cv: buildCv(p), pdf, ...over };
}

describe("rodarChecagens", () => {
  it("devolve as 9 checagens, todas ok para um perfil completo", () => {
    const r = runChecks(ctx());
    expect(r).toHaveLength(9);
    expect(r.every((c) => c.ok)).toBe(true);
    expect(new Set(r.map((c) => c.id)).size).toBe(9);
  });
});

describe("texto selecionável", () => {
  it("falha se o PDF não tem texto ou não contém o nome", () => {
    const blank = { ...ctx().pdf, text: "" };
    expect(checkSelectableText(ctx({ pdf: blank })).ok).toBe(false);
    const withoutName = { ...ctx().pdf, text: "RESUMO PROFISSIONAL" };
    expect(checkSelectableText(ctx({ pdf: withoutName })).ok).toBe(false);
  });
  it("ignora acentos e espaços ao comparar", () => {
    const p = profile();
    p.fullName = "José  Çéã";
    const pdf = { ...ctx().pdf, text: "Jose Cea\nRESUMO PROFISSIONAL" };
    expect(checkSelectableText(ctx({ pdf }, p)).ok).toBe(true);
  });
});

describe("coluna única e ordem de leitura", () => {
  it("falha quando as seções saem fora de ordem", () => {
    const outside = {
      ...ctx().pdf,
      text:
        "Ana Souza\nFORMAÇÃO ACADÊMICA\nEXPERIÊNCIA PROFISSIONAL\nRESUMO PROFISSIONAL",
    };
    const r = checkSingleColumn(ctx({ pdf: outside }));
    expect(r.ok).toBe(false);
    expect(r.problem).toBeTruthy();
    expect(r.fix).toBeTruthy();
  });
  it.each(["habilidades em SQL", "três idiomas", "certificações da AWS", "experiência profissional"])(
    "não confunde %j no resumo com o título da seção",
    (words) => {
      const p = profile();
      p.summary = `Analista com ${words}.`;
      p.certifications = [{ id: "c", name: "Curso", institution: "", year: "" }];
      p.skills = [{ title: "", items: ["SQL"] }];
      p.languages = [{ language: "Inglês", level: "" }];
      const text = OK_TEXT.replace("Resumo curto.", p.summary).concat(
        "\nCERTIFICAÇÕES\n• Curso\nHABILIDADES\nSQL\nIDIOMAS\nInglês",
      );
      expect(checkSingleColumn(ctx({ pdf: { ...ctx().pdf, text } }, p)).ok).toBe(true);
    },
  );
  it("falha quando o nome não vem primeiro", () => {
    const text = "RESUMO PROFISSIONAL\nAna Souza";
    expect(checkSingleColumn(ctx({ pdf: { ...ctx().pdf, text } })).ok).toBe(
      false,
    );
  });
});

describe("caracteres que a fonte não tem", () => {
  it("passa com acentos soltos e símbolos que são trocados", () => {
    const p = profile();
    p.fullName = "José Ação".normalize("NFD");
    p.experiences[0].bullets[0] = "✓ Reduzi ≥ 30% → 10%";
    expect(checkCharacters(ctx({}, p)).ok).toBe(true);
  });

  it("diz quais são, em que campo estão e o que fazer", () => {
    const p = profile();
    p.fullName = "Łukasz";
    p.experiences = [
      { ...p.experiences[0], id: "oculta", visible: false, bullets: ["😀"] },
      { ...p.experiences[0], bullets: ["Fiz algo", "Fiz 🚀 e 🚀", ""] },
    ];
    const r = checkCharacters(ctx({}, p));
    expect(r).toMatchObject({ ok: false, severity: "error" });
    expect(r.problem).toBe(
      "Caracteres que saem trocados no PDF: Nome completo (Ł); Experiência 2, tópico 2 (🚀).",
    );
    expect(r.fix).toBeTruthy();
  });

  it("confere todos os campos que vão para o PDF", () => {
    const base = profile();
    base.links = { linkedin: "https://a.b", github: "https://a.b", portfolio: "https://a.b" };
    base.certifications = [{ id: "c", name: "Curso", institution: "Escola", year: "2023" }];
    base.skills = [{ title: "Técnicas", items: ["SQL"] }];
    base.languages = [{ language: "Inglês", level: "avançado" }];
    const edits: ((p: Profile) => void)[] = [
      (p) => (p.fullName += "Ł"),
      (p) => (p.desiredJobTitle += "Ł"),
      (p) => (p.cityState += "Ł"),
      (p) => (p.phone += "Ł"),
      (p) => (p.email += "Ł"),
      (p) => (p.links.linkedin += "/Ł"),
      (p) => (p.links.github += "/Ł"),
      (p) => (p.links.portfolio += "/Ł"),
      (p) => (p.summary += "Ł"),
      (p) => (p.experiences[0].jobTitle += "Ł"),
      (p) => (p.experiences[0].company += "Ł"),
      (p) => (p.experiences[0].cityState = "Ł"),
      (p) => (p.experiences[0].bullets[0] += "Ł"),
      (p) => (p.educations[0].course += "Ł"),
      (p) => (p.educations[0].institution += "Ł"),
      (p) => (p.certifications[0].name += "Ł"),
      (p) => (p.certifications[0].institution += "Ł"),
      (p) => (p.skills[0].title += "Ł"),
      (p) => p.skills[0].items.push("Ł"),
      (p) => (p.languages[0].language += "Ł"),
      (p) => (p.languages[0].level += "Ł"),
    ];
    for (const edit of edits) {
      const p = structuredClone(base);
      edit(p);
      expect(JSON.stringify(buildCv(p)), String(edit)).toContain("Ł");
      expect(checkCharacters(ctx({}, p)).ok, String(edit)).toBe(false);
    }
  });

  it("resume quando são muitos campos e muitos caracteres", () => {
    const p = profile();
    p.fullName = p.desiredJobTitle = p.cityState = p.summary = "Приветмир";
    p.educations[0].course = "мир";
    const { problem } = checkCharacters(ctx({}, p));
    expect(problem).toContain("Nome completo (П р и в е e outros)");
    expect(problem).toContain("e em mais 1 campo.");
  });
});

describe("títulos padrão", () => {
  it("lista o título que faltou", () => {
    const text = "Ana Souza\nRESUMO PROFISSIONAL\nFORMAÇÃO ACADÊMICA";
    const r = checkStandardTitles(ctx({ pdf: { ...ctx().pdf, text } }));
    expect(r.ok).toBe(false);
    expect(r.problem).toContain("Experiência profissional");
  });
  it("não exige títulos de seções que não aparecem no CV", () => {
    const p = createEmptyProfile();
    p.fullName = "Ana";
    const c = ctx({ pdf: { ...ctx().pdf, text: "Ana" } }, p);
    expect(checkStandardTitles(c).ok).toBe(true);
  });
});

describe("fonte, imagens e página", () => {
  it("aceita Helvetica/Arial e recusa fonte incomum", () => {
    expect(checkFont(ctx()).ok).toBe(true);
    expect(checkFont(ctx({ fonts: ["Arial"] })).ok).toBe(true);
    const r = checkFont(ctx({ fonts: ["Comic-Sans"] }));
    expect(r.ok).toBe(false);
    expect(r.problem).toContain("Comic-Sans");
  });

  it("falha se o PDF tem imagens", () => {
    expect(checkNoImages(ctx()).ok).toBe(true);
    const r = checkNoImages(ctx({ pdf: { ...ctx().pdf, images: 2 } }));
    expect(r.ok).toBe(false);
    expect(r.problem).toContain("2");
  });

  it("falha com mais de 1 página e sugere o que enxugar", () => {
    const p = profile();
    p.experiences[0].bullets = ["x".repeat(105), "y".repeat(60), ""];
    const r = checkFitsOnOnePage(
      ctx({ pdf: { ...ctx().pdf, pages: 2 } }, p),
    );
    expect(r.ok).toBe(false);
    expect(r.problem).toContain("2");
    expect(r.fix).toContain("tópico 1");
  });
});

describe("margem da folha", () => {
  it("texto para fora da margem reprova, com o começo dele", () => {
    const pastMargin = ["portfolio.exemplo.com/um/caminho/bem/comprido/que/passa"];
    const r = checkFitsOnOnePage(ctx({ pdf: { ...ctx().pdf, pastMargin } }));
    expect(r).toMatchObject({ ok: false, severity: "error" });
    expect(r.problem).toContain("“portfolio.exemplo.com/um/caminho/bem/com…”");
  });
});

describe("datas", () => {
  it("falha com data fora do padrão, no formato do design", () => {
    const p = profile();
    p.experiences[0].start = "2021";
    const r = checkStandardDates(ctx({}, p));
    expect(r).toMatchObject({
      ok: false,
      problem: "Datas fora do padrão.",
      fix: "Use MM/AAAA em Experiência 1.",
    });
  });
  it("exige fim quando não é o trabalho atual", () => {
    const p = profile();
    p.experiences[0].current = false;
    p.experiences[0].end = "";
    expect(checkStandardDates(ctx({}, p)).ok).toBe(false);
  });
  it("cobre formações", () => {
    const p = profile();
    p.educations[0].end = "12/19";
    expect(checkStandardDates(ctx({}, p)).fix).toBe("Use MM/AAAA em Formação 1.");
  });
  it("ignora itens ocultos", () => {
    const p = profile();
    p.experiences.push({ ...p.experiences[0], id: "oculta", start: "2021", visible: false });
    p.educations.push({ ...p.educations[0], id: "f2", end: "", visible: false });
    expect(checkStandardDates(ctx({}, p)).ok).toBe(true);
  });
  it("fim anterior ao início reprova e cita o número do cartão", () => {
    const p = profile();
    p.experiences.unshift({ ...createEmptyExperience(), visible: false });
    p.experiences[1] = { ...p.experiences[1], start: "05/2023", end: "01/2020", current: false };
    expect(checkStandardDates(ctx({}, p))).toMatchObject({
      ok: false,
      problem: "Data de fim anterior à de início.",
      fix: "Corrija o período em Experiência 2.",
    });
    // o servidor também não guarda essa data
    expect(parseProfileInput(p)!.experiences[1].end).toBe("");
  });
  it("ignora itens em branco (recém-adicionados)", () => {
    const p = profile();
    p.experiences.push(createEmptyExperience());
    expect(checkStandardDates(ctx({}, p)).ok).toBe(true);
  });
});

describe("contato", () => {
  it("e-mail e telefone são obrigatórios (erro)", () => {
    const p = profile();
    p.email = "";
    p.phone = "";
    const r = checkContact(ctx({}, p));
    expect(r).toMatchObject({ ok: false, severity: "error" });
    expect(r.problem).toBe("Falta e-mail e telefone.");
  });
  it("e-mail inválido conta como faltando", () => {
    const p = profile();
    p.email = "ana@";
    expect(checkContact(ctx({}, p)).problem).toBe("Falta e-mail.");
  });
  it.each(["ana@exemplo.com", "ana@", "josé@exemplo.com", "ana,souza@exemplo.com", "ana@exemplo.com "])(
    "e-mail %j: a checagem concorda com o que o servidor guarda",
    (email) => {
      const p = { ...profile(), email };
      const stored = parseProfileInput(p)!.email !== "";
      expect(checkContact(ctx({}, p)).ok).toBe(stored);
    },
  );
  it.each([
    ["linkedin", "https://", "LinkedIn"],
    ["linkedin", "Ana Souza", "LinkedIn"],
    ["linkedin", "https://ana@gmail.com", "LinkedIn"],
    ["linkedin", "https://in/ana-souza", "LinkedIn"],
    ["github", "https://gitlab.com/ana", "GitHub"],
  ] as const)("%s com %j não passa", (kind, url, label) => {
    const p = profile();
    p.links[kind] = url;
    expect(checkContact(ctx({}, p))).toMatchObject({
      ok: false,
      severity: "warning",
      problem: `Endereço que não parece certo: ${label}.`,
      fix: "Corrija em Links e portfólio.",
    });
  });
  it("LinkedIn ausente é só aviso, no texto do design", () => {
    const p = profile();
    p.links.linkedin = "";
    expect(checkContact(ctx({}, p))).toMatchObject({
      ok: false,
      severity: "warning",
      problem: "Sem link do LinkedIn.",
      fix: "Adicione em Links e portfólio.",
    });
  });
});
