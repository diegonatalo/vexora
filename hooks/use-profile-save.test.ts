import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/data/actions", () => ({ saveProfile: vi.fn(), checkProfileVersion: vi.fn() }));

import { RETRY_DELAY_MS, useProfileSave } from "@/hooks/use-profile-save";
import type { SaveResult, VersionCheck } from "@/lib/profile-input";
import { createEmptyProfile, type Profile } from "@/lib/schema";

const profile = (fullName: string) => ({ id: "p1", fullName }) as Profile;

let save: ReturnType<typeof vi.fn<(owner: string, p: Profile, version: number) => Promise<SaveResult>>>;

beforeEach(() => {
  vi.useFakeTimers();
  save = vi.fn(async (_owner, _p, version) => ({ status: "saved" as const, version: version + 1, discarded: [] }));
});
afterEach(() => vi.useRealTimers());

const setup = () => renderHook(() => useProfileSave("ana", 3, save));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("useProfileSave", () => {
  it("salva só depois de uma pausa e só a última versão, com a versão da tela", async () => {
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    act(() => result.current.update(profile("An")));
    expect(result.current.state).toBe("saving");
    expect(save).not.toHaveBeenCalled();

    await wait(600);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith("ana", profile("An"), 3);
    expect(result.current.state).toBe("saved");
  });

  it("o salvamento seguinte usa a versão que o anterior devolveu", async () => {
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    act(() => result.current.update(profile("B")));
    await wait(600);
    expect(save).toHaveBeenLastCalledWith("ana", profile("B"), 4);
  });

  it("não salva dois ao mesmo tempo: o que chega durante um salvamento vai depois", async () => {
    let finish: (r: SaveResult) => void = () => {};
    save.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    act(() => result.current.update(profile("B")));
    await wait(600);
    expect(save).toHaveBeenCalledTimes(1);

    await act(async () => finish({ status: "saved", version: 4, discarded: [] }));
    await wait(600);
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith("ana", profile("B"), 4);
    expect(result.current.state).toBe("saved");
  });

  it("em conflito, avisa com o que está salvo e para de salvar", async () => {
    save.mockResolvedValueOnce({ status: "conflict", version: 7, profile: profile("Da outra aba") });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("conflict");

    act(() => result.current.update(profile("B")));
    await wait(600);
    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe("conflict");
    expect(result.current.conflict).toEqual({ version: 7, profile: profile("Da outra aba") });
  });

  it("conflito: usar o salvo devolve o perfil salvo e volta a salvar a partir da versão dele", async () => {
    save.mockResolvedValueOnce({ status: "conflict", version: 7, profile: profile("Da outra aba") });
    const { result } = setup();
    act(() => result.current.update(profile("Desta aba")));
    await wait(600);
    let shown: Profile | null = null;
    act(() => {
      shown = result.current.acceptSaved();
    });
    expect(shown).toEqual(profile("Da outra aba"));
    expect(result.current.state).toBe("saved");
    expect(result.current.conflict).toBeNull();

    act(() => result.current.update(profile("Da outra aba, editado")));
    await wait(600);
    expect(save).toHaveBeenLastCalledWith("ana", profile("Da outra aba, editado"), 7);
  });

  it("conflito: manter o desta aba grava por cima, com a versão do salvo", async () => {
    save.mockResolvedValueOnce({ status: "conflict", version: 7, profile: profile("Da outra aba") });
    const { result } = setup();
    act(() => result.current.update(profile("Desta aba")));
    await wait(600);
    await act(async () => result.current.keepMine());
    expect(save).toHaveBeenLastCalledWith("ana", profile("Desta aba"), 7);
    expect(result.current.state).toBe("saved");
  });

  it("resposta perdida não vira falso conflito: segue com a versão do servidor", async () => {
    // a gravação aconteceu, mas a resposta não chegou
    save.mockRejectedValueOnce(new Error("timeout"));
    save.mockResolvedValueOnce({ status: "conflict", version: 4, profile: profile("A") });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("error");
    act(() => result.current.update(profile("AB")));
    await wait(600);
    expect(save).toHaveBeenLastCalledWith("ana", profile("AB"), 4);
    expect(result.current.state).toBe("saved");
  });

  it("sessão expirada e outra conta param e dizem o motivo; tentar de novo retoma", async () => {
    save.mockResolvedValueOnce({ status: "unauthorized" });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("unauthorized");
    act(() => result.current.update(profile("AB")));
    await wait(600);
    expect(save).toHaveBeenCalledTimes(1);
    await act(async () => result.current.retry());
    expect(save).toHaveBeenLastCalledWith("ana", profile("AB"), 3);
    expect(result.current.state).toBe("saved");

    save.mockResolvedValueOnce({ status: "account_changed" });
    act(() => result.current.update(profile("ABC")));
    await wait(600);
    expect(result.current.state).toBe("account_changed");
  });

  it("dado inválido avisa e tenta de novo na próxima edição", async () => {
    save.mockResolvedValueOnce({ status: "invalid" });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("invalid");
    act(() => result.current.update(profile("AB")));
    await wait(600);
    expect(result.current.state).toBe("saved");
  });

  it("salvamento demais em pouco tempo avisa, guarda o pendente e tenta de novo na próxima edição", async () => {
    save.mockResolvedValueOnce({ status: "busy" });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("busy");
    act(() => result.current.update(profile("AB")));
    await wait(600);
    expect(save).toHaveBeenLastCalledWith("ana", profile("AB"), 3);
    expect(result.current.state).toBe("saved");
  });

  it("se falhar, mostra o erro e tenta de novo na próxima edição", async () => {
    save.mockRejectedValueOnce(new Error("offline"));
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("error");

    act(() => result.current.update(profile("AB")));
    await wait(600);
    expect(save).toHaveBeenLastCalledWith("ana", profile("AB"), 3);
    expect(result.current.state).toBe("saved");
  });

  it("pergunta antes de fechar a aba só enquanto há algo não salvo", async () => {
    const { result } = setup();
    const close = () => {
      const event = new Event("beforeunload", { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(close()).toBe(false);
    act(() => result.current.update(profile("A")));
    expect(close()).toBe(true);
    await wait(600);
    expect(close()).toBe(false);
  });
});

describe("useProfileSave: nova tentativa depois de uma falha", () => {
  const goOnline = () => act(async () => void window.dispatchEvent(new Event("online")));
  const failOnce = async () => {
    save.mockRejectedValueOnce(new Error("offline"));
    const hook = setup();
    act(() => hook.result.current.update(profile("A")));
    await wait(600);
    expect(hook.result.current.state).toBe("error");
    return hook;
  };

  it("a rede voltou: salva sem nova edição, com a mesma versão, uma vez só", async () => {
    const { result } = await failOnce();
    await goOnline();
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith("ana", profile("A"), 3);
    expect(result.current.state).toBe("saved");

    await goOnline();
    await wait(RETRY_DELAY_MS * 2);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("o botão Tentar de novo salva já", async () => {
    const { result } = await failOnce();
    await act(async () => result.current.retry());
    expect(save).toHaveBeenLastCalledWith("ana", profile("A"), 3);
    expect(result.current.state).toBe("saved");
  });

  it("servidor fora do ar com a rede ligada: tenta de novo sozinho, e o erro fica na tela até dar certo", async () => {
    const { result } = await failOnce();
    save.mockRejectedValueOnce(new Error("503"));
    await wait(RETRY_DELAY_MS);
    expect(save).toHaveBeenCalledTimes(2);
    expect(result.current.state).toBe("error");
    await wait(RETRY_DELAY_MS);
    expect(result.current.state).toBe("saved");
  });

  it("o limite da conta também é tentado de novo sozinho; o dado recusado, não", async () => {
    save.mockResolvedValueOnce({ status: "busy" });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("busy");
    await wait(RETRY_DELAY_MS);
    expect(result.current.state).toBe("saved");

    save.mockResolvedValueOnce({ status: "invalid" });
    act(() => result.current.update(profile("B")));
    await wait(600);
    await goOnline();
    await wait(RETRY_DELAY_MS * 2);
    expect(result.current.state).toBe("invalid");
    expect(save).toHaveBeenCalledTimes(3);
  });

  it("outro aparelho salvou enquanto a rede estava fora: a nova tentativa avisa em vez de sobrescrever", async () => {
    const { result } = await failOnce();
    save.mockResolvedValueOnce({ status: "conflict", version: 5, profile: profile("Do celular") });
    await goOnline();
    expect(save).toHaveBeenLastCalledWith("ana", profile("A"), 3);
    expect(result.current.state).toBe("conflict");
    expect(result.current.conflict).toEqual({ version: 5, profile: profile("Do celular") });
    // parado: nada mais é enviado até a pessoa escolher
    await goOnline();
    await wait(RETRY_DELAY_MS * 2);
    expect(save).toHaveBeenCalledTimes(2);
  });

  it("várias falhas seguidas: reconhece a que chegou a ser gravada, mesmo não sendo a última", async () => {
    const { result } = await failOnce();
    save.mockRejectedValueOnce(new Error("offline"));
    act(() => result.current.update(profile("AB")));
    await wait(600);
    // "A" tinha sido gravado, só a resposta se perdeu
    save.mockResolvedValueOnce({ status: "conflict", version: 4, profile: profile("A") });
    await goOnline();
    expect(save).toHaveBeenLastCalledWith("ana", profile("AB"), 4);
    expect(result.current.state).toBe("saved");
    expect(result.current.conflict).toBeNull();
  });

  it("esconder a página salva na hora o que esperava a pausa", async () => {
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    await act(async () => void document.dispatchEvent(new Event("visibilitychange")));
    expect(save).toHaveBeenCalledTimes(1);
    expect(result.current.state).toBe("saved");
    visibility.mockRestore();
    await wait(600);
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("depois de sair da tela, não fica tentando em segundo plano", async () => {
    const { unmount } = await failOnce();
    save.mockRejectedValue(new Error("offline"));
    unmount();
    await act(async () => {});
    const calls = save.mock.calls.length;
    await wait(RETRY_DELAY_MS * 3);
    expect(save).toHaveBeenCalledTimes(calls);
  });
});

describe("useProfileSave: campos que o servidor não guardou", () => {
  it("diz quais ficaram de fora do último salvamento, até serem corrigidos", async () => {
    save.mockResolvedValueOnce({ status: "saved", version: 4, discarded: ["E-mail"] });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.discarded).toEqual(["E-mail"]);
    act(() => result.current.update(profile("AB")));
    await wait(600);
    expect(result.current.discarded).toEqual([]);
  });
});

describe("useProfileSave: antes de sair da conta", () => {
  it("salva o que esperava a pausa e deixa sair sem perguntar", async () => {
    const confirm = vi.spyOn(window, "confirm");
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    let ok = false;
    await act(async () => void (ok = await result.current.saveBeforeLeaving()));
    expect(ok).toBe(true);
    expect(save).toHaveBeenCalledWith("ana", profile("A"), 3);
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it("espera o salvamento em andamento", async () => {
    let finish: (r: SaveResult) => void = () => {};
    save.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    const done = vi.fn();
    act(() => void result.current.saveBeforeLeaving().then(done));
    await act(async () => {});
    expect(done).not.toHaveBeenCalled();
    await act(async () => finish({ status: "saved", version: 4, discarded: [] }));
    expect(done).toHaveBeenCalledWith(true);
  });

  it("se não der para salvar, pergunta; quem fica continua com o que digitou", async () => {
    save.mockRejectedValueOnce(new Error("offline"));
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    let ok = true;
    await act(async () => void (ok = await result.current.saveBeforeLeaving()));
    expect(ok).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);
    await wait(RETRY_DELAY_MS);
    expect(save).toHaveBeenLastCalledWith("ana", profile("A"), 3);
    expect(result.current.state).toBe("saved");
    confirm.mockRestore();
  });
});

describe("useProfileSave: resposta perdida com o perfil como volta do banco", () => {
  it("reconhece o próprio salvamento mesmo com chaves em outra ordem e textos aparados", async () => {
    const typed = { ...createEmptyProfile(), id: "p1", fullName: "Ana " };
    // o jsonb devolve as chaves em outra ordem, e o servidor gravou o texto aparado
    const stored = Object.fromEntries(Object.entries({ ...typed, fullName: "Ana" }).reverse()) as Profile;
    save.mockRejectedValueOnce(new Error("timeout"));
    save.mockResolvedValueOnce({ status: "conflict", version: 4, profile: stored });
    const { result } = setup();
    act(() => result.current.update(typed));
    await wait(600);
    act(() => result.current.update({ ...typed, fullName: "Ana B" }));
    await wait(600);
    expect(result.current.state).toBe("saved");
    expect(result.current.conflict).toBeNull();
    expect(save).toHaveBeenLastCalledWith("ana", { ...typed, fullName: "Ana B" }, 4);
  });

  it("resolvido o conflito, um perfil antigo não confirmado não esconde o próximo conflito", async () => {
    save.mockRejectedValueOnce(new Error("timeout"));
    save.mockResolvedValueOnce({ status: "conflict", version: 7, profile: profile("Outra aba") });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    act(() => result.current.update(profile("B")));
    await wait(600);
    expect(result.current.state).toBe("conflict");
    act(() => void result.current.acceptSaved());

    // outra aba volta a salvar exatamente "A": é conflito de verdade, não resposta perdida
    save.mockResolvedValueOnce({ status: "conflict", version: 8, profile: profile("A") });
    act(() => result.current.update(profile("C")));
    await wait(600);
    expect(result.current.state).toBe("conflict");
  });
});

describe("useProfileSave: sair do editor com edição pendente", () => {
  const clickLink = (href: string) => {
    const link = document.createElement("a");
    link.href = href;
    document.body.append(link);
    const event = new MouseEvent("click", { bubbles: true, cancelable: true, button: 0 });
    link.dispatchEvent(event);
    link.remove();
    return event.defaultPrevented;
  };

  it("ao desmontar antes da pausa, salva na hora em vez de descartar", async () => {
    const { result, unmount } = setup();
    act(() => result.current.update(profile("A")));
    unmount();
    await act(async () => {});
    expect(save).toHaveBeenCalledWith("ana", profile("A"), 3);
  });

  it("salvamento em andamento normal: o link sai sem perguntar", () => {
    const confirm = vi.spyOn(window, "confirm");
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    expect(clickLink("/privacidade")).toBe(false);
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });

  it("sessão expirada com algo digitado: pergunta antes de sair por um link interno", async () => {
    save.mockResolvedValueOnce({ status: "unauthorized" });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { result, unmount } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("unauthorized");

    expect(clickLink("/privacidade")).toBe(true);
    expect(confirm).toHaveBeenCalledTimes(1);
    // âncora da própria tela não pergunta
    expect(clickLink("#conteudo")).toBe(false);
    expect(confirm).toHaveBeenCalledTimes(1);

    confirm.mockReturnValue(true);
    expect(clickLink("/privacidade")).toBe(false);
    unmount();
    // parado sem sessão: não tenta salvar ao sair
    expect(save).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
  });

  it("depois de uma falha de rede também pergunta; com tudo salvo, não", async () => {
    save.mockRejectedValueOnce(new Error("offline"));
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);
    expect(result.current.state).toBe("error");
    expect(clickLink("/privacidade")).toBe(true);

    act(() => result.current.update(profile("AB")));
    await wait(600);
    expect(result.current.state).toBe("saved");
    confirm.mockClear();
    expect(clickLink("/privacidade")).toBe(false);
    expect(confirm).not.toHaveBeenCalled();
    confirm.mockRestore();
  });
});

describe("useProfileSave: recarregar quando outra conta entrou", () => {
  it("descarta o pendente para o navegador não perguntar e recarrega", async () => {
    const reload = vi.fn();
    vi.stubGlobal("location", { ...window.location, reload });
    save.mockResolvedValueOnce({ status: "account_changed" });
    const { result } = setup();
    act(() => result.current.update(profile("A")));
    await wait(600);

    act(() => result.current.reload());
    const event = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(reload).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("useProfileSave: conferir a versão ao voltar à aba", () => {
  let check: ReturnType<typeof vi.fn<(owner: string, version: number) => Promise<VersionCheck>>>;
  beforeEach(() => {
    check = vi.fn(async () => ({ status: "current" as const }));
  });
  const setupWithCheck = () => renderHook(() => useProfileSave("ana", 3, save, check));
  const comeBack = () => act(async () => window.dispatchEvent(new Event("focus")));

  it("em dia, não avisa nada", async () => {
    const { result } = setupWithCheck();
    await comeBack();
    expect(check).toHaveBeenCalledWith("ana", 3);
    expect(result.current.outdated).toBeNull();
  });

  it("salvo em outro lugar: avisa, e carregar traz o salvo e segue com a versão nova", async () => {
    check.mockResolvedValueOnce({ status: "newer", version: 7, profile: profile("Outra aba") });
    const { result } = setupWithCheck();
    await comeBack();
    expect(result.current.outdated).toEqual({ version: 7, profile: profile("Outra aba") });

    let loaded: Profile | null = null;
    act(() => {
      loaded = result.current.loadSaved();
    });
    expect(loaded).toEqual(profile("Outra aba"));
    expect(result.current.outdated).toBeNull();

    act(() => result.current.update(profile("B")));
    await wait(600);
    expect(save).toHaveBeenLastCalledWith("ana", profile("B"), 7);
  });

  it("não confere com uma edição pendente: o salvamento é que confere", async () => {
    const { result } = setupWithCheck();
    act(() => result.current.update(profile("A")));
    await comeBack();
    expect(check).not.toHaveBeenCalled();
  });

  it("foco e visibilidade juntos fazem uma conferência só", async () => {
    setupWithCheck();
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(check).toHaveBeenCalledTimes(1);
    await wait(2000);
    await comeBack();
    expect(check).toHaveBeenCalledTimes(2);
  });

  it("ignora a resposta se a pessoa começou a editar enquanto isso", async () => {
    let answer: (r: VersionCheck) => void = () => {};
    check.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    const { result } = setupWithCheck();
    await comeBack();
    act(() => result.current.update(profile("A")));
    await act(async () => answer({ status: "newer", version: 7, profile: profile("Outra aba") }));
    expect(result.current.outdated).toBeNull();
  });

  it("sessão encerrada: avisa já, sem esperar a próxima edição", async () => {
    check.mockResolvedValueOnce({ status: "unauthorized" });
    const { result } = setupWithCheck();
    await comeBack();
    expect(result.current.state).toBe("unauthorized");
  });

  it("sem rede, não muda nada", async () => {
    check.mockRejectedValueOnce(new Error("offline"));
    const { result } = setupWithCheck();
    await comeBack();
    expect(result.current.state).toBe("saved");
    expect(result.current.outdated).toBeNull();
  });
});
