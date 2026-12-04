import { expect, test as anonymous, type Locator, type Page } from "@playwright/test";
import { expectNoA11yViolations } from "./axe";
import { openEditor, test } from "./fixtures";

type Scheme = "light" | "dark";

const h1 = (page: Page, name: string | RegExp) => page.getByRole("heading", { level: 1, name });

/** Espera a tela e confere o tema antes de rodar o axe. */
const check = async (page: Page, ready: Locator, colorScheme: Scheme) => {
  await expect(ready).toBeVisible();
  const html = expect(page.locator("html"));
  await (colorScheme === "dark" ? html.toHaveClass(/dark/) : html.not.toHaveClass(/dark/));
  await expectNoA11yViolations(page);
};

const PUBLIC = [
  { path: "/", heading: /passa pelo robô/ },
  { path: "/entrar", heading: "Entrar" },
  { path: "/cadastro", heading: "Criar conta" },
  { path: "/privacidade", heading: "Privacidade" },
];

// Sem escolha salva, o tema segue o sistema: o colorScheme do navegador escolhe o tema.
for (const colorScheme of ["light", "dark"] as const) {
  const theme = colorScheme === "dark" ? "escuro" : "claro";

  anonymous.describe(`tema ${theme}, sem login`, () => {
    anonymous.use({ colorScheme });
    for (const { path, heading } of PUBLIC) {
      anonymous(`${path} sem violações de acessibilidade`, async ({ page }) => {
        await page.goto(path);
        await check(page, h1(page, heading), colorScheme);
      });
    }
  });

  test.describe(`tema ${theme}, logado`, () => {
    test.use({ colorScheme });
    test("editor sem violações de acessibilidade", async ({ page }) => {
      await openEditor(page);
      await check(page, page.getByRole("textbox", { name: "Nome completo" }), colorScheme);
    });
  });
}
