"use client";

import { useId, useRef, type ReactNode } from "react";
import { Icon } from "@/components/ui/icons";
import { BUTTON } from "@/components/ui/styles";
import { useFocusTrap } from "@/hooks/use-focus-trap";

type ConfirmDialogProps = {
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /** Campos entre o texto e os botões (ex.: a senha para excluir a conta); Enter confirma. */
  children?: ReactNode;
  /** Desliga o "confirmar" sem tirá-lo do Tab (`aria-disabled`): o clique e o Enter são ignorados. */
  confirmDisabled?: boolean;
};

/** Pergunta antes de uma ação sem volta. Prende o foco e fecha com Esc ou clique fora. */
export const ConfirmDialog = ({
  title,
  description,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  children,
  confirmDisabled = false,
}: ConfirmDialogProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  useFocusTrap(dialogRef, onCancel);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-3 sm:items-center sm:p-6 dark:bg-black/65"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        // o título dá o nome e o aviso é lido ao abrir, mesmo com o foco indo direto para um campo
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClick={(e) => e.stopPropagation()}
        className="border-line bg-surface shadow-pop w-full max-w-[420px] rounded-[20px] border p-6 sm:rounded-2xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!confirmDisabled) onConfirm();
          }}
        >
          <span aria-hidden="true" className="bg-danger-soft text-danger grid size-10 place-items-center rounded-field">
            <Icon name="trash" size={20} />
          </span>
          <h2 id={titleId} className="mt-4 text-[22px] font-semibold tracking-[-0.02em] text-balance">{title}</h2>
          <p id={descriptionId} className="text-ink-2 mt-2 text-pretty">
            {description}
          </p>
          {children && <div className="mt-4">{children}</div>}
          <div className="mt-6 flex gap-2">
            <button type="button" onClick={onCancel} className={`${BUTTON.secondary} flex-1`}>
              {cancelLabel}
            </button>
            <button type="submit" aria-disabled={confirmDisabled || undefined} className={`${BUTTON.danger} flex-1`}>
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
