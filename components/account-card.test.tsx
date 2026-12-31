import type { ComponentProps } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authClient = vi.hoisted(() => ({
  signOut: vi.fn(),
  revokeOtherSessions: vi.fn(),
  deleteUser: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({ authClient }));
const exportMyData = vi.hoisted(() => vi.fn());
vi.mock("@/lib/data/actions", () => ({ exportMyData }));

import { AccountCard } from "@/components/account-card";

const assign = vi.fn();

const setup = (props: Partial<ComponentProps<typeof AccountCard>> = {}) =>
  render(<AccountCard account={{ id: "ana", name: "Ana", email: "ana@exemplo.com" }} {...props} />);

beforeEach(() => {
  vi.stubGlobal("location", { origin: "http://localhost:3000", assign });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("AccountCard: baixar meus dados", () => {
  it("baixa um JSON com o que veio do servidor", async () => {
    const data = { app: "vexora", account: { name: "Ana" } };
    exportMyData.mockResolvedValue({ status: "ok", data });
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => "blob:dados");
    // o jsdom não tem createObjectURL
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));
    expect(exportMyData).toHaveBeenCalledWith("ana");
    expect(click).toHaveBeenCalled();
    const blob = createObjectURL.mock.calls[0][0];
    expect(JSON.parse(await blob.text())).toEqual(data);
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toMatch(/^vexora-meus-dados-\d{4}-\d{2}-\d{2}\.json$/);
    click.mockRestore();
  });

  it("salva o pendente antes e, se não der, avisa que a última edição ficou de fora", async () => {
    exportMyData.mockResolvedValue({ status: "ok", data: {} });
    Object.assign(URL, { createObjectURL: vi.fn(() => "blob:dados"), revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    const beforeExport = vi.fn(async () => true);
    setup({ beforeExport });
    const button = screen.getByRole("button", { name: "Baixar meus dados" });
    await userEvent.click(button);
    expect(beforeExport.mock.invocationCallOrder[0]).toBeLessThan(exportMyData.mock.invocationCallOrder[0]);
    expect(screen.queryByRole("alert")).toBeNull();
    beforeExport.mockResolvedValueOnce(false);
    await userEvent.click(button);
    expect(click).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("alert")).toHaveTextContent("sem a sua última edição");
    click.mockRestore();
  });

  it("com outra conta na aba, não baixa e avisa", async () => {
    exportMyData.mockResolvedValue({ status: "account_changed" });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Baixar meus dados" }));
    expect(click).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("Outra conta entrou");
    click.mockRestore();
  });
});

describe("AccountCard", () => {
  it("mostra nome e e-mail da conta", () => {
    setup();
    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("ana@exemplo.com")).toBeInTheDocument();
  });

  it("cada cópia na tela tem o próprio id (cacheComponents mantém a tela anterior escondida)", () => {
    setup();
    setup();
    const regions = screen.getAllByRole("region", { name: "Sua conta" });
    expect(regions).toHaveLength(2);
    expect(regions[0].getAttribute("aria-labelledby")).not.toBe(regions[1].getAttribute("aria-labelledby"));
  });

  it("sair encerra a sessão e volta para a página inicial", async () => {
    authClient.signOut.mockResolvedValue({ error: null });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(authClient.signOut).toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith(new URL("http://localhost:3000/"));
  });

  it("se sair falhar, avisa e fica na tela", async () => {
    authClient.signOut.mockRejectedValue(new Error("offline"));
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível sair.");
    expect(assign).not.toHaveBeenCalled();
  });

  it("sair salva o pendente antes de encerrar a sessão; se a pessoa desistir, fica na conta", async () => {
    const steps: string[] = [];
    const beforeSignOut = vi.fn(async () => steps.push("salvar") > 1);
    authClient.signOut.mockImplementation(async () => {
      steps.push("sair");
      return { error: null };
    });
    render(
      <AccountCard
        account={{ id: "ana", name: "Ana", email: "ana@exemplo.com" }}
        beforeSignOut={beforeSignOut}
        onSignedOut={() => steps.push("saiu")}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(steps).toEqual(["salvar"]);
    expect(assign).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Sair" }));
    expect(steps).toEqual(["salvar", "salvar", "sair", "saiu"]);
    expect(assign).toHaveBeenCalled();
  });

  it("sair de todos os aparelhos encerra os outros e depois este", async () => {
    authClient.revokeOtherSessions.mockResolvedValue({ error: null });
    authClient.signOut.mockResolvedValue({ error: null });
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair de todos os aparelhos" }));
    expect(authClient.revokeOtherSessions).toHaveBeenCalled();
    expect(authClient.signOut).toHaveBeenCalled();
    expect(assign).toHaveBeenCalledWith(new URL("http://localhost:3000/"));
  });

  it("se não der para encerrar os outros aparelhos, avisa e continua na conta", async () => {
    authClient.revokeOtherSessions.mockRejectedValue(new Error("offline"));
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Sair de todos os aparelhos" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível sair.");
    expect(authClient.signOut).not.toHaveBeenCalled();
    expect(assign).not.toHaveBeenCalled();
  });

  it("excluir a conta pede confirmação; Esc fecha sem apagar nada", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Excluir conta" }));
    expect(screen.getByRole("alertdialog", { name: "Excluir sua conta?" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(authClient.deleteUser).not.toHaveBeenCalled();
  });

  const confirmWith = async (password: string) => {
    await userEvent.click(screen.getByRole("button", { name: "Excluir conta" }));
    const dialog = screen.getByRole("alertdialog");
    await userEvent.type(screen.getByLabelText("Sua senha"), password);
    await userEvent.click(dialog.querySelector("button[type=submit]") as HTMLElement);
  };

  it("sem a senha, o botão de excluir fica desabilitado", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Excluir conta" }));
    const submit = screen.getByRole("alertdialog").querySelector("button[type=submit]") as HTMLElement;
    expect(submit).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(submit);
    expect(authClient.deleteUser).not.toHaveBeenCalled();
  });

  it("o diálogo tem nome e descrição ligados", async () => {
    setup();
    await userEvent.click(screen.getByRole("button", { name: "Excluir conta" }));
    const dialog = screen.getByRole("alertdialog", { name: "Excluir sua conta?" });
    expect(dialog).toHaveAccessibleDescription(/apagados para sempre/);
  });

  it("confirmar com a senha exclui a conta e sai do app", async () => {
    authClient.deleteUser.mockResolvedValue({ error: null });
    setup();
    await confirmWith("minha-senha-123");
    expect(authClient.deleteUser).toHaveBeenCalledWith({
      password: "minha-senha-123",
      fetchOptions: { headers: { "x-account-id": "ana" } },
    });
    expect(assign).toHaveBeenCalledWith(new URL("http://localhost:3000/"));
  });

  it("senha errada avisa e não sai", async () => {
    authClient.deleteUser.mockResolvedValue({ error: { code: "INVALID_PASSWORD" } });
    setup();
    await confirmWith("errada-123");
    expect(await screen.findByRole("alert")).toHaveTextContent("Senha incorreta");
    expect(assign).not.toHaveBeenCalled();
    // o diálogo continua aberto, com o erro ligado à senha, que recebe o foco
    const password = screen.getByLabelText("Sua senha");
    expect(password).toHaveFocus();
    expect(password).toBeInvalid();
    expect(password).toHaveAccessibleDescription(/Senha incorreta/);
  });
});
