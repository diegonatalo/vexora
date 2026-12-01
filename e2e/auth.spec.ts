import { expect, test } from "@playwright/test";
import { PASSWORD, openEditor, saved, signIn, signUpByApi, uniqueEmail } from "./fixtures";

test("sem login, o editor manda para entrar e volta para ele depois", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();

  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");
  await signIn(page, email);
  await expect(page).toHaveURL("/app");
  await expect(page.getByLabel("Nome completo")).toBeVisible();
});

test("cria a conta pela tela, o currículo fica na conta e volta ao entrar de novo", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/cadastro");
  await page.getByLabel("Nome", { exact: true }).fill("Ana");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page).toHaveURL("/app");
  await saved(page);

  await page.getByLabel("Nome completo").fill("Ana Pereira");
  await saved(page);

  await expect(page.getByRole("main").getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");

  await signIn(page, email);
  await expect(page).toHaveURL("/app");
  await expect(page.getByLabel("Nome completo")).toHaveValue("Ana Pereira");
});

test("senha errada mostra o erro e não entra", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();
  await page.goto("/entrar");
  await signIn(page, email, "senha-errada-000");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
  await expect(page).toHaveURL("/entrar");
});

test("não cria duas contas com o mesmo e-mail", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();
  await page.goto("/cadastro");
  await page.getByLabel("Nome", { exact: true }).fill("Outra pessoa");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("Já existe uma conta com esse e-mail");
});

test("uma conta não vê o currículo de outra", async ({ browser, baseURL }) => {
  const ana = await browser.newContext({ baseURL });
  const anaPage = await ana.newPage();
  await signUpByApi(anaPage.request, baseURL!);
  await openEditor(anaPage);
  await anaPage.getByLabel("Nome completo").fill("Só da Ana");
  await saved(anaPage);

  const bia = await browser.newContext({ baseURL });
  const biaPage = await bia.newPage();
  await signUpByApi(biaPage.request, baseURL!);
  await openEditor(biaPage);
  await expect(biaPage.getByLabel("Nome completo")).toHaveValue("");

  await ana.close();
  await bia.close();
});

test("excluir a conta apaga tudo e não deixa entrar de novo", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  await page.getByRole("button", { name: "Excluir conta" }).click();
  await page.getByRole("alertdialog").getByLabel("Sua senha").fill(PASSWORD);
  await page.getByRole("alertdialog").getByRole("button", { name: "Excluir conta" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/entrar");
  await signIn(page, email);
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
});

test("excluir a conta com a senha errada não apaga nada", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  await page.getByRole("button", { name: "Excluir conta" }).click();
  await page.getByRole("alertdialog").getByLabel("Sua senha").fill("senha-errada-123");
  await page.getByRole("alertdialog").getByRole("button", { name: "Excluir conta" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Senha incorreta. A conta não foi excluída.");

  await page.reload();
  await expect(page.getByRole("button", { name: "Excluir conta" })).toBeVisible();
});

test("duas abas: a aba antiga não apaga o que a outra salvou", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await page.context().newPage();
  await openEditor(other);

  await other.getByLabel("Nome completo").fill("Salvo na outra aba");
  await saved(other);

  await page.getByLabel("Nome completo").fill("Aba antiga");
  await expect(page.getByRole("status").filter({ hasText: "Não salvo" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "salvo em outra aba" })).toBeVisible();
  // Enquanto a pessoa não escolhe, a edição fica travada (o que digitasse não seria salvo).
  await expect(page.getByLabel("Nome completo")).toBeDisabled();
  await page.getByRole("button", { name: "Usar o que foi salvo" }).click();
  await expect(page.getByLabel("Nome completo")).toHaveValue("Salvo na outra aba");
  await expect(page.getByLabel("Nome completo")).toBeEnabled();
  await page.getByLabel("Nome completo").fill("Salvo na outra aba e editado aqui");
  await saved(page);
  await page.reload();
  await expect(page.getByLabel("Nome completo")).toHaveValue("Salvo na outra aba e editado aqui");
});

test("duas abas: ao voltar à aba antiga, ela avisa antes de a pessoa editar", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await page.context().newPage();
  await openEditor(other);

  await other.getByLabel("Nome completo").fill("Salvo na outra aba");
  await saved(other);

  // a pessoa volta para a aba antiga
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("status").filter({ hasText: "alterado em outra aba" })).toBeVisible();
  await page.getByRole("button", { name: "Carregar a versão salva" }).click();
  await expect(page.getByLabel("Nome completo")).toHaveValue("Salvo na outra aba");
  await page.getByLabel("Nome completo").fill("Salvo na outra aba e editado aqui");
  await saved(page);
  await page.reload();
  await expect(page.getByLabel("Nome completo")).toHaveValue("Salvo na outra aba e editado aqui");
});

test("duas abas: manter o desta aba grava por cima, de propósito", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await page.context().newPage();
  await openEditor(other);

  await other.getByLabel("Nome completo").fill("Salvo na outra aba");
  await saved(other);

  await page.getByLabel("Nome completo").fill("Aba antiga");
  await expect(page.getByRole("alert").filter({ hasText: "salvo em outra aba" })).toBeVisible();
  await page.getByRole("button", { name: "Manter o desta aba" }).click();
  await saved(page);
  await other.reload();
  await expect(other.getByLabel("Nome completo")).toHaveValue("Aba antiga");
});
