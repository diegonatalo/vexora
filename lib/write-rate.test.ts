import { describe, expect, it } from "vitest";
import { WRITE_RATE, writeLimitKey } from "@/lib/write-rate";

/*
 * A contagem em si fica em `lib/account-rate-limit.ts` (com o teste do modelo) e roda
 * contra o Postgres em `lib/data/postgres.test.ts`.
 */

describe("WRITE_RATE", () => {
  it("o teto é folgado para quem digita: mais de um salvamento a cada pausa de 600 ms", () => {
    expect(WRITE_RATE.max / (WRITE_RATE.windowMs / 600)).toBeGreaterThanOrEqual(1);
  });

  it("o contador da conta tem chave própria do vexora em rate_limit", () => {
    expect(writeLimitKey("u1")).toBe("vexora:writes:u1");
  });
});
