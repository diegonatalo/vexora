import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const authClient = vi.hoisted(() => ({
  signOut: vi.fn(),
  deleteUser: vi.fn(),
}));
vi.mock("@/lib/auth-client", () => ({ authClient }));

import { AccountCard } from "@/components/account-card";

const assign = vi.fn();

const setup = () => render(<AccountCard account={{ id: "ana", name: "Ana", email: "ana@exemplo.com" }} />);

beforeEach(() => {
  vi.stubGlobal("location", { origin: "http://localhost:3000", assign });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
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
