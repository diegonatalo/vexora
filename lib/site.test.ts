import { getCookies } from "better-auth/cookies";
import { describe, expect, it } from "vitest";
import { sessionCookieName } from "@/lib/site";

describe("sessionCookieName", () => {
  it.each(["https://vexoradn.vercel.app", "http://localhost:3000"])("%s: é o nome que o Better Auth usa", (baseURL) => {
    expect(sessionCookieName(baseURL)).toBe(getCookies({ baseURL }).sessionToken.name);
  });

  it("no site publicado, tem o prefixo", () => {
    expect(sessionCookieName("https://vexoradn.vercel.app")).toBe("__Secure-better-auth.session_token");
  });
});
