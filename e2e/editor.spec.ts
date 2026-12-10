import { readFile } from "node:fs/promises";
import { expect, openEditor, saved, test } from "./fixtures";

test("salva o perfil na conta e mantém depois de recarregar", async ({ page }) => {
  await openEditor(page);
  await page.getByRole("textbox", { name: "Nome completo" }).fill("Maria Souza");
  await page.getByRole("textbox", { name: "Cargo desejado" }).fill("Desenvolvedora Front-end");
  await saved(page);

  await page.reload();
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Maria Souza");
  await expect(page.getByRole("textbox", { name: "Cargo desejado" })).toHaveValue("Desenvolvedora Front-end");
});

test("sem nome, não deixa baixar o PDF", async ({ page }) => {
  await openEditor(page);
  const button = page.getByRole("button", { name: "Baixar PDF" });
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await expect(button).toHaveAccessibleDescription("Preencha seu nome para baixar o PDF.");
});

test("gera e baixa o PDF do currículo", async ({ page }, testInfo) => {
  await openEditor(page);
  await page.getByRole("textbox", { name: "Nome completo" }).fill("João da Silva");
  await page.getByRole("textbox", { name: "Cargo desejado" }).fill("Analista de Dados");
  await saved(page);

  const button = page.getByRole("button", { name: "Baixar PDF" });
  await expect(button).toHaveAttribute("aria-disabled", "false", { timeout: 15_000 });
  const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
  expect(download.suggestedFilename()).toBe("cv-joao-da-silva.pdf");

  const file = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(file);
  const bytes = await readFile(file);
  expect(bytes.subarray(0, 4).toString()).toBe("%PDF");
});
