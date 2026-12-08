import { describe, expect, it } from "vitest";
import { paths, signInPath } from "@/lib/paths";

describe("signInPath", () => {
  it("sem página de volta, ou voltando ao início do app, é só /entrar", () => {
    expect(signInPath()).toBe(paths.signIn);
    expect(signInPath("/app")).toBe(paths.signIn);
  });

  it("guarda a página pedida, codificada", () => {
    expect(signInPath("/app?secao=experiencia")).toBe("/entrar?de=%2Fapp%3Fsecao%3Dexperiencia");
  });
});

describe("telas dos e-mails da conta", () => {
  it("ficam nos caminhos do contrato (lib/account-emails.ts e e2e/account-email.spec.ts)", () => {
    expect(paths.forgotPassword).toBe("/recuperar-senha");
    expect(paths.resetPassword).toBe("/redefinir-senha");
    expect(paths.confirmEmail).toBe("/confirmar-email");
  });
});
