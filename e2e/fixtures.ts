import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";
import { paths } from "@/lib/paths";
import { SUBJECTS, emailTo } from "./outbox";

export const PASSWORD = "senha-de-teste-123";

/** E-mail único por teste: cada um começa com uma conta nova e vazia. */
export const uniqueEmail = () =>
  `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@exemplo.test`;

/** A tela inicial de quem entrou (e2e/account-email.spec.ts). */
export const HOME = paths.home;

/** Cria uma conta pela API do Better Auth, sem confirmar o e-mail (e sem sessão). */
export const signUpUnconfirmed = async (
  request: APIRequestContext,
  baseURL: string,
  email = uniqueEmail(),
  name = "Pessoa de Teste",
) => {
  const response = await request.post("/api/auth/sign-up/email", {
    data: { name, email, password: PASSWORD, callbackURL: "/confirmar-email" },
    headers: { origin: baseURL },
  });
  expect(response.ok(), await response.text()).toBe(true);
  return email;
};

/**
 * Cria uma conta pela API e abre o link de confirmação do e-mail, que já entra
 * na conta: o cookie de sessão fica no contexto do navegador do teste.
 */
export const signUpByApi = async (
  request: APIRequestContext,
  baseURL: string,
  email = uniqueEmail(),
  name = "Pessoa de Teste",
) => {
  await signUpUnconfirmed(request, baseURL, email, name);
  const { link } = await emailTo(email, SUBJECTS.confirm);
  const confirmed = await request.get(link);
  expect(confirmed.url()).toContain("/confirmar-email");
  expect(confirmed.url()).not.toContain("error=");
  return email;
};

/** Entra pela tela de entrar, sem esperar o resultado (e2e/account-email.spec.ts). */
export const signInByForm = async (page: Page, email: string, password: string) => {
  await page.goto(paths.signIn);
  await signIn(page, email, password);
};

/**
 * Testes do app: cada um roda com uma conta nova, já logada. Para testar sem
 * login, use o `test` do próprio Playwright.
 */
export const test = base.extend({
  page: async ({ page, baseURL }, provide) => {
    await signUpByApi(page.request, baseURL!);
    await provide(page);
  },
});

export { expect };

/** Espera as mudanças chegarem ao banco (o app marca com `data-saving` o que ainda está salvando). */
export const saved = async (page: Page) => {
  await expect(page.locator("[data-saving]")).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "Salvo na sua conta" })).toBeVisible();
};

/** Abre o editor e espera o currículo da conta carregar e a tela hidratar. */
export const openEditor = async (page: Page) => {
  await page.goto("/app");
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toBeVisible();
  await saved(page);
};

/** Entra pela tela de login. */
export const signIn = async (page: Page, email: string, password = PASSWORD) => {
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar" }).click();
};
