import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { parseProfileInput } from "@/lib/profile-input";
import { createEmptyExperience, type Profile } from "@/lib/schema";
import { readValues, TestForm } from "@/components/editor/test-form";
import { ExperienceSection } from "./experience-section";
import { CertificationsSection, EducationSection, SkillsSection } from "./list-sections";
import { PersonalDataSection, SummarySection } from "./simple-sections";

const values = () => readValues(screen.getByTestId("values"));

describe("trabalho atual e curso em andamento", () => {
  it("marcar limpa o Fim pela metade, que o campo desligado não deixaria corrigir, e guarda o completo", async () => {
    const education = { id: "f", course: "", institution: "", start: "02/2016", end: "03/2", current: false };
    render(
      <TestForm initial={{ educations: [education] }}>
        <EducationSection />
      </TestForm>,
    );
    const current = screen.getByRole("checkbox", { name: "Ainda cursando" });
    await userEvent.click(current);
    expect(values().educations[0]).toMatchObject({ end: "", current: true });
    await userEvent.click(current);
    await userEvent.type(screen.getByRole("textbox", { name: "Fim" }), "122019");
    await userEvent.click(current);
    expect(values().educations[0]).toMatchObject({ end: "12/2019", current: true });
  });
});

describe("limite dos textos", () => {
  const item = { id: "i", course: "", institution: "", start: "", end: "", current: false };
  const sections: [string, () => React.JSX.Element, Partial<Profile>][] = [
    ["Dados pessoais", PersonalDataSection, {}],
    ["Resumo", SummarySection, {}],
    ["Experiência", ExperienceSection, { experiences: [createEmptyExperience()] }],
    ["Formação", EducationSection, { educations: [item] }],
    ["Certificações", CertificationsSection, { certifications: [{ id: "c", name: "", institution: "", year: "" }] }],
    [
      "Habilidades",
      SkillsSection,
      { skills: [{ title: "", items: [] }], languages: [{ language: "", level: "" }] },
    ],
  ];

  it.each(sections)("%s: a tela mostra o mesmo texto que o servidor grava", async (_title, Section, initial) => {
    render(
      <TestForm initial={initial}>
        <Section />
      </TestForm>,
    );
    // e-mail incompleto tem o próprio erro no campo
    const inputs = screen.getAllByRole("textbox").filter((input) => input.getAttribute("type") !== "email");
    for (const input of inputs) {
      await userEvent.click(input);
      await userEvent.paste("1".repeat(600));
    }
    expect(parseProfileInput(values())).toEqual(values());
  });

  it("idioma, nível e nome do grupo param no limite e avisam", async () => {
    render(
      <TestForm initial={{ skills: [{ title: "", items: [] }], languages: [{ language: "", level: "" }] }}>
        <SkillsSection />
      </TestForm>,
    );
    for (const [label, limit] of [["Nome do grupo", 60], ["Idioma", 40], ["Nível", 40]] as const) {
      const input = screen.getByRole("textbox", { name: label });
      await userEvent.click(input);
      await userEvent.paste("a".repeat(limit - 1));
      expect(input).not.toHaveAccessibleDescription();
      await userEvent.paste("bcd");
      expect(input).toHaveValue(`${"a".repeat(limit - 1)}b`);
      expect(input).toHaveAccessibleDescription(`Limite de ${limit} caracteres atingido: o que passar disso não entra.`);
      await userEvent.type(input, "{Backspace}");
      expect(input).not.toHaveAccessibleDescription();
    }
  });

  it("corta também o texto trocado por uma extensão, que ignora o maxLength", () => {
    render(
      <TestForm>
        <SummarySection />
      </TestForm>,
    );
    const input = screen.getByRole("textbox", { name: "Resumo profissional" });
    fireEvent.change(input, { target: { value: "a".repeat(501) } });
    expect(input).toHaveValue("a".repeat(500));
    expect(input).toHaveAccessibleDescription(/Limite de 500 caracteres atingido/);
  });
});

describe("PersonalDataSection", () => {
  it("o telefone colado com +55 fica só com DDD e número, inteiro", async () => {
    render(
      <TestForm>
        <PersonalDataSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByLabelText("Telefone"));
    await userEvent.paste("+55 (11) 98765-4321");
    expect(screen.getByLabelText("Telefone")).toHaveValue("(11) 98765-4321");
    expect(values().phone).toBe("(11) 98765-4321");
  });

  it("o telefone de outro país fica como foi escrito, no campo e no que é salvo", async () => {
    render(
      <TestForm>
        <PersonalDataSection />
      </TestForm>,
    );
    const phone = screen.getByLabelText("Telefone");
    await userEvent.type(phone, "+351 912 345 678");
    expect(phone).toHaveValue("+351 912 345 678");
    expect(parseProfileInput(values())?.phone).toBe("+351 912 345 678");

    await userEvent.clear(phone);
    await userEvent.paste("+351 912 345 678, ramal 1234567890");
    expect(phone).toHaveValue("+351 912 345 678, ramal 123456");
    expect(phone).toHaveAccessibleDescription(/Limite de 30 caracteres atingido/);
  });

  it("um dígito digitado no meio do telefone completo não tira o último", async () => {
    render(
      <TestForm initial={{ phone: "(11) 98765-4321" }}>
        <PersonalDataSection />
      </TestForm>,
    );
    const phone = screen.getByLabelText("Telefone");
    await userEvent.type(phone, "0", { initialSelectionStart: 7, initialSelectionEnd: 7 });
    expect(phone).toHaveValue("(11) 98765-4321");
    expect(values().phone).toBe("(11) 98765-4321");
  });
});

describe("SummarySection", () => {
  it("avisa, ligado ao campo, que não é preciso informar dados sensíveis", () => {
    render(
      <TestForm>
        <SummarySection />
      </TestForm>,
    );
    expect(screen.getByRole("textbox", { name: "Resumo profissional" })).toHaveAccessibleDescription(
      /Não é preciso informar saúde, deficiência, religião/,
    );
  });
});

describe("EducationSection", () => {
  it("adiciona, preenche e remove formações", async () => {
    render(
      <TestForm>
        <EducationSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Adicionar formação" }));
    await userEvent.click(screen.getByRole("button", { name: "Adicionar formação" }));
    fireEvent.change(screen.getAllByLabelText("Curso")[1], { target: { value: "ADS" } });
    expect(values().educations).toHaveLength(2);
    expect(values().educations[1].course).toBe("ADS");

    await userEvent.click(screen.getByRole("button", { name: "Remover formação 1" }));
    expect(values().educations).toHaveLength(1);
    expect(values().educations[0].course).toBe("ADS");
    expect(screen.getByText("Formação 1 removida.")).toHaveAttribute("role", "status");
    expect(document.activeElement).not.toBe(document.body);
  });

  it("'Ainda cursando' desabilita a data de fim", async () => {
    render(
      <TestForm>
        <EducationSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Adicionar formação" }));
    await userEvent.click(screen.getByLabelText("Ainda cursando"));
    expect(screen.getByLabelText("Fim")).toBeDisabled();
  });
});

describe("SkillsSection", () => {
  it("sem grupos, sugere grupos prontos que somem depois do primeiro", async () => {
    render(
      <TestForm>
        <SkillsSection />
      </TestForm>,
    );
    const suggestions = screen.getByRole("group", { name: "Sugestões de grupos" });
    await userEvent.click(suggestions.querySelector("button")!);
    expect(values().skills).toEqual([{ title: "Competências", items: [], visible: true }]);
    expect(screen.queryByRole("group", { name: "Sugestões de grupos" })).toBeNull();
  });

  it("adiciona e remove idiomas", async () => {
    render(
      <TestForm>
        <SkillsSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Adicionar idioma" }));
    fireEvent.change(screen.getByLabelText("Idioma"), { target: { value: "Inglês" } });
    expect(values().languages).toEqual([{ language: "Inglês", level: "", visible: true }]);
    await userEvent.click(screen.getByRole("button", { name: "Remover idioma 1" }));
    expect(values().languages).toEqual([]);
  });
});

describe("Subir e Descer", () => {
  const jobTitles = () => values().experiences.map((e: { jobTitle: string }) => e.jobTitle);
  const three = ["Dev", "Estagiária", "Gerente"].map((jobTitle) => ({ ...createEmptyExperience(), jobTitle }));

  it("dois toques em Subir levam o último item ao topo, com o foco no botão e a posição anunciada", async () => {
    render(
      <TestForm initial={{ experiences: three }}>
        <ExperienceSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Subir experiência 3" }));
    expect(jobTitles()).toEqual(["Dev", "Gerente", "Estagiária"]);
    expect(screen.getByRole("button", { name: "Subir experiência 2" })).toHaveFocus();
    expect(screen.getByText("Experiência 3 foi para a posição 2 de 3.")).toHaveAttribute("role", "status");

    await userEvent.click(screen.getByRole("button", { name: "Subir experiência 2" }));
    expect(jobTitles()).toEqual(["Gerente", "Dev", "Estagiária"]);
    const top = screen.getByRole("button", { name: "Subir experiência 1" });
    expect(top).toHaveFocus();

    // no topo o botão não faz nada, mas continua com o foco
    expect(top).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(top);
    expect(jobTitles()).toEqual(["Gerente", "Dev", "Estagiária"]);
    expect(top).toHaveFocus();
    expect(screen.getByRole("button", { name: "Descer experiência 3" })).toHaveAttribute("aria-disabled", "true");
  });

  it("vale para as outras listas; com um item só, não há botões", async () => {
    render(
      <TestForm initial={{ skills: [{ title: "Um", items: [] }, { title: "Dois", items: [] }] }}>
        <SkillsSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Descer grupo de habilidades 1" }));
    expect(values().skills.map((g: { title: string }) => g.title)).toEqual(["Dois", "Um"]);
    await userEvent.click(screen.getByRole("button", { name: "Remover grupo de habilidades 1" }));
    expect(screen.queryByRole("button", { name: /^(Subir|Descer)/ })).toBeNull();
  });
});

describe("ExperienceSection", () => {
  it("a primeira experiência começa aberta e as outras recolhidas, com cargo e empresa", () => {
    const a = { ...createEmptyExperience(), jobTitle: "Dev", company: "ACME" };
    const b = { ...createEmptyExperience(), jobTitle: "Estagiária", company: "Loja" };
    render(
      <TestForm initial={{ experiences: [a, b] }}>
        <ExperienceSection />
      </TestForm>,
    );
    expect(screen.getByRole("button", { name: "Recolher experiência 1" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Experiência 2.*Estagiária · Loja/ })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  });

  it("abre e recolhe uma experiência", async () => {
    const a = createEmptyExperience();
    const b = createEmptyExperience();
    render(
      <TestForm initial={{ experiences: [a, b] }}>
        <ExperienceSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: /Experiência 2/ }));
    expect(screen.getByRole("button", { name: "Recolher experiência 2" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Recolher experiência 1" }));
    expect(screen.queryByRole("button", { name: "Recolher experiência 1" })).toBeNull();
  });

  it("uma experiência nova já aparece aberta para preencher", async () => {
    render(
      <TestForm>
        <ExperienceSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Adicionar experiência" }));
    expect(values().experiences).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Recolher experiência 1" })).toBeInTheDocument();
    expect(screen.getByLabelText("Cargo")).toBeInTheDocument();
  });

  it("remover uma experiência tira ela do formulário", async () => {
    render(
      <TestForm initial={{ experiences: [{ ...createEmptyExperience(), jobTitle: "Dev" }] }}>
        <ExperienceSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remover experiência 1" }));
    expect(values().experiences).toEqual([]);
  });

  it("recolher e reabrir mantêm o foco no item", async () => {
    const a = createEmptyExperience();
    render(
      <TestForm initial={{ experiences: [a] }}>
        <ExperienceSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Recolher experiência 1" }));
    expect(screen.getByRole("button", { name: /Experiência 1/ })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: /Experiência 1/ }));
    expect(screen.getByRole("button", { name: "Recolher experiência 1" })).toHaveFocus();
  });

  it("remover avisa, leva o foco ao item seguinte e pode ser desfeito", async () => {
    const a = { ...createEmptyExperience(), jobTitle: "Dev" };
    const b = { ...createEmptyExperience(), jobTitle: "Estagiária" };
    render(
      <TestForm initial={{ experiences: [a, b] }}>
        <ExperienceSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remover experiência 1" }));
    expect(screen.getByText("Experiência 1 removida.")).toHaveAttribute("role", "status");
    expect(values().experiences.map((e: { jobTitle: string }) => e.jobTitle)).toEqual(["Estagiária"]);
    // a que era a 2 ficou no lugar: o foco vai para ela, não para o <body>
    expect(document.activeElement).not.toBe(document.body);
    expect(screen.getByRole("button", { name: /Experiência 1.*Estagiária/ })).toHaveFocus();

    await userEvent.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(values().experiences.map((e: { jobTitle: string }) => e.jobTitle)).toEqual(["Dev", "Estagiária"]);
    expect(values().experiences[0].id).toBe(a.id);
    expect(screen.getByText("Experiência 1 restaurada.")).toHaveAttribute("role", "status");
    expect(screen.getByRole("button", { name: "Recolher experiência 1" })).toBeInTheDocument();
    expect(document.activeElement).not.toBe(document.body);
  });

  it("remover o último item leva o foco a Adicionar", async () => {
    render(
      <TestForm initial={{ experiences: [createEmptyExperience()] }}>
        <ExperienceSection />
      </TestForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Remover experiência 1" }));
    expect(screen.getByRole("button", { name: "Adicionar experiência" })).toHaveFocus();
  });
});
