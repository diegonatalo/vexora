"use client";

import { useRef, type ReactNode } from "react";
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
  useFocusTrap(dialogRef, onCancel);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-4 backdrop-blur-sm sm:items-center"
      onClick={onCancel}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="rounded-card border-line bg-surface shadow-pop w-full max-w-sm border p-6"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!confirmDisabled) onConfirm();
          }}
        >
          <h2 className="font-display text-2xl font-bold tracking-tight text-balance">{title}</h2>
          <p className="text-muted mt-2 text-pretty">{description}</p>
          {children && <div className="mt-4">{children}</div>}
          <div className="mt-6 flex gap-2">
            <button type="button" onClick={onCancel} className={`${BUTTON.secondary} flex-1`}>
              {cancelLabel}
            </button>
            <button type="submit" disabled={confirmDisabled} className={`${BUTTON.danger} flex-1`}>
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
