"use client";

import { AccountCard } from "@/components/account-card";
import { EditorShell } from "@/components/editor/editor-shell";
import { useProfileSave } from "@/hooks/use-profile-save";
import type { SavedProfile } from "@/lib/profile-input";
import type { Account } from "@/types/account";

type Props = { account: Account; initial: SavedProfile };

/** O editor do currículo: abre com o perfil da conta e salva enquanto a pessoa edita. */
export const EditorScreen = ({ account, initial }: Props) => {
  const { state, update, reload } = useProfileSave(account.id, initial.version);
  return (
    <EditorShell
      initialData={{ profile: initial.profile }}
      state={state}
      onChange={({ profile }) => update(profile)}
      onReload={reload}
      footer={<AccountCard account={account} />}
    />
  );
};
