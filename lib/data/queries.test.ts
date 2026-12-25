// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import type { Profile } from "@/lib/schema";
import { completeProfile } from "@/tests/fixtures";

// Só a leitura da linha é testada aqui: as consultas rodam contra um Postgres em postgres.test.ts.
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));

import { toSaved } from "@/lib/data/queries";

const row = (data: unknown) => ({ id: "p1", version: 4, data: data as Profile }) as Parameters<typeof toSaved>[0];

describe("toSaved", () => {
  it("um currículo salvo sem uma lista abre com o resto preservado", () => {
    const old: Partial<Profile> = completeProfile();
    delete old.languages;
    const saved = toSaved(row(old));
    expect(saved.version).toBe(4);
    expect(saved.profile).toEqual({ ...old, id: "p1", languages: [] });
  });

  it("um currículo ilegível lança erro sem os dados, em vez de abrir vazio", () => {
    expect(() => toSaved(row({ ...completeProfile(), experiences: "Ana" }))).toThrow(/^O currículo salvo não pôde ser lido\.$/);
  });
});
