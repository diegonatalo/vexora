import { expect, test as base, type APIRequestContext, type Page } from "@playwright/test";

export const PASSWORD = "senha-de-teste-123";

/** E-mail único por teste: cada um começa com uma conta nova e vazia. */
export const uniqueEmail = () =>
  `e2e-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}@exemplo.test`;

/**
 * Cria uma conta pela API do Better Auth. A resposta já traz o cookie de
 * sessão, que fica no contexto do navegador do teste.
 */
export const signUpByApi = async (
  request: APIRequestContext,
  baseURL: string,
  email = uniqueEmail(),
  name = "Pessoa de Teste",
) => {
  const response = await request.post("/api/auth/sign-up/email", {
    data: { name, email, password: PASSWORD },
    headers: { origin: baseURL },
  });
  expect(response.ok(), await response.text()).toBe(true);
  return email;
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
