"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/ui/icons";
import { BUTTON } from "@/components/ui/styles";
import { authClient } from "@/lib/auth-client";
import { ACCOUNT_HEADER, deleteErrorMessage } from "@/lib/auth-form";
import type { Account } from "@/types/account";

/**
 * Navegação completa de propósito, não `router.push`: descarta o estado e o
 * cache do roteador, para nada da conta ficar na memória da aba depois de sair.
 */
const leave = () => window.location.assign(new URL("/", window.location.origin));

/** A conta logada, com Sair e Excluir conta (que pede a senha). */
export const AccountCard = ({ account }: { account: Account }) => {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");

  const closeDelete = () => {
    setConfirmDelete(false);
    setPassword("");
  };

  const signOut = async () => {
    setPending(true);
    setError(null);
    const { error } = await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setPending(false);
      setError("Não foi possível sair. Verifique sua conexão e tente de novo.");
      return;
    }
    leave();
  };

  const deleteAccount = async () => {
    const typed = password;
    closeDelete();
    setPending(true);
    setError(null);
    const { error } = await authClient
      .deleteUser({ password: typed, fetchOptions: { headers: { [ACCOUNT_HEADER]: account.id } } })
      .catch(() => ({ error: { code: "NETWORK" } }));
    if (error) {
      setPending(false);
      setError(deleteErrorMessage(error.code));
      return;
    }
    leave();
  };

  return (
    <section className="border-line bg-sunken/60 rounded-2xl border p-5" aria-labelledby="account-title">
      <h2 id="account-title" className="font-display flex items-center gap-2 text-lg font-semibold">
        <Icon name="user" size={20} className="text-accent" />
        Sua conta
      </h2>
      <p className="mt-1.5 truncate font-medium">{account.name}</p>
      <p className="text-muted truncate text-sm">{account.email}</p>
      <p className="text-muted mt-2 text-sm">
        O currículo fica salvo na sua conta e abre em qualquer computador ou celular em que você entrar.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className={BUTTON.secondary} onClick={signOut} disabled={pending}>
          <Icon name="log-out" size={18} />
          Sair
        </button>
        <button type="button" className={BUTTON.ghost} onClick={() => setConfirmDelete(true)} disabled={pending}>
          <Icon name="trash" size={18} />
          Excluir conta
        </button>
      </div>
      {error && (
        <p role="alert" className="text-warn-ink mt-3 flex items-start gap-1.5 text-sm">
          <Icon name="alert" size={16} className="text-warn-icon mt-0.5 shrink-0" />
          <span>{error}</span>
        </p>
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Excluir sua conta?"
          description="A conta e o currículo salvo nela são apagados para sempre. Essa ação não pode ser desfeita."
          confirmLabel="Excluir conta"
          cancelLabel="Cancelar"
          onConfirm={deleteAccount}
          onCancel={closeDelete}
          confirmDisabled={!password}
        >
          <label htmlFor="delete-password" className="text-sm font-semibold">
            Sua senha
          </label>
          <input
            id="delete-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="border-field bg-sunken focus:border-accent focus:ring-accent/15 mt-1.5 min-h-11 w-full rounded-field border px-4 focus:ring-4 focus:outline-none"
          />
        </ConfirmDialog>
      )}
    </section>
  );
};
