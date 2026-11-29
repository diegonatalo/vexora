"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveProfile } from "@/lib/data/actions";
import type { SaveResult } from "@/lib/profile-input";
import type { Profile } from "@/lib/schema";

export type SaveState = "saving" | "saved" | "error" | "conflict";

const SAVE_DELAY_MS = 600;

type Save = (owner: string, profile: Profile, version: number) => Promise<SaveResult>;

/**
 * Salva o perfil na conta em segundo plano, com debounce e um salvamento por vez
 * (o próximo leva a versão que o anterior devolveu). Se outra aba ou aparelho
 * salvou antes, para de salvar e avisa (`conflict`): recarregar traz o mais novo.
 * Enquanto houver algo não salvo, o navegador pergunta antes de fechar a aba.
 */
export function useProfileSave(owner: string, initialVersion: number, save: Save = saveProfile) {
  const [state, setState] = useState<SaveState>("saved");
  const version = useRef(initialVersion);
  const pending = useRef<Profile | null>(null);
  const inFlight = useRef(false);
  const stopped = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Salva o pendente; o que chegar durante um salvamento vai logo depois, com a versão nova. */
  const flush = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      while (!stopped.current && pending.current) {
        const profile = pending.current;
        pending.current = null;
        let result: SaveResult;
        try {
          result = await save(owner, profile, version.current);
        } catch {
          // guarda para tentar de novo na próxima edição
          pending.current = pending.current ?? profile;
          setState("error");
          return;
        }
        if (result.status === "conflict") {
          stopped.current = true;
          // o que não foi salvo continua pendente: o aviso ao fechar a aba segue valendo
          pending.current = pending.current ?? profile;
          setState("conflict");
          return;
        }
        version.current = result.version;
      }
      if (!stopped.current) setState("saved");
    } finally {
      inFlight.current = false;
    }
  }, [owner, save]);

  const update = useCallback(
    (profile: Profile) => {
      if (stopped.current) return;
      pending.current = profile;
      setState("saving");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );

  /** Depois de um conflito: descarta o que não deu para salvar e abre o mais novo. */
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
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  return { state, update, reload };
}
