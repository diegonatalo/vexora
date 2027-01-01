import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

// jsdom não desenha canvas nem roda react-pdf/pdfjs: a geração real é testada em pdf/*.test.
const { prepareMock } = vi.hoisted(() => ({ prepareMock: vi.fn() }));
vi.mock("@/components/preview/pdf-preview", () => ({
  default: () => <div data-testid="preview" />,
}));
vi.mock("@/lib/pdf/prepare", () => ({ preparePdf: prepareMock }));
vi.mock("@/lib/pdf/generate", () => ({
  fileName: (name: string) => `cv-${name}.pdf`,
}));

import { EditorShell } from "@/components/editor/editor-shell";
import { FIT_LEVELS } from "@/lib/fit";
import { buildCv, SECTION_TITLES } from "@/lib/pdf/cv-model";
import type { Measurement } from "@/types/pdf";
import {
  createEmptyExperience,
  createEmptyProfile,
  type AppData,
  type Profile,
} from "@/lib/schema";

/** Resultado de prepararPdf sem gerar PDF de verdade. */
function fakePrepared(
  profile: Profile,
  over: Partial<Measurement> & { fitted?: boolean } = {},
) {
  const cv = buildCv(profile);
  const { fitted = true, ...measurement } = over;
  return {
    cv,
    layoutFit: FIT_LEVELS[0],
    fitted,
    bytes: new Uint8Array([37, 80, 68, 70]),
    measurement: {
      pages: fitted ? 1 : 2,
      text: [cv.name, ...Object.values(SECTION_TITLES)]
        .map((x) => x.toUpperCase())
        .join("\n"),
      images: 0,
      pastMargin: [],
      usedPct: fitted ? 78 : 130,
      freeLines: fitted ? 5 : 0,
      ...measurement,
    },
  };
}

beforeEach(() => {
  prepareMock.mockReset();
  prepareMock.mockImplementation(async (p: Profile) => fakePrepared(p));
});

function build(adjust?: (d: AppData) => void) {
  const profile = createEmptyProfile();
  const data: AppData = { profile };
  adjust?.(data);
  const onChange = vi.fn();
  const user = userEvent.setup();
  render(
    <EditorShell initialData={data} state="saved" onChange={onChange} />,
  );
  return { user, onChange };
}

const jumpTo = (u: ReturnType<typeof userEvent.setup>, section: string) =>
  u.click(
    within(screen.getByRole("navigation", { name: "Seções" })).getByRole(
      "button",
      { name: new RegExp(section) },
    ),
  );

describe("navegação", () => {
  it("troca de seção pelo menu e pelos botões, movendo o foco ao título", async () => {
    const { user } = build();
    expect(
      screen.getByRole("heading", { level: 1, name: "Dados pessoais" }),
    ).toBeInTheDocument();

    await jumpTo(user, "Resumo");
    const title = screen.getByRole("heading", { level: 1, name: "Resumo" });
    expect(title).toHaveFocus();

    await jumpTo(user, "Experiência");
    expect(
      screen.getByRole("heading", { level: 1, name: "Experiência" }),
    ).toBeInTheDocument();

    // Botões de rodapé: próxima e anterior.
    await user.click(screen.getByRole("button", { name: "Formação" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Formação" }),
    ).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Experiência" }));
    expect(
      screen.getByRole("heading", { level: 1, name: "Experiência" }),
    ).toHaveFocus();
  });

  it("marca a seção ativa com aria-current", async () => {
    const { user } = build((d) => {
      d.profile.experiences = [{ ...createEmptyExperience(), jobTitle: "Dev" }];
    });
    await jumpTo(user, "Experiência");
    const item = screen.getByRole("button", { name: /^Experiência/ });
    expect(item).toHaveAttribute("aria-current", "step");
    expect(item).toHaveTextContent("(concluída)");
    expect(
      screen.getByRole("button", { name: /^Certificações/ }),
    ).toHaveTextContent("(incompleta)");
  });
});

describe("experiência", () => {
  it("mostra o contador de caracteres e liga o aviso de limite ao campo por aria-describedby", async () => {
    const { user } = build((d) => {
      d.profile.experiences = [createEmptyExperience()];
    });
    await jumpTo(user, "Experiência");

    const field = screen.getByRole("textbox", { name: /Tópico 1/ });
    expect(field).toHaveAccessibleName("Tópico 1 · 0/110");

    await user.click(field);
    await user.paste("x".repeat(111));
    await user.tab();

    expect(field).toHaveAccessibleName("Tópico 1 · 110/110");
    expect(field).toHaveAccessibleDescription(/Limite de 110 caracteres atingido/);
  });

  it("valida data fora do padrão ao sair do campo", async () => {
    const { user } = build((d) => {
      d.profile.experiences = [createEmptyExperience()];
    });
    await jumpTo(user, "Experiência");

    const start = screen.getByRole("textbox", { name: "Início" });
    await user.type(start, "132022");
    expect(start).toHaveValue("13/2022");
    await user.tab();
    expect(start).toBeInvalid();
    expect(start).toHaveAccessibleDescription(/MM\/AAAA/);
  });

  it("desabilita o fim quando é o trabalho atual", async () => {
    const { user } = build((d) => {
      d.profile.experiences = [createEmptyExperience()];
    });
    await jumpTo(user, "Experiência");
    await user.click(
      screen.getByRole("checkbox", { name: "Trabalho aqui atualmente" }),
    );
    expect(screen.getByRole("textbox", { name: "Fim" })).toBeDisabled();
  });

  it("não limita a quantidade de experiências", async () => {
    const { user } = build();
    await jumpTo(user, "Experiência");
    for (let i = 0; i < 5; i++) {
      await user.click(
        screen.getByRole("button", { name: "Adicionar experiência" }),
      );
    }
    expect(
      screen.getByRole("button", { name: "Adicionar experiência" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("checkbox", { name: /Exibir no CV — experiência \d/ }),
    ).toHaveLength(5);
  });

  it('"Exibir no CV" oculta o item do CV sem apagá-lo', async () => {
    const { user, onChange } = build((d) => {
      d.profile.certifications = [
        { id: "c1", name: "Curso A", institution: "X", year: "2023" },
        { id: "c2", name: "Curso B", institution: "Y", year: "2022" },
      ];
    });
    await jumpTo(user, "Certificações");
    const box = screen.getByRole("checkbox", {
      name: "Exibir no CV — certificação 2",
    });
    expect(box).toBeChecked();
    await user.click(box);
    expect(box).not.toBeChecked();
    const last = onChange.mock.calls.at(-1)![0];
    expect(last.profile.certifications).toHaveLength(2);
    expect(last.profile.certifications[1].visible).toBe(false);
    expect(last.profile.certifications[0].visible).not.toBe(false);
  });

  it("recolhe as demais experiências e abre ao clicar", async () => {
    const { user } = build((d) => {
      d.profile.experiences = [
        { ...createEmptyExperience(), jobTitle: "Dev" },
        { ...createEmptyExperience(), jobTitle: "Estagiário" },
      ];
    });
    await jumpTo(user, "Experiência");
    expect(screen.getAllByRole("textbox", { name: "Cargo" })).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: /Estagiário/ }));
    const jobTitles = screen.getAllByRole("textbox", { name: "Cargo" });
    expect(jobTitles.map((c) => (c as HTMLInputElement).value)).toContain(
      "Estagiário",
    );
  });

  it("recolhe e exibe de novo uma experiência pelo botão", async () => {
    const { user } = build((d) => {
      d.profile.experiences = [{ ...createEmptyExperience(), jobTitle: "Dev" }];
    });
    await jumpTo(user, "Experiência");
    await user.click(
      screen.getByRole("button", { name: "Recolher experiência 1" }),
    );
    expect(
      screen.queryByRole("textbox", { name: "Cargo" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Experiência 1/ }));
    expect(screen.getByRole("textbox", { name: "Cargo" })).toHaveValue("Dev");
  });

  it("permite várias experiências abertas ao mesmo tempo", async () => {
    const { user } = build((d) => {
      d.profile.experiences = [
        { ...createEmptyExperience(), jobTitle: "Dev" },
        { ...createEmptyExperience(), jobTitle: "Estagiário" },
      ];
    });
    await jumpTo(user, "Experiência");
    await user.click(screen.getByRole("button", { name: /Estagiário/ }));
    expect(screen.getAllByRole("textbox", { name: "Cargo" })).toHaveLength(2);
  });
});

describe("período", () => {
  const ORDER = /não pode ser anterior à de início/;
  const LISTS = [
    ["Experiência", "experiences", "Trabalho aqui atualmente"],
    ["Formação", "educations", "Ainda cursando"],
  ] as const;
  const open = async (title: string, list: "experiences" | "educations", period: object) => {
    const { user } = build((d) => {
      d.profile.experiences = [{ ...createEmptyExperience(), jobTitle: "Dev" }];
      d.profile.educations = [{ id: "f", course: "ADS", institution: "", start: "", end: "", current: false }];
      Object.assign(d.profile[list][0], period);
    });
    await jumpTo(user, title);
    const field = (name: string) => screen.getByRole("textbox", { name });
    return { user, start: field("Início"), end: field("Fim") };
  };

  it.each(LISTS)("%s: corrigir o início tira o erro do fim", async (title, list) => {
    const { user, start, end } = await open(title, list, { start: "01/2023" });
    await user.type(end, "012022");
    await user.tab();
    expect(end).toHaveAccessibleDescription(ORDER);
    await user.clear(start);
    await user.type(start, "012021");
    await waitFor(() => expect(end).toBeValid());
  });

  it.each(LISTS)("%s: o início que passa do fim mostra o erro no fim", async (title, list) => {
    const { user, start, end } = await open(title, list, { start: "01/2021", end: "01/2022" });
    await user.clear(start);
    await user.type(start, "012023");
    await waitFor(() => expect(end).toHaveAccessibleDescription(ORDER));
  });

  it.each(LISTS)("%s: marcar a caixa tira o erro do fim, e desmarcar traz de volta", async (title, list, label) => {
    const { user, end } = await open(title, list, { start: "01/2023" });
    await user.type(end, "012022");
    await user.tab();
    expect(end).toBeInvalid();
    const current = screen.getByRole("checkbox", { name: label });
    await user.click(current);
    await waitFor(() => expect(end).toBeValid());
    await user.click(current);
    await waitFor(() => expect(end).toHaveAccessibleDescription(ORDER));
  });

  it("desfazer a remoção mostra de novo o erro do item", async () => {
    const { user, end } = await open("Experiência", "experiences", { start: "01/2023" });
    await user.type(end, "012022");
    await user.tab();
    await user.click(screen.getByRole("button", { name: "Remover experiência 1" }));
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    await waitFor(() => expect(screen.getByRole("textbox", { name: "Fim" })).toHaveAccessibleDescription(ORDER));
  });
});

describe("persistência", () => {
  it("passar pelos links sem digitar não grava nada, nem com um endereço salvo que seria arrumado", async () => {
    const { user, onChange } = build((d) => {
      d.profile.links = {
        linkedin: "https://linkedin.com/in/ana?utm_source=share",
        github: "",
        portfolio: " https://ana.dev ",
      };
    });
    await jumpTo(user, "Links e portfólio");
    for (const name of ["LinkedIn", "GitHub", "Portfólio"]) {
      await user.tab();
      expect(screen.getByRole("textbox", { name })).toHaveFocus();
    }
    await user.tab();
    expect(onChange).not.toHaveBeenCalled();
  });

  it.each([
    ["LinkedIn", "ana@gmail.com", /perfil do LinkedIn/],
    ["GitHub", "gitlab.com/ana", /perfil do GitHub/],
    ["Portfólio", "ana@gmail.com", /endereço de um site/],
  ])("%s com %j mostra o erro no campo, some ao corrigir, e o texto fica", async (name, text, message) => {
    const { user } = build();
    await jumpTo(user, "Links e portfólio");
    const field = screen.getByRole("textbox", { name });
    await user.type(field, text);
    await user.tab();
    await waitFor(() => expect(field).toHaveAccessibleDescription(message));
    expect(field).toHaveValue(text);
    // o usuário sozinho, ainda sem sair do campo, já não é um erro
    await user.clear(field);
    await user.type(field, name === "Portfólio" ? "ana.dev" : "ana");
    await waitFor(() => expect(field).toBeValid());
  });

  it("um endereço já salvo que não é do LinkedIn mostra o erro ao abrir a seção, sem gravar", async () => {
    const { user, onChange } = build((d) => {
      d.profile.links.linkedin = "https://ana@gmail.com";
    });
    await jumpTo(user, "Links e portfólio");
    const field = screen.getByRole("textbox", { name: "LinkedIn" });
    await waitFor(() => expect(field).toHaveAccessibleDescription(/perfil do LinkedIn/));
    expect(field).toHaveValue("https://ana@gmail.com");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("o endereço digitado é arrumado ao sair do campo", async () => {
    const { user, onChange } = build();
    await jumpTo(user, "Links e portfólio");
    await user.type(screen.getByRole("textbox", { name: "LinkedIn" }), "ana-souza");
    await user.tab();
    expect(screen.getByRole("textbox", { name: "LinkedIn" })).toHaveValue("https://linkedin.com/in/ana-souza");
    expect(onChange.mock.calls.at(-1)![0].profile.links.linkedin).toBe("https://linkedin.com/in/ana-souza");
  });

  it("emite o perfil alterado a cada edição", async () => {
    const { user, onChange } = build();
    await user.type(
      screen.getByRole("textbox", { name: "Nome completo" }),
      "Ana",
    );
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({ fullName: "Ana" }),
      }),
    );
  });

  it("salva também rascunhos com campo inválido", async () => {
    const { user, onChange } = build();
    await user.type(screen.getByRole("textbox", { name: "E-mail" }), "ana@");
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({ email: "ana@" }),
      }),
    );
  });
});

describe("habilidades", () => {
  it("aceita vírgulas e espaços ao digitar e salva como lista", async () => {
    const { user, onChange } = build();
    await jumpTo(user, "Habilidades");
    await user.click(
      screen.getByRole("button", { name: "Adicionar grupo de habilidades" }),
    );
    await user.type(
      screen.getByRole("textbox", { name: "Nome do grupo" }),
      "Atendimento",
    );
    const field = screen.getByRole("textbox", { name: "Habilidades" });
    await user.type(field, "TypeScript, C#, ");
    expect(field).toHaveValue("TypeScript, C#, ");
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        profile: expect.objectContaining({
          skills: [
            expect.objectContaining({
              title: "Atendimento",
              items: ["TypeScript", "C#"],
            }),
          ],
        }),
      }),
    );
  });
});

describe("baixar PDF", () => {
  it("fica desabilitado sem nome e habilita ao preencher", async () => {
    const { user } = build();
    const button = screen.getByRole("button", { name: "Baixar PDF" });
    // continua no Tab, com o motivo visível e ligado ao botão
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription("Preencha seu nome para baixar o PDF.");
    expect(screen.getByText("Preencha seu nome para baixar o PDF.")).toBeVisible();
    await user.click(button);
    expect(prepareMock).not.toHaveBeenCalledWith(expect.objectContaining({ fullName: "" }));
    await user.type(
      screen.getByRole("textbox", { name: "Nome completo" }),
      "Ana",
    );
    expect(button).toHaveAttribute("aria-disabled", "false");
  });

  it("prepara o PDF com o perfil atual ao clicar e baixa o arquivo", async () => {
    URL.createObjectURL = vi.fn(() => "blob:teste");
    URL.revokeObjectURL = vi.fn();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    const { user } = build();
    await user.type(
      screen.getByRole("textbox", { name: "Nome completo" }),
      "Ana",
    );
    prepareMock.mockClear();
    await user.click(screen.getByRole("button", { name: "Baixar PDF" }));
    expect(prepareMock).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: "Ana" }),
    );
    expect(click).toHaveBeenCalled();
    click.mockRestore();
  });

  it("avisa quando a geração falha", async () => {
    const { user } = build();
    await user.type(
      screen.getByRole("textbox", { name: "Nome completo" }),
      "Ana",
    );
    prepareMock.mockRejectedValueOnce(new Error("falhou"));
    await user.click(screen.getByRole("button", { name: "Baixar PDF" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Não foi possível gerar o PDF",
    );
  });

  it("não baixa se o CV passa de 1 página e explica o motivo", async () => {
    prepareMock.mockImplementation(async (p: Profile) =>
      fakePrepared(p, { fitted: false }),
    );
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    build((d) => {
      d.profile.fullName = "Ana";
    });
    // A análise (com debounce) marca que não cabe e bloqueia o botão.
    await screen.findByRole("alert", {}, { timeout: 2000 });
    const button = screen.getByRole("button", { name: "Baixar PDF" });
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(button).toHaveAccessibleDescription(expect.stringContaining("1 página"));
    await userEvent.click(button);
    expect(click).not.toHaveBeenCalled();
    click.mockRestore();
  });
});

describe("verificação ATS e espaço da página", () => {
  it("mostra o resultado das checagens e o uso da página", async () => {
    build((d) => {
      d.profile.fullName = "Ana";
      d.profile.email = "ana@exemplo.com";
      d.profile.phone = "(11) 90000-0000";
      d.profile.links.linkedin = "https://linkedin.com/in/ana";
    });
    expect(await screen.findByText("9 de 9 ok")).toBeInTheDocument();
    expect(screen.getByText("78% usado")).toBeInTheDocument();
    expect(
      screen.getByText(/^Restam cerca de 5 linhas neste espaçamento\./),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "Espaço da página usado" }),
    ).toHaveAttribute("aria-valuenow", "78");
  });

  it("mostra o problema e a correção das checagens que falham", async () => {
    build((d) => {
      d.profile.fullName = "Ana";
      d.profile.email = "ana@exemplo.com";
      d.profile.phone = "(11) 90000-0000";
    });
    expect(await screen.findByText("8 de 9 ok")).toBeInTheDocument();
    expect(screen.getByText("Sem link do LinkedIn.")).toBeInTheDocument();
    expect(
      screen.getByText(/Adicione em Links e portfólio\./),
    ).toBeInTheDocument();
  });

  it("atualiza as checagens de contato na hora, sem esperar o PDF", async () => {
    const { user } = build((d) => {
      d.profile.fullName = "Ana";
    });
    await screen.findByText(/de 9 ok/);
    expect(screen.getByText("Falta e-mail e telefone.")).toBeInTheDocument();
    await user.type(
      screen.getByRole("textbox", { name: "E-mail" }),
      "ana@exemplo.com",
    );
    expect(screen.getByText("Falta telefone.")).toBeInTheDocument();
  });

  it("avisa e sugere o que enxugar quando não cabe", async () => {
    prepareMock.mockImplementation(async (p: Profile) =>
      fakePrepared(p, { fitted: false }),
    );
    build((d) => {
      d.profile.fullName = "Ana";
      d.profile.experiences = [
        {
          ...createEmptyExperience(),
          jobTitle: "Dev",
          bullets: ["a".repeat(109), "b".repeat(50), ""],
        },
      ];
    });
    const alertMessage = await screen.findByRole("alert");
    expect(alertMessage).toHaveTextContent("O CV passa de 1 página");
    expect(alertMessage).toHaveTextContent(
      "Encurte o tópico 1 da Experiência 1 (109 caracteres).",
    );
    expect(screen.getByText("130% usado")).toBeInTheDocument();
  });

  it("com um item oculto, sugestões e checagens citam o número do cartão", async () => {
    prepareMock.mockImplementation(async (p: Profile) =>
      fakePrepared(p, { fitted: false }),
    );
    build((d) => {
      d.profile.fullName = "Ana";
      d.profile.experiences = [
        { ...createEmptyExperience(), visible: false, bullets: ["a".repeat(110), "", ""] },
        { ...createEmptyExperience(), jobTitle: "Dev", bullets: ["b".repeat(50), "", ""] },
        { ...createEmptyExperience(), jobTitle: "Łódź", bullets: ["c".repeat(100), "", ""] },
      ];
    });
    const alertMessage = await screen.findByRole("alert");
    expect(alertMessage).toHaveTextContent("Encurte o tópico 1 da Experiência 3 (100 caracteres).");
    expect(alertMessage).not.toHaveTextContent("Experiência 1 ");
    expect(screen.getByText(/saem trocados no PDF: Experiência 3 \(Ł ź\)/)).toBeInTheDocument();
  });
});

describe("aba desatualizada", () => {
  it("avisa e, ao carregar, mostra o que está salvo", async () => {
    const saved = { ...createEmptyProfile(), fullName: "Ana Salva" };
    const onLoadSaved = vi.fn(() => saved);
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <EditorShell
        initialData={{ profile: createEmptyProfile() }}
        state="saved"
        onChange={onChange}
        outdated
        onLoadSaved={onLoadSaved}
      />,
    );
    expect(screen.getByText(/alterado em outra aba ou aparelho/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Carregar a versão salva" }));
    expect(onLoadSaved).toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Ana Salva");
    // carregar o que já está salvo não é uma edição: nada a gravar de novo
    expect(onChange).not.toHaveBeenCalled();

    // a próxima edição da pessoa volta a ser avisada
    await user.type(screen.getByRole("textbox", { name: "Nome completo" }), "!");
    expect(onChange).toHaveBeenLastCalledWith({ profile: expect.objectContaining({ fullName: "Ana Salva!" }) });
  });
});

describe("conflito", () => {
  it("usar o que foi salvo mostra o salvo sem pedir para gravá-lo de novo", async () => {
    const saved = { ...createEmptyProfile(), fullName: "Da outra aba" };
    const onAcceptSaved = vi.fn(() => saved);
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <EditorShell
        initialData={{ profile: createEmptyProfile() }}
        state="conflict"
        conflict={{ profile: saved, version: 7 }}
        onChange={onChange}
        onAcceptSaved={onAcceptSaved}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Usar o que foi salvo" }));
    expect(onAcceptSaved).toHaveBeenCalled();
    expect(screen.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Da outra aba");
    expect(onChange).not.toHaveBeenCalled();
  });
});

describe("desfazer uma remoção depois de trocar o formulário", () => {
  const stored: Profile = {
    ...createEmptyProfile(),
    certifications: [
      { id: "c1", name: "Curso A", institution: "", year: "" },
      { id: "c2", name: "Curso B", institution: "", year: "" },
    ],
  };
  const shell = (extra: Partial<Parameters<typeof EditorShell>[0]>) => (
    <EditorShell initialData={{ profile: stored }} state="saved" onChange={() => {}} {...extra} />
  );
  const names = () =>
    screen.getAllByRole("textbox", { name: "Nome da certificação" }).map((field) => (field as HTMLInputElement).value);
  const removeFirst = async () => {
    const user = userEvent.setup();
    const { rerender } = render(shell({}));
    await jumpTo(user, "Certificações");
    await user.click(screen.getByRole("button", { name: "Remover certificação 1" }));
    expect(names()).toEqual(["Curso B"]);
    return { user, rerender };
  };
  const conflict = { state: "conflict", conflict: { profile: stored, version: 7 } } as const;

  it.each([
    ["Usar o que foi salvo", { ...conflict, onAcceptSaved: () => stored }],
    ["Carregar a versão salva", { outdated: true, onLoadSaved: () => stored }],
  ])("%s: o aviso de remoção some, e o item não entra duas vezes", async (button, props) => {
    const { user, rerender } = await removeFirst();
    rerender(shell(props));
    await user.click(screen.getByRole("button", { name: button }));
    rerender(shell({}));
    expect(names()).toEqual(["Curso A", "Curso B"]);
    expect(screen.queryByRole("button", { name: "Desfazer" })).toBeNull();
    expect(screen.queryByText("Certificação 1 removida.")).toBeNull();

    // uma remoção nova volta a poder ser desfeita
    await user.click(screen.getByRole("button", { name: "Remover certificação 2" }));
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(names()).toEqual(["Curso A", "Curso B"]);
  });

  it("Manter o desta aba: desfazer continua valendo", async () => {
    const { user, rerender } = await removeFirst();
    rerender(shell(conflict));
    await user.click(screen.getByRole("button", { name: "Manter o desta aba" }));
    rerender(shell({}));
    await user.click(screen.getByRole("button", { name: "Desfazer" }));
    expect(names()).toEqual(["Curso A", "Curso B"]);
  });
});

describe("conflito: foco", () => {
  const saved = { ...createEmptyProfile(), fullName: "Da outra aba" };
  const shell = (state: "saved" | "saving" | "conflict", extra: Partial<Parameters<typeof EditorShell>[0]> = {}) => (
    <EditorShell
      initialData={{ profile: createEmptyProfile() }}
      state={state}
      conflict={state === "conflict" ? { profile: saved, version: 7 } : null}
      onChange={() => {}}
      {...extra}
    />
  );

  it("o aviso recebe o foco, o Tab leva às opções e a escolha devolve o foco ao campo", async () => {
    const user = userEvent.setup();
    const { rerender } = render(shell("saving"));
    const field = screen.getByRole("textbox", { name: "Nome completo" });
    await user.type(field, "Ana");
    rerender(shell("conflict"));
    expect(screen.getByRole("alert")).toHaveFocus();
    expect(screen.getByRole("alert")).toHaveTextContent("salvo em outra aba");
    await user.tab();
    expect(screen.getByRole("button", { name: "Usar o que foi salvo" })).toHaveFocus();
    await user.tab();
    await user.keyboard("{Enter}");
    rerender(shell("saving"));
    expect(field).toHaveFocus();
  });

  it("sem campo para voltar, o foco vai ao título da seção", async () => {
    const user = userEvent.setup();
    const { rerender } = render(shell("conflict"));
    await user.click(screen.getByRole("button", { name: "Usar o que foi salvo" }));
    rerender(shell("saved"));
    expect(screen.getByRole("heading", { level: 1, name: "Dados pessoais" })).toHaveFocus();
  });
});

describe("estado do salvamento", () => {
  const show = (props: Partial<Parameters<typeof EditorShell>[0]>) =>
    render(
      <EditorShell initialData={{ profile: createEmptyProfile() }} state="saved" onChange={() => {}} {...props} />,
    );

  it.each(["error", "busy", "unauthorized"] as const)("%s: tem o botão Tentar de novo", async (state) => {
    const onRetry = vi.fn();
    show({ state, onRetry });
    await userEvent.click(within(screen.getByRole("alert")).getByRole("button", { name: "Tentar de novo" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("cita os campos que não foram guardados, em vez de dizer que salvou tudo", () => {
    show({ discarded: ["E-mail", "Experiência 1 (Fim)"] });
    expect(
      screen.getByText("Salvo, menos: E-mail, Experiência 1 (Fim). Corrija os campos para guardá-los."),
    ).toHaveAttribute("role", "status");
    expect(screen.queryByText("Salvo na sua conta")).toBeNull();
  });

  it("cada estado tem um desenho próprio, não só outra cor", () => {
    const icon = (props: Partial<Parameters<typeof EditorShell>[0]>, text: string) => {
      const { unmount } = show(props);
      const drawing = screen.getByText(text).parentElement!.querySelector("svg")!.innerHTML;
      unmount();
      return drawing;
    };
    const drawings = [
      icon({ state: "saved" }, "Salvo na sua conta"),
      icon({ state: "saving" }, "Salvando…"),
      icon({ state: "error" }, "Não foi possível salvar"),
    ];
    expect(new Set(drawings).size).toBe(3);
    expect(icon({ state: "saved", discarded: ["E-mail"] }, "Salvo em parte")).toBe(drawings[2]);
  });
});
