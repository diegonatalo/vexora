import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { createEmptyExperience } from "@/lib/schema";
import { readValues, TestForm } from "@/components/editor/test-form";
import { ExperienceSection } from "./experience-section";
import { EducationSection, SkillsSection } from "./list-sections";
import { PersonalDataSection, SummarySection } from "./simple-sections";

const values = () => readValues(screen.getByTestId("values"));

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
