import { expect, test } from "@playwright/test";
import { expectNoA11yViolations } from "./axe";
import { PASSWORD, openEditor, saved, signIn, signUpByApi, uniqueEmail } from "./fixtures";
import { SUBJECTS, emailTo } from "./outbox";

test("sem login, o editor manda para entrar e volta para ele depois", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();

  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");
  await signIn(page, email);
  await expect(page).toHaveURL("/app");
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toBeVisible();
});

test("cria a conta pela tela, confirma pelo e-mail, e o currículo fica na conta", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/cadastro");
  await page.getByRole("textbox", { name: "Nome", exact: true }).fill("Ana");
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta" }).click();

  // sem confirmar, não entra: a tela pede para abrir o e-mail
  await expect(page.getByRole("heading", { level: 1, name: "Confira seu e-mail" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText(email);
  await expectNoA11yViolations(page);
  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");

  const { link } = await emailTo(email, SUBJECTS.confirm);
  await page.goto(link);
  await expect(page).toHaveURL("/confirmar-email");
  await expect(page.getByRole("heading", { level: 1, name: "E-mail confirmado" })).toBeVisible();
  await page.getByRole("link", { name: "Abrir o app" }).click();
  await expect(page).toHaveURL("/app");
  await saved(page);

  await page.getByRole("textbox", { name: "Nome completo" }).fill("Ana Pereira");
  await saved(page);

  await expect(page.getByRole("main").getByText(email)).toBeVisible();
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL("/");
  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");

  await signIn(page, email);
  await expect(page).toHaveURL("/app");
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Ana Pereira");
});

test("senha errada mostra o erro e não entra", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();
  await page.goto("/entrar");
  await signIn(page, email, "senha-errada-000");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
  await expect(page).toHaveURL("/entrar");
});

test("não cria duas contas com o mesmo e-mail e avisa a dona da conta por e-mail", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await page.context().clearCookies();
  await page.goto("/cadastro");
  await page.getByRole("textbox", { name: "Nome", exact: true }).fill("Outra pessoa");
  await page.getByRole("textbox", { name: "E-mail" }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill("outra-senha-123");
  await page.getByRole("button", { name: "Criar conta" }).click();
  // a tela responde igual a um cadastro novo, para não revelar quem tem conta
  await expect(page.getByRole("heading", { level: 1, name: "Confira seu e-mail" })).toBeVisible();
  const { link } = await emailTo(email, SUBJECTS.existing);
  expect(new URL(link).pathname).toBe("/recuperar-senha");

  // a senha da conta continua a de antes
  await page.goto("/entrar");
  await signIn(page, email, "outra-senha-123");
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("E-mail ou senha incorretos.");
});

test("uma conta não vê o currículo de outra", async ({ browser, baseURL }) => {
  const ana = await browser.newContext({ baseURL });
  const anaPage = await ana.newPage();
  await signUpByApi(anaPage.request, baseURL!);
  await openEditor(anaPage);
  await anaPage.getByRole("textbox", { name: "Nome completo" }).fill("Só da Ana");
  await saved(anaPage);

  const bia = await browser.newContext({ baseURL });
  const biaPage = await bia.newPage();
  await signUpByApi(biaPage.request, baseURL!);
  await openEditor(biaPage);
  await expect(biaPage.getByRole("textbox", { name: "Nome completo" })).toHaveValue("");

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

test("sair de todos os aparelhos encerra a sessão dos outros navegadores", async ({ page, browser, baseURL }) => {
  // outro aparelho, com a mesma conta aberta
  const other = await browser.newContext({ baseURL });
  const email = await signUpByApi(other.request, baseURL!);
  const otherPage = await other.newPage();
  await otherPage.goto("/app");
  await expect(otherPage.getByRole("textbox", { name: "Nome completo" })).toBeVisible();

  await page.goto("/entrar");
  await signIn(page, email);
  await expect(page).toHaveURL("/app");
  await saved(page);
  await page.getByRole("button", { name: "Sair de todos os aparelhos" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/app");
  await expect(page).toHaveURL("/entrar");
  await otherPage.goto("/app");
  await expect(otherPage).toHaveURL("/entrar");
  await other.close();
});

test("sessão encerrada por outro aparelho: o que foi digitado continua na tela e é salvo ao entrar de novo", async ({
  page,
  browser,
  baseURL,
}) => {
  const email = await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await browser.newContext({ baseURL });
  const otherPage = await other.newPage();
  await otherPage.goto("/entrar");
  await signIn(otherPage, email);
  await saved(otherPage);
  await otherPage.getByRole("button", { name: "Sair de todos os aparelhos" }).click();
  await expect(otherPage).toHaveURL("/");
  await other.close();

  // o cookie deste navegador continua aqui, mas a sessão dele não vale mais
  const name = page.getByRole("textbox", { name: "Nome completo" });
  await name.fill("Digitado depois do fim da sessão");
  const notice = page.getByRole("alert").filter({ hasText: "Sua sessão terminou" });
  await expect(notice).toBeVisible();
  await expect(page).toHaveURL("/app");
  await expect(name).toHaveValue("Digitado depois do fim da sessão");

  const [signInTab] = await Promise.all([
    page.context().waitForEvent("page"),
    notice.getByRole("link", { name: "Entrar de novo" }).click(),
  ]);
  await signIn(signInTab, email);
  await expect(signInTab).toHaveURL("/app");
  await signInTab.close();
  await notice.getByRole("button", { name: "Tentar de novo" }).click();
  await saved(page);
  await page.reload();
  await expect(name).toHaveValue("Digitado depois do fim da sessão");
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

  await other.getByRole("textbox", { name: "Nome completo" }).fill("Salvo na outra aba");
  await saved(other);

  await page.getByRole("textbox", { name: "Nome completo" }).fill("Aba antiga");
  await expect(page.getByRole("status").filter({ hasText: "Não salvo" })).toBeVisible();
  await expect(page.getByRole("alert").filter({ hasText: "salvo em outra aba" })).toBeVisible();
  // Enquanto a pessoa não escolhe, a edição fica travada (o que digitasse não seria salvo).
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toBeDisabled();
  await page.getByRole("button", { name: "Usar o que foi salvo" }).click();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Salvo na outra aba");
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toBeEnabled();
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Salvo na outra aba e editado aqui");
  await saved(page);
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Salvo na outra aba e editado aqui");
});

test("duas abas: ao voltar à aba antiga, ela avisa antes de a pessoa editar", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await page.context().newPage();
  await openEditor(other);

  await other.getByRole("textbox", { name: "Nome completo" }).fill("Salvo na outra aba");
  await saved(other);

  // a pessoa volta para a aba antiga
  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(page.getByRole("status").filter({ hasText: "alterado em outra aba" })).toBeVisible();
  await page.getByRole("button", { name: "Carregar a versão salva" }).click();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Salvo na outra aba");
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Salvo na outra aba e editado aqui");
  await saved(page);
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Salvo na outra aba e editado aqui");
});

test("duas abas: manter o desta aba grava por cima, de propósito", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await page.context().newPage();
  await openEditor(other);

  await other.getByRole("textbox", { name: "Nome completo" }).fill("Salvo na outra aba");
  await saved(other);

  await page.getByRole("textbox", { name: "Nome completo" }).fill("Aba antiga");
  await expect(page.getByRole("alert").filter({ hasText: "salvo em outra aba" })).toBeVisible();
  await page.getByRole("button", { name: "Manter o desta aba" }).click();
  await saved(page);
  await other.reload();
  await expect(other.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Aba antiga");
});

test("duas abas: usar o que foi salvo não grava de novo nem deixa a outra aba atrasada", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await page.context().newPage();
  await openEditor(other);

  await other.getByRole("textbox", { name: "Nome completo" }).fill("Salvo na outra aba");
  await saved(other);
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Aba antiga");
  await page.getByRole("button", { name: "Usar o que foi salvo" }).click();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Salvo na outra aba");
  // passa a pausa do salvamento: se a troca contasse como edição, seria gravada agora
  await page.waitForTimeout(1500);
  await saved(page);

  // a outra aba continua em dia: volta a ela sem aviso e salva sem conflito
  await other.bringToFront();
  await other.evaluate(() => window.dispatchEvent(new Event("focus")));
  await other.getByRole("textbox", { name: "Nome completo" }).fill("Editado de novo na outra aba");
  await saved(other);
  await expect(other.getByRole("alert").filter({ hasText: "salvo em outra aba" })).toHaveCount(0);
  await expect(other.getByRole("status").filter({ hasText: "alterado em outra aba" })).toHaveCount(0);
});

test("duas abas: carregar a versão salva não grava de novo nem deixa a outra aba atrasada", async ({
  page,
  baseURL,
}) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  const other = await page.context().newPage();
  await openEditor(other);

  await other.getByRole("textbox", { name: "Nome completo" }).fill("Salvo na outra aba");
  await saved(other);

  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page.getByRole("button", { name: "Carregar a versão salva" }).click();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Salvo na outra aba");
  await page.waitForTimeout(1500);
  await saved(page);

  await other.bringToFront();
  await other.evaluate(() => window.dispatchEvent(new Event("focus")));
  await other.getByRole("textbox", { name: "Nome completo" }).fill("Editado de novo na outra aba");
  await saved(other);
  await expect(other.getByRole("alert").filter({ hasText: "salvo em outra aba" })).toHaveCount(0);
  await expect(other.getByRole("status").filter({ hasText: "alterado em outra aba" })).toHaveCount(0);
});

test("sair pelo logo logo depois de digitar salva a edição em vez de descartá-la", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Digitado antes de sair");
  // antes da pausa de 600 ms do salvamento
  await page.getByRole("link", { name: "Vexora, página inicial" }).click();
  await expect(page).toHaveURL("/");

  await expect(async () => {
    await page.goto("/app");
    await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Digitado antes de sair", { timeout: 1000 });
  }).toPass();
});

test("salvamento falhando: sair pergunta antes, e a volta da conexão salva sozinha", async ({ page, baseURL }) => {
  await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  await page.context().setOffline(true);
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Digitado sem conexão");
  await expect(page.getByRole("status").filter({ hasText: "Não foi possível salvar" })).toBeVisible();

  const logo = page.getByRole("link", { name: "Vexora, página inicial" });
  page.once("dialog", (dialog) => void dialog.dismiss());
  await logo.click();
  await expect(page).toHaveURL("/app");
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Digitado sem conexão");

  page.once("dialog", (dialog) => void dialog.dismiss());
  // sair da conta também pergunta, antes de encerrar a sessão
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL("/app");

  // a conexão voltou: salva sozinho, sem nova edição
  await page.context().setOffline(false);
  await saved(page);
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Digitado sem conexão");
});

test("sair logo depois de digitar salva a edição antes de encerrar a sessão", async ({ page, baseURL }) => {
  const email = await signUpByApi(page.request, baseURL!);
  await openEditor(page);
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Digitado antes de sair");
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/entrar");
  await signIn(page, email);
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Digitado antes de sair");
});

test("o que a pessoa digita antes de a página carregar não se perde", async ({ page }) => {
  // Internet lenta: o HTML chega antes do JavaScript.
  let release = () => {};
  const loaded = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(/\.js(\?|$)/, async (route) => {
    await loaded;
    await route.continue();
  });

  await page.goto("/cadastro", { waitUntil: "commit" });
  const name = page.getByRole("textbox", { name: "Nome", exact: true });
  const email = page.getByRole("textbox", { name: "E-mail" });
  await name.fill("Ana");
  await email.fill("ana@exemplo.com");
  release();
  // o botão só liga depois que a página carrega
  await expect(page.getByRole("button", { name: "Criar conta" })).toBeEnabled();
  await page.getByLabel("Senha", { exact: true }).fill("senha-forte-1");
  await expect(name).toHaveValue("Ana");
  await expect(email).toHaveValue("ana@exemplo.com");
});
