"use client";

import { useId, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Icon } from "@/components/ui/icons";
import { BUTTON, KICKER } from "@/components/ui/styles";
import { authClient } from "@/lib/auth-client";
import { ACCOUNT_HEADER, deleteErrorMessage } from "@/lib/auth-form";
import { exportMyData } from "@/lib/data/actions";
import { dataExportFileName } from "@/lib/data-export";
import type { Account } from "@/types/account";

/**
 * Navegação completa de propósito, não `router.push`: descarta o estado e o
 * cache do roteador, para nada da conta ficar na memória da aba depois de sair.
 */
const leave = () => window.location.assign(new URL("/", window.location.origin));

/** Baixa um arquivo gerado na própria página. */
const download = (content: string, type: string, name: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

/** A conta logada, com Baixar meus dados, Sair, Sair de todos os aparelhos e Excluir conta (que pede a senha). */
export const AccountCard = ({
  account,
  beforeExport = async () => true,
  beforeSignOut = async () => true,
  onSignedOut = () => {},
}: {
  account: Account;
  /** Salva o que está pendente antes de baixar os dados, que vêm do banco; `false` se não deu. */
  beforeExport?: () => Promise<boolean>;
  /** Salva o que está pendente antes de encerrar a sessão; `false` cancela a saída. */
  beforeSignOut?: () => Promise<boolean>;
  /** A sessão acabou (saiu ou excluiu a conta), antes de trocar de página. */
  onSignedOut?: () => void;
}) => {
  const titleId = useId();
  const passwordId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [password, setPassword] = useState("");
  /** Erro da exclusão, mostrado no diálogo e ligado ao campo da senha. */
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteErrorId = useId();
  const passwordRef = useRef<HTMLInputElement>(null);

  const closeDelete = () => {
    if (pending) return;
    setConfirmDelete(false);
    setPassword("");
    setDeleteError(null);
  };

  /**
   * Sai da conta. `everywhere` encerra antes as sessões dos outros aparelhos (um celular
   * perdido, um computador emprestado): sem cache da sessão no cookie, elas caem na hora.
   */
  const signOut = async (everywhere = false) => {
    // aria-disabled, não disabled: o botão pode estar com o foco quando o pedido termina
    if (pending) return;
    setPending(true);
    setError(null);
    // com a sessão encerrada, a última edição não teria mais como ser salva
    if (!(await beforeSignOut())) {
      setPending(false);
      return;
    }
    const others = everywhere ? await authClient.revokeOtherSessions().catch(() => ({ error: true })) : { error: null };
    const { error } = others.error ? others : await authClient.signOut().catch(() => ({ error: true }));
    if (error) {
      setPending(false);
      setError("Não foi possível sair. Verifique sua conexão e tente de novo.");
      return;
    }
    onSignedOut();
    leave();
  };

  /** A conta e o currículo, num arquivo JSON. */
  const exportData = async () => {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const saved = await beforeExport();
      const result = await exportMyData(account.id);
      if (result.status === "ok") {
        const now = new Date();
        download(JSON.stringify(result.data, null, 2), "application/json", dataExportFileName(now));
        if (!saved) setError("O arquivo foi baixado sem a sua última edição, que ainda não foi salva na conta.");
      } else if (result.status === "account_changed") {
        setError("Outra conta entrou neste navegador. Recarregue a página.");
      } else {
        setError("Sua sessão terminou. Entre de novo para baixar os dados.");
      }
    } catch {
      setError("Não foi possível baixar os dados. Verifique sua conexão e tente de novo.");
    } finally {
      setPending(false);
    }
  };

  /**
   * O diálogo fica aberto até a resposta: com a senha errada, o erro aparece nele, ligado
   * ao campo, e o foco volta para a senha (o foco não cai no `<body>`).
   */
  const deleteAccount = async () => {
    if (pending) return;
    setPending(true);
    setError(null);
    setDeleteError(null);
    const { error } = await authClient
      .deleteUser({ password, fetchOptions: { headers: { [ACCOUNT_HEADER]: account.id } } })
      .catch(() => ({ error: { code: "NETWORK" } }));
    if (error) {
      setPending(false);
      setDeleteError(deleteErrorMessage(error.code));
      passwordRef.current?.focus();
      passwordRef.current?.select();
      return;
    }
    onSignedOut();
    leave();
  };

  return (
    <section className="rounded-card border-line bg-surface border p-4" aria-labelledby={titleId}>
      <h2 id={titleId} className={KICKER}>
        Sua conta
      </h2>
      <div className="mt-3 flex min-w-0 items-center gap-3">
        <span
          aria-hidden="true"
          className="border-line bg-sunken grid size-9 shrink-0 place-items-center rounded-full border text-sm font-semibold"
        >
          {account.name.trim().charAt(0).toUpperCase() || <Icon name="user" size={18} />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{account.name}</p>
          <p className="text-muted truncate text-[13px]">{account.email}</p>
        </div>
      </div>
      <button
        type="button"
        className={`${BUTTON.secondary} mt-4 w-full px-2.5 text-sm whitespace-nowrap`}
        onClick={exportData}
        aria-disabled={pending}
      >
        <Icon name="download" size={16} />
        Baixar meus dados
      </button>
      <div className="mt-1.5 flex gap-1.5">
        <button type="button" className={`${BUTTON.secondary} flex-1 px-2.5 text-sm whitespace-nowrap`} onClick={() => signOut()} aria-disabled={pending}>
          <Icon name="log-out" size={16} />
          Sair
        </button>
        <button
          type="button"
          className={`${BUTTON.ghost} text-danger hover:bg-danger-soft hover:text-danger flex-1 px-2.5 text-sm whitespace-nowrap`}
          onClick={() => !pending && setConfirmDelete(true)}
          aria-disabled={pending}
        >
          Excluir conta
        </button>
      </div>
      <button
        type="button"
        className={`${BUTTON.secondary} mt-1.5 w-full px-2.5 text-sm whitespace-nowrap`}
        onClick={() => signOut(true)}
        aria-disabled={pending}
      >
        <Icon name="log-out" size={16} />
        Sair de todos os aparelhos
      </button>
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
          confirmDisabled={!password || pending}
        >
          <label htmlFor={passwordId} className="text-sm font-semibold">
            Sua senha
          </label>
          <input
            ref={passwordRef}
            id={passwordId}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setDeleteError(null);
            }}
            aria-invalid={deleteError ? true : undefined}
            aria-describedby={deleteError ? deleteErrorId : undefined}
            className="border-field bg-sunken focus:border-accent focus:ring-accent/15 mt-1.5 min-h-11 w-full rounded-field border px-4 focus:ring-4 focus:outline-none"
          />
          {deleteError && (
            <p id={deleteErrorId} role="alert" className="text-warn-ink mt-2 flex items-start gap-1.5 text-sm">
              <Icon name="alert" size={16} className="text-warn-icon mt-0.5 shrink-0" />
              <span>{deleteError}</span>
            </p>
          )}
        </ConfirmDialog>
      )}
    </section>
  );
};
