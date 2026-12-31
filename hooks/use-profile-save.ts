"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { checkProfileVersion, saveProfile } from "@/lib/data/actions";
import { leavesScreen } from "@/lib/leave-link";
import { sameProfile, type SaveResult, type VersionCheck } from "@/lib/profile-input";
import type { Profile } from "@/lib/schema";

/**
 * - `error`: falha inesperada (rede): tenta de novo sozinho (`RETRY_DELAY_MS`, volta da rede ou da aba).
 * - `conflict`: outra aba ou aparelho salvou antes; a tela trava até a pessoa escolher.
 * - `unauthorized`: a sessão acabou; é preciso entrar de novo.
 * - `account_changed`: outra conta entrou neste navegador; é preciso recarregar.
 * - `invalid`: o currículo não passou na validação do servidor (ex.: grande demais).
 * - `busy`: salvamentos demais em pouco tempo (limite da conta); tenta de novo sozinho.
 */
export type SaveState =
  | "saving"
  | "saved"
  | "error"
  | "conflict"
  | "unauthorized"
  | "account_changed"
  | "invalid"
  | "busy";

const SAVE_DELAY_MS = 600;

/** Espera entre as novas tentativas de um salvamento que falhou, se nada as adiantar. */
export const RETRY_DELAY_MS = 30_000;

type Save = (owner: string, profile: Profile, version: number) => Promise<SaveResult>;
type Check = (owner: string, version: number) => Promise<VersionCheck>;

/** Intervalo mínimo entre duas conferências (foco e visibilidade costumam vir juntos). */
const CHECK_INTERVAL_MS = 2000;

/** O que está salvo quando houve conflito, para a pessoa escolher. */
export type Conflict = { profile: Profile; version: number };

/** Pergunta ao sair do editor por um link enquanto há algo que não pôde ser salvo. */
export const LEAVE_WARNING =
  "O que você digitou ainda não foi salvo na sua conta e será perdido se sair desta tela. Sair mesmo assim?";

/**
 * Salva o perfil na conta em segundo plano, com debounce e um salvamento por vez
 * (o próximo leva a versão que o anterior devolveu). Se outra aba ou aparelho salvou
 * antes, para de salvar e avisa (`conflict`) com o que está salvo; a pessoa escolhe
 * entre usar o salvo (`acceptSaved`) ou manter o desta aba (`keepMine`), sem recarregar.
 * Enquanto houver algo não salvo, o navegador pergunta antes de fechar a aba. Ao sair
 * do editor por um link interno (que não dispara o `beforeunload`), o pendente é salvo
 * na hora; se o salvamento está parado ou falhou, pergunta antes de sair.
 *
 * O que falhou por rede ou por limite fica pendente e é tentado de novo sozinho: de tempos
 * em tempos, quando a conexão volta, ao voltar à aba e por botão (`retry`). Toda tentativa
 * leva a versão da tela, então nunca apaga o que outro aparelho salvou nesse meio tempo.
 * Ao esconder a página, o que esperava a pausa é salvo na hora: no celular, a aba pode ser
 * descartada sem aviso.
 *
 * Ao voltar ao primeiro plano (foco ou aba visível) sem nada pendente, confere a versão
 * no servidor; se outra aba ou aparelho salvou depois, avisa (`outdated`) antes de a
 * pessoa editar, e `loadSaved` traz o que está salvo.
 */
export function useProfileSave(
  owner: string,
  initialVersion: number,
  save: Save = saveProfile,
  check: Check = checkProfileVersion,
) {
  const [state, setState] = useState<SaveState>("saved");
  const [conflict, setConflict] = useState<Conflict | null>(null);
  const [outdated, setOutdated] = useState<Conflict | null>(null);
  const [discarded, setDiscarded] = useState<string[]>([]);
  const version = useRef(initialVersion);
  const pending = useRef<Profile | null>(null);
  /** Os perfis enviados sem resposta desde o último salvamento: um deles pode ter sido gravado. */
  const unconfirmed = useRef<Profile[]>([]);
  /** O salvamento em andamento, para quem precisa esperar por ele. */
  const inFlight = useRef<Promise<void> | null>(null);
  const mounted = useRef(false);
  const stopped = useRef(false);
  /** Parado só até entrar de novo: o que se digita fica guardado para o `retry`. */
  const holding = useRef(false);
  /** O último salvamento falhou (rede ou validação): o pendente pode não chegar ao servidor. */
  const failed = useRef(false);
  /** O próximo envio marcado (a pausa da digitação ou uma nova tentativa). */
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /**
   * Envia o pendente, um salvamento por vez, até não sobrar nada, parar ou falhar.
   * Devolve se o que falhou deve ser tentado de novo mais tarde.
   */
  const drain = useCallback(async (): Promise<boolean> => {
    const stop = (next: SaveState, profile: Profile) => {
      stopped.current = true;
      // o que não foi salvo continua pendente: o aviso ao fechar a aba segue valendo
      pending.current = pending.current ?? profile;
      setState(next);
    };
    const fail = (next: "error" | "busy" | "invalid", profile: Profile) => {
      pending.current = pending.current ?? profile;
      failed.current = true;
      setState(next);
      // o dado recusado daria na mesma: só a próxima edição tenta de novo
      return next !== "invalid";
    };
    while (!stopped.current && pending.current) {
      const profile = pending.current;
      pending.current = null;
      let result: SaveResult;
      try {
        result = await save(owner, profile, version.current);
      } catch {
        if (!unconfirmed.current.includes(profile)) unconfirmed.current.push(profile);
        return fail("error", profile);
      }
      if (result.status === "conflict") {
        const stored = result.profile;
        // A resposta anterior se perdeu, mas a gravação aconteceu: o "outro" salvamento
        // foi desta própria aba. Segue com a versão do servidor, sem alarme.
        if (unconfirmed.current.some((sent) => sameProfile(stored, sent))) {
          unconfirmed.current = [];
          version.current = result.version;
          pending.current = pending.current ?? profile;
          continue;
        }
        setOutdated(null);
        setConflict({ profile: stored, version: result.version });
        stop("conflict", profile);
        return false;
      }
      if (result.status === "unauthorized" || result.status === "account_changed") {
        holding.current = result.status === "unauthorized";
        stop(result.status, profile);
        return false;
      }
      if (result.status === "invalid" || result.status === "busy") {
        return fail(result.status, profile);
      }
      unconfirmed.current = [];
      failed.current = false;
      version.current = result.version;
      setDiscarded(result.discarded);
    }
    if (!stopped.current) setState("saved");
    return false;
  }, [owner, save]);

  /** Salva o pendente já. Com um salvamento em andamento, devolve ele, que leva o pendente junto. */
  const flush = useCallback((): Promise<void> => {
    const run = async () => {
      let tryAgain = false;
      try {
        tryAgain = await drain();
      } finally {
        inFlight.current = null;
      }
      // quem digitou enquanto isso já marcou o próximo envio
      if (tryAgain && mounted.current && !timer.current) timer.current = setTimeout(start, RETRY_DELAY_MS);
    };
    const start = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
      return (inFlight.current ??= run());
    };
    return start();
  }, [drain]);

  const update = useCallback(
    (profile: Profile) => {
      if (stopped.current) {
        // sem sessão a edição continua liberada: guarda a última para quando entrar de novo
        if (holding.current) pending.current = profile;
        return;
      }
      pending.current = profile;
      setState("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );

  /**
   * Conflito resolvido com o que está salvo: descarta o desta aba e devolve o perfil
   * salvo para a tela mostrar. As próximas edições partem da versão do servidor.
   */
  const acceptSaved = useCallback((): Profile | null => {
    if (!conflict) return null;
    version.current = conflict.version;
    pending.current = null;
    unconfirmed.current = [];
    stopped.current = false;
    setConflict(null);
    setDiscarded([]);
    setState("saved");
    return conflict.profile;
  }, [conflict]);

  /** Conflito resolvido com o desta aba: grava por cima do que está salvo, de propósito. */
  const keepMine = useCallback(() => {
    if (!conflict) return;
    version.current = conflict.version;
    unconfirmed.current = [];
    stopped.current = false;
    setConflict(null);
    setState("saving");
    void flush();
  }, [conflict, flush]);

  /** Tenta salvar já o que ficou pendente (a conexão voltou, ou a pessoa entrou de novo em outra aba). */
  const retry = useCallback(() => {
    stopped.current = false;
    holding.current = false;
    setState("saving");
    void flush();
  }, [flush]);

  /**
   * A tela ficou para trás (outra aba ou aparelho salvou): troca pelo que está salvo,
   * descartando o que ainda não foi salvo aqui, e devolve o perfil para a tela mostrar.
   */
  const loadSaved = useCallback((): Profile | null => {
    if (!outdated) return null;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    version.current = outdated.version;
    pending.current = null;
    unconfirmed.current = [];
    setOutdated(null);
    setDiscarded([]);
    setState("saved");
    return outdated.profile;
  }, [outdated]);

  /** Recarrega a página (outra conta entrou neste navegador). */
  const reload = useCallback(() => {
    pending.current = null;
    window.location.reload();
  }, []);

  /** Salva já o pendente e devolve se tudo o que está na tela ficou salvo. */
  const savePending = useCallback(async (): Promise<boolean> => {
    if (!stopped.current && (pending.current || inFlight.current)) await flush();
    return !pending.current;
  }, [flush]);

  /**
   * Antes de sair da conta: salva o pendente. Se não der, pergunta; devolve se pode sair.
   * O pendente continua guardado (sair também pode falhar), até `discardPending`.
   */
  const saveBeforeLeaving = useCallback(
    async (): Promise<boolean> => (await savePending()) || window.confirm(LEAVE_WARNING),
    [savePending],
  );

  /** A sessão acabou de propósito (saiu ou excluiu a conta): nada mais a salvar nem a perguntar. */
  const discardPending = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    pending.current = null;
    stopped.current = true;
  }, []);

  useEffect(() => {
    mounted.current = true;
    // a tela voltou a aparecer com algo que não foi salvo ao sair dela
    if (pending.current && !stopped.current && !timer.current) timer.current = setTimeout(flush, SAVE_DELAY_MS);
    const warn = (event: BeforeUnloadEvent) => {
      if (!pending.current && !inFlight.current) return;
      event.preventDefault();
      // navegadores antigos só perguntam com returnValue preenchido
      event.returnValue = "";
    };
    // Link interno (o logo, por exemplo) não dispara o `beforeunload`. Se o pendente
    // não vai ser salvo ao sair (salvamento parado ou falhando), pergunta antes.
    const guardLinks = (event: MouseEvent) => {
      if (!pending.current || !(stopped.current || failed.current)) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link) return;
      const leaving = leavesScreen({
        href: link.getAttribute("href"),
        target: link.target,
        download: link.hasAttribute("download"),
        button: event.button,
        modified: event.metaKey || event.ctrlKey || event.shiftKey || event.altKey,
        current: window.location.href,
      });
      if (leaving && !window.confirm(LEAVE_WARNING)) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    // na captura, antes do `onClick` do `next/link`, que respeita o `preventDefault`
    document.addEventListener("click", guardLinks, true);
    return () => {
      mounted.current = false;
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", guardLinks, true);
      // Saiu do editor (ou a tela ficou escondida) com edição esperando a pausa:
      // salva já, em vez de descartar. A Server Action segue depois de desmontar.
      if (timer.current) {
        clearTimeout(timer.current);
        timer.current = null;
      }
      if (pending.current && !stopped.current) void flush();
    };
  }, [flush]);

  // Com um envio marcado, adianta: a conexão voltou, a página foi escondida (no celular ela
  // pode ser descartada antes da pausa) ou a pessoa voltou a ela.
  useEffect(() => {
    const saveNow = () => {
      if (timer.current) void flush();
    };
    window.addEventListener("online", saveNow);
    window.addEventListener("focus", saveNow);
    document.addEventListener("visibilitychange", saveNow);
    return () => {
      window.removeEventListener("online", saveNow);
      window.removeEventListener("focus", saveNow);
      document.removeEventListener("visibilitychange", saveNow);
    };
  }, [flush]);

  // Ao voltar à aba: uma consulta pequena, que só traz o currículo se ele mudou.
  useEffect(() => {
    let checking = false;
    let lastCheck = -Infinity;
    const idle = () => !stopped.current && !inFlight.current && !pending.current && !timer.current;
    const onReturn = async () => {
      if (document.visibilityState !== "visible" || checking || !idle()) return;
      const now = Date.now();
      if (now - lastCheck < CHECK_INTERVAL_MS) return;
      lastCheck = now;
      checking = true;
      const base = version.current;
      let result: VersionCheck;
      try {
        result = await check(owner, base);
      } catch {
        return; // sem rede: o próximo salvamento confere de qualquer jeito
      } finally {
        checking = false;
      }
      // a pessoa começou a editar ou salvou enquanto isso: o salvamento cuida do resto
      if (!idle() || version.current !== base) return;
      if (result.status === "newer" && result.version > base) {
        setOutdated({ profile: result.profile, version: result.version });
      } else if (result.status === "unauthorized" || result.status === "account_changed") {
        stopped.current = true;
        holding.current = result.status === "unauthorized";
        setState(result.status);
      }
    };
    const onReturnEvent = () => void onReturn();
    window.addEventListener("focus", onReturnEvent);
    document.addEventListener("visibilitychange", onReturnEvent);
    return () => {
      window.removeEventListener("focus", onReturnEvent);
      document.removeEventListener("visibilitychange", onReturnEvent);
    };
  }, [owner, check]);

  return {
    state,
    /** Campos inválidos que ficaram de fora do último salvamento. */
    discarded,
    update,
    reload,
    retry,
    conflict,
    acceptSaved,
    keepMine,
    outdated,
    loadSaved,
    savePending,
    saveBeforeLeaving,
    discardPending,
  };
}
