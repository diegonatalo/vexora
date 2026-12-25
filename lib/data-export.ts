import type { Profile } from "@/lib/schema";

/** Versão do formato do arquivo "Baixar meus dados". */
export const DATA_EXPORT_VERSION = 1;

export type DataExport = {
  app: "vexora";
  version: number;
  exportedAt: string;
  account: { name: string; email: string; createdAt: string };
  profile: Profile | null;
};

/**
 * A conta e o currículo, num arquivo que a pessoa leva (LGPD, art. 18, V). A senha (hash), as
 * sessões, as contagens e os links de e-mail ficam de fora, e a política diz isso.
 */
export const buildDataExport = (
  account: { name: string; email: string; createdAt: Date },
  profile: Profile | null,
  now: Date,
): DataExport => ({
  app: "vexora",
  version: DATA_EXPORT_VERSION,
  exportedAt: now.toISOString(),
  account: { name: account.name, email: account.email, createdAt: account.createdAt.toISOString() },
  profile,
});

/** O nome do arquivo, com a data e sem nada da pessoa. */
export const dataExportFileName = (now: Date) => `vexora-meus-dados-${now.toISOString().slice(0, 10)}.json`;
