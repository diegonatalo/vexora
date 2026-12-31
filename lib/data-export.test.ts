import { describe, expect, it } from "vitest";
import { buildDataExport, dataExportFileName, DATA_EXPORT_VERSION } from "@/lib/data-export";
import { createEmptyProfile } from "@/lib/schema";

const now = new Date("2026-12-10T13:00:00Z");
const account = { name: "Ana", email: "ana@exemplo.test", createdAt: new Date("2026-01-02T03:04:05Z") };

describe("buildDataExport", () => {
  it("leva a conta e o currículo, com o app, a versão e a data", () => {
    const profile = { ...createEmptyProfile(), fullName: "Ana Souza" };
    expect(buildDataExport(account, profile, now)).toEqual({
      app: "vexora",
      version: DATA_EXPORT_VERSION,
      exportedAt: "2026-12-10T13:00:00.000Z",
      account: { name: "Ana", email: "ana@exemplo.test", createdAt: "2026-01-02T03:04:05.000Z" },
      profile,
    });
  });

  it("não leva nada além de nome, e-mail e data de criação da conta", () => {
    const extra = { ...account, id: "user-1", password: "hash", emailVerified: true };
    expect(Object.keys(buildDataExport(extra, null, now).account)).toEqual(["name", "email", "createdAt"]);
  });

  it("sem currículo salvo, o currículo vai como null", () => {
    expect(buildDataExport(account, null, now).profile).toBeNull();
  });
});

describe("dataExportFileName", () => {
  it("tem a data e nada da pessoa", () => {
    expect(dataExportFileName(now)).toBe("vexora-meus-dados-2026-12-10.json");
  });

  it("à noite, ainda é o dia do aparelho, e não o de Londres", () => {
    expect(dataExportFileName(new Date(2026, 11, 31, 23, 30))).toBe("vexora-meus-dados-2026-12-31.json");
    expect(dataExportFileName(new Date(2027, 0, 1, 0, 5))).toBe("vexora-meus-dados-2027-01-01.json");
  });
});
