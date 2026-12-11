"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { checkProfileVersion, saveProfile } from "@/lib/data/actions";
import { leavesScreen } from "@/lib/leave-link";
import { sameProfile, type SaveResult, type VersionCheck } from "@/lib/profile-input";
import type { Profile } from "@/lib/schema";

/**
 * - `error`: falha inesperada (rede): a próxima edição tenta de novo.
 * - `conflict`: outra aba ou aparelho salvou antes; a tela trava até a pessoa escolher.
 * - `unauthorized`: a sessão acabou; é preciso entrar de novo.
 * - `account_changed`: outra conta entrou neste navegador; é preciso recarregar.
 * - `invalid`: o currículo não passou na validação do servidor (ex.: grande demais).
 * - `busy`: salvamentos demais em pouco tempo (limite da conta); a próxima edição tenta de novo.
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
  const version = useRef(initialVersion);
  const pending = useRef<Profile | null>(null);
  /** O último perfil cuja resposta se perdeu (a gravação pode ter acontecido). */
  const unconfirmed = useRef<Profile | null>(null);
  const inFlight = useRef(false);
  const stopped = useRef(false);
  /** Parado só até entrar de novo: o que se digita fica guardado para o `retry`. */
  const holding = useRef(false);
  /** O último salvamento falhou (rede ou validação): o pendente pode não chegar ao servidor. */
  const failed = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Salva o pendente; o que chegar durante um salvamento vai logo depois, com a versão nova. */
  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (inFlight.current) return;
    inFlight.current = true;
    const stop = (next: SaveState, profile: Profile) => {
      stopped.current = true;
      // o que não foi salvo continua pendente: o aviso ao fechar a aba segue valendo
      pending.current = pending.current ?? profile;
      setState(next);
    };
    try {
      while (!stopped.current && pending.current) {
        const profile = pending.current;
        pending.current = null;
        let result: SaveResult;
        try {
          result = await save(owner, profile, version.current);
        } catch {
          // guarda para tentar de novo na próxima edição
          unconfirmed.current = profile;
          pending.current = pending.current ?? profile;
          failed.current = true;
          setState("error");
          return;
        }
        if (result.status === "conflict") {
          // A resposta anterior se perdeu, mas a gravação aconteceu: o "outro" salvamento
          // foi desta própria aba. Segue com a versão do servidor, sem alarme.
          if (unconfirmed.current && sameProfile(result.profile, unconfirmed.current)) {
            unconfirmed.current = null;
            version.current = result.version;
            pending.current = pending.current ?? profile;
            continue;
          }
          setOutdated(null);
          setConflict({ profile: result.profile, version: result.version });
          stop("conflict", profile);
          return;
        }
        if (result.status === "unauthorized" || result.status === "account_changed") {
          holding.current = result.status === "unauthorized";
          stop(result.status, profile);
          return;
        }
        if (result.status === "invalid" || result.status === "busy") {
          // não para: a próxima edição (ex.: apagar o texto colado) tenta de novo
          pending.current = pending.current ?? profile;
          failed.current = true;
          setState(result.status);
          return;
        }
        unconfirmed.current = null;
        failed.current = false;
        version.current = result.version;
      }
      if (!stopped.current) setState("saved");
    } finally {
      inFlight.current = false;
    }
  }, [owner, save]);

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
    unconfirmed.current = null;
    stopped.current = false;
    setConflict(null);
    setState("saved");
    return conflict.profile;
  }, [conflict]);

  /** Conflito resolvido com o desta aba: grava por cima do que está salvo, de propósito. */
  const keepMine = useCallback(() => {
    if (!conflict) return;
    version.current = conflict.version;
    unconfirmed.current = null;
    stopped.current = false;
    setConflict(null);
    setState("saving");
    void flush();
  }, [conflict, flush]);

  /** Volta a salvar o que ficou pendente (depois de entrar de novo em outra aba). */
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
    unconfirmed.current = null;
    setOutdated(null);
    setState("saved");
    return outdated.profile;
  }, [outdated]);

  /** Recarrega a página (outra conta entrou neste navegador). */
  const reload = useCallback(() => {
    pending.current = null;
    window.location.reload();
  }, []);

  useEffect(() => {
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

  return { state, update, reload, retry, conflict, acceptSaved, keepMine, outdated, loadSaved };
}
