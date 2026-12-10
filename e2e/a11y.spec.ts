import { expect, test as anonymous, type Locator, type Page } from "@playwright/test";
import { expectNoA11yViolations, expectNoHorizontalScroll } from "./axe";
import { openEditor, saved, test } from "./fixtures";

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

// Reflow (WCAG 1.4.10): em 320 px, que equivale a um zoom de 400%, nada rola para o lado.
anonymous.describe("320 px, sem login", () => {
  anonymous.use({ viewport: { width: 320, height: 640 } });
  for (const { path, heading } of PUBLIC) {
    anonymous(`${path} não rola para o lado`, async ({ page }) => {
      await page.goto(path);
      await expect(h1(page, heading)).toBeVisible();
      await expectNoHorizontalScroll(page);
    });
  }
});

test.describe("320 px, logado", () => {
  test.use({ viewport: { width: 320, height: 640 } });
  test("o editor não rola para o lado", async ({ page }) => {
    await openEditor(page);
    await expectNoHorizontalScroll(page);
    await page.getByRole("button", { name: "Prévia" }).click();
    await expectNoHorizontalScroll(page);
  });
});

/** Vai para a seção Experiência pelo menu de seções. */
const openExperience = async (page: Page) => {
  await page.getByRole("navigation", { name: "Seções" }).getByRole("button", { name: /Experiência/ }).click();
  await expect(h1(page, "Experiência")).toBeFocused();
};

test("experiência: recolher, reabrir e remover não jogam o foco no body; remover pode ser desfeito", async ({ page }) => {
  await openEditor(page);
  await openExperience(page);
  const add = page.getByRole("button", { name: "Adicionar experiência" });
  await add.click();
  await page.getByRole("textbox", { name: "Cargo" }).fill("Analista");
  await page.getByRole("button", { name: "Recolher experiência 1" }).click();
  const collapsed = page.getByRole("button", { name: /Experiência 1/ });
  await expect(collapsed).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Recolher experiência 1" })).toBeFocused();

  await page.getByRole("button", { name: "Remover experiência 1" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Experiência 1 removida." })).toBeVisible();
  await expect(add).toBeFocused();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(page.getByRole("textbox", { name: "Cargo" })).toHaveValue("Analista");
  await saved(page);
});

test("excluir conta com a senha errada mantém o diálogo e o foco na senha", async ({ page }) => {
  await openEditor(page);
  await page.getByRole("button", { name: "Excluir conta" }).click();
  const dialog = page.getByRole("alertdialog", { name: "Excluir sua conta?" });
  await expect(dialog).toHaveAccessibleDescription(/apagados para sempre/);
  const password = dialog.getByLabel("Sua senha");
  await password.fill("senha-errada-123");
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("alert")).toContainText("Senha incorreta");
  await expect(password).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Excluir conta" })).toBeFocused();
});

// Foco não encoberto (WCAG 2.4.11): no celular, o cabeçalho e a barra Editar/Prévia são fixos.
test.describe("celular, foco visível", () => {
  test.use({ viewport: { width: 375, height: 812 }, reducedMotion: "reduce" });
  test("o controle focado não fica sob as barras fixas", async ({ page }) => {
    await openEditor(page);
    await page.getByRole("textbox", { name: "Nome completo" }).focus();
    const covered: string[] = [];
    for (const key of [...Array(30).fill("Tab"), ...Array(30).fill("Shift+Tab")]) {
      await page.keyboard.press(key);
      const problem = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement | null;
        // as próprias barras e o que fica dentro delas não contam
        if (!el || el === document.body || el.closest("header, [role=group][aria-label^='Alternar']")) return null;
        const box = el.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return null;
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
        return hit && (el === hit || el.contains(hit) || hit.contains(el)) ? null : (el.getAttribute("aria-label") ?? el.textContent ?? el.tagName).trim();
      });
      if (problem) covered.push(problem);
    }
    expect(covered).toEqual([]);
  });
});
