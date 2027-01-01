"use client";

import { use, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { FormLoadContext } from "@/components/editor/form-load";
import { BUTTON } from "@/components/ui/styles";

const FOCUSABLE = "button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])";

type Notice = {
  message: string;
  /** Desfaz a remoção; só existe logo depois de remover. */
  undo?: () => void;
};

type RemoveOptions = {
  index: number;
  /** Ex.: "Experiência 2 removida." */
  message: string;
  /** Ex.: "Experiência 2 restaurada." */
  restoredMessage: string;
  remove: () => void;
  /** Põe o item de volta na mesma posição. */
  restore: () => void;
};

/**
 * Remover um item de uma lista do editor sem perder o foco nem o aviso. O botão de
 * remover some junto com o item, então o foco vai para o item que ficou na mesma
 * posição (o seguinte) ou, sem ele, para "Adicionar …". A remoção é anunciada num
 * `role="status"` e pode ser desfeita até a próxima remoção ou adição, ou até o formulário
 * ser trocado pelo que está salvo: a versão salva pode ainda ter o item, que entraria repetido.
 *
 * `listRef` vai no contêiner da lista (os itens têm `data-item`) e `addRef` no botão
 * "Adicionar …". O `RemovalNotice` mostra o aviso e o "Desfazer".
 */
export const useItemRemoval = () => {
  const listRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const load = use(FormLoadContext);
  const [current, setCurrent] = useState<(Notice & { load: number }) | null>(null);
  const notice: Notice | null = current?.load === load ? current : null;

  const focusItem = (index: number) => {
    const items = listRef.current?.querySelectorAll<HTMLElement>("[data-item]") ?? [];
    const target = items[index]?.querySelector<HTMLElement>(FOCUSABLE);
    (target ?? addRef.current)?.focus();
  };

  const removeItem = ({ index, message, restoredMessage, remove, restore }: RemoveOptions) => {
    const undo = () => {
      flushSync(() => {
        restore();
        setCurrent({ message: restoredMessage, load });
      });
      focusItem(index);
    };
    flushSync(() => {
      remove();
      setCurrent({ message, undo, load });
    });
    focusItem(index);
  };

  /** Some com o aviso (ao adicionar um item, por exemplo). */
  const clear = () => setCurrent(null);

  return { listRef, addRef, notice, removeItem, clear };
};

/**
 * Aviso de item removido, com "Desfazer". A região `role="status"` existe antes do aviso,
 * para o leitor de tela ler quando ele aparece.
 */
export const RemovalNotice = ({ notice }: { notice: Notice | null }) => (
  <div className={notice ? "bg-sunken rounded-card flex flex-wrap items-center justify-between gap-3 px-4 py-2" : undefined}>
    <p role="status" className={notice ? "text-sm" : "sr-only"}>
      {notice?.message}
    </p>
    {notice?.undo && (
      <button type="button" className={`${BUTTON.secondary} text-sm`} onClick={notice.undo}>
        Desfazer
      </button>
    )}
  </div>
);

