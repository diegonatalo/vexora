"use client";

import { useCallback } from "react";
import { AccountCard } from "@/components/account-card";
import { EditorShell } from "@/components/editor/editor-shell";
import { useProfileSave } from "@/hooks/use-profile-save";
import type { SavedProfile } from "@/lib/profile-input";
import type { AppData } from "@/lib/schema";
import type { Account } from "@/types/account";

type Props = { account: Account; initial: SavedProfile };

/** O editor do currículo: abre com o perfil da conta e salva enquanto a pessoa edita. */
export const EditorScreen = ({ account, initial }: Props) => {
  const {
    state,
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
  } = useProfileSave(account.id, initial.version);
  // Estável entre renderizações: o editor se inscreve no formulário com ela.
  const onChange = useCallback(({ profile }: AppData) => update(profile), [update]);
  return (
    <EditorShell
      initialData={{ profile: initial.profile }}
      state={state}
      discarded={discarded}
      onChange={onChange}
      onReload={reload}
      onRetry={retry}
      conflict={conflict}
      onAcceptSaved={acceptSaved}
      onKeepMine={keepMine}
      outdated={outdated !== null}
      onLoadSaved={loadSaved}
      footer={
        <AccountCard
          account={account}
          beforeExport={savePending}
          beforeSignOut={saveBeforeLeaving}
          onSignedOut={discardPending}
        />
      }
    />
  );
};
