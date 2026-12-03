import { copyFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { Client } from "pg";
import { SAMPLE_CV } from "@/lib/landing";
import { createEmptyProfile, type Profile } from "@/lib/schema";
import { test, type Browser, type Page } from "@playwright/test";
import { expect, openEditor, saved, signUpByApi } from "./fixtures";

// Gera as imagens do projeto a partir do app de verdade: os prints da landing
// (public/landing/), os do README (docs/screenshots/), as imagens de
// compartilhamento e os ícones (app/). Fica fora da suíte normal: rode com
// `SCREENSHOTS=1 pnpm test:e2e e2e/screenshots.spec.ts --workers=1` e converta
// os PNG de public/landing/ para WebP e test-results/favicon-256.png para app/favicon.ico.
test.skip(!process.env.SCREENSHOTS, "só com SCREENSHOTS=1");

/** Perfil de exemplo (pessoa fictícia) para os prints. */
const sampleProfile = (): Profile => {
  const profile = createEmptyProfile();
  profile.fullName = "Marina Duarte";
  profile.desiredJobTitle = "Analista de Dados";
  profile.cityState = "Curitiba, PR";
  profile.phone = "(41) 99999-0000";
  profile.email = "marina@exemplo.com";
    profile.summary =
    "Analista de dados com 5 anos de experiência em varejo, transformando vendas e estoque em painéis que guiam decisões de compra.";
  profile.experiences = [
    {
      id: "e1",
      jobTitle: "Analista de Dados Pleno",
      company: "Rede Exemplo de Supermercados",
      cityState: "Curitiba/PR",
      start: "03/2022",
      end: "",
      current: true,
      visible: true,
      bullets: [
        "Criei painéis de vendas por loja usados pelos 40 gerentes da rede toda semana.",
        "Reduzi em 18% a ruptura de estoque com um modelo de previsão de demanda.",
        "Automatizei o relatório mensal da diretoria, que levava dois dias para ficar pronto.",
      ],
    },
    {
      id: "e2",
      jobTitle: "Assistente de BI",
      company: "Exemplo Distribuidora",
      cityState: "São José dos Pinhais/PR",
      start: "01/2020",
      end: "02/2022",
      current: false,
      visible: true,
      bullets: [
        "Montei a base de clientes única a partir de três sistemas diferentes.",
        "Treinei a equipe comercial para usar os painéis de metas.",
        "",
      ],
    },
  ];
  profile.educations = [
    {
      id: "f1",
      course: "Bacharelado em Estatística",
      institution: "Universidade Federal Exemplo",
      start: "02/2015",
      end: "12/2019",
      current: false,
      visible: true,
    },
  ];
  profile.certifications = [
    { id: "c1", name: "Análise de Dados com SQL", institution: "Escola Exemplo", year: "2023", visible: true },
  ];
  profile.skills = [
    { title: "Técnicas", items: ["SQL", "Python", "Power BI", "Estatística"], visible: true },
    { title: "Ferramentas", items: ["Excel", "Git", "BigQuery"], visible: true },
  ];
  profile.languages = [
    { language: "Português", level: "nativo", visible: true },
    { language: "Inglês", level: "avançado", visible: true },
  ];
  return profile;
};

/**
 * Grava o perfil de exemplo direto no banco do E2E (o mesmo do servidor de teste,
 * que a trava de lib/dev-database.ts já conferiu no playwright.config.ts), antes de
 * abrir o editor: assim nenhum salvamento da tela concorre com ele.
 */
const seedProfile = async (email: string) => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const profile = sampleProfile();
    await client.query(
      `insert into profiles (user_id, id, data)
       select id, $2, $3 from "user" where email = $1
       on conflict (user_id, id) do update set data = excluded.data`,
      [email, profile.id, JSON.stringify(profile)],
    );
  } finally {
    await client.end();
  }
};

type Scheme = "light" | "dark";

/** Uma conta nova da pessoa de exemplo, com o perfil já gravado, num navegador com o tema e o tamanho pedidos. */
const exampleEditor = async (
  browser: Browser,
  baseURL: string,
  scheme: Scheme,
  viewport: { width: number; height: number },
  deviceScaleFactor = 1,
): Promise<Page> => {
  const context = await browser.newContext({ baseURL, viewport, deviceScaleFactor, colorScheme: scheme });
  const page = await context.newPage();
  const email = `marina-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}@exemplo.test`;
  await signUpByApi(page.request, baseURL, email, "Marina Duarte");
  await seedProfile(email);
  await openEditor(page);
  await expect(page.getByRole("textbox", { name: "Nome completo" })).toHaveValue("Marina Duarte");
  await saved(page);
  // Dá tempo de a prévia do PDF renderizar.
  await page.waitForTimeout(3_000);
  return page;
};

const DESKTOP = { width: 1440, height: 900 };
const PHONE = { width: 390, height: 844 };

for (const scheme of ["light", "dark"] as const) {
  test(`print do editor (${scheme})`, async ({ browser, baseURL }) => {
    const page = await exampleEditor(browser, baseURL!, scheme, DESKTOP);
    await page.screenshot({ path: `public/landing/${scheme === "light" ? "editor-claro" : "editor-escuro"}.png` });
    await page.screenshot({ path: `docs/screenshots/${scheme === "light" ? "editor-claro" : "editor"}.png` });
    await page.context().close();
  });
}

test("print da seção Experiência (README)", async ({ browser, baseURL }) => {
  const page = await exampleEditor(browser, baseURL!, "dark", DESKTOP);
  await page.getByRole("navigation", { name: "Seções" }).getByRole("button", { name: /Experiência/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Experiência" })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(500);
  await page.screenshot({ path: "docs/screenshots/experiencia.png" });
  await page.context().close();
});

test("prints no celular (README)", async ({ browser, baseURL }) => {
  const page = await exampleEditor(browser, baseURL!, "dark", PHONE, 2);
  await page.screenshot({ path: "docs/screenshots/editor-celular.png" });
  await page.getByRole("button", { name: "Prévia" }).click();
  await page.waitForTimeout(1_500);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: "docs/screenshots/previa-celular.png" });
  await page.context().close();
});

/**
 * Monta uma arte com os tokens e as fontes do próprio app: abre a landing (que
 * carrega a Geist) e troca o corpo da página pelo HTML da arte.
 */
const renderArt = async (page: Page, html: string) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  await page.evaluate((markup) => {
    document.body.innerHTML = markup;
    document.body.style.margin = "0";
    document.body.style.background = "transparent";
  }, html);
  await page.evaluate(() => document.fonts.ready);
};

const mark = (size: number, radius: number) => `
  <span style="width:${size}px;height:${size}px;border-radius:${radius}px;background:var(--color-ink);color:var(--color-paper);display:grid;place-items:center">
    <svg width="${Math.round(size * 0.56)}" height="${Math.round(size * 0.56)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 7.5 10.8 17.5 19.5 4.5"/></svg>
  </span>`;

test("imagens de compartilhamento", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 630 });
  const sheet = SAMPLE_CV.sections
    .map(
      (s) => `<div style="display:flex;flex-direction:column;gap:4px">
        <span style="font-size:9px;font-weight:700;letter-spacing:.14em;border-bottom:1px solid #3f3f46;padding-bottom:2px">${s.title}</span>
        <span style="font-size:10.5px;line-height:1.45;color:#27272a">${s.text}</span></div>`,
    )
    .join("");
  await renderArt(
    page,
    `<div style="width:1200px;height:630px;box-sizing:border-box;position:relative;overflow:hidden;background:var(--color-paper);color:var(--color-ink);font-family:var(--font-sans);display:grid;grid-template-columns:1fr 430px;align-items:center;padding:0 80px;gap:56px">
      <div style="position:absolute;inset:0;background-image:linear-gradient(var(--color-line) 1px,transparent 1px),linear-gradient(90deg,var(--color-line) 1px,transparent 1px);background-size:28px 28px;opacity:.55;-webkit-mask-image:linear-gradient(90deg,transparent 30%,#000 75%)"></div>
      <div style="position:relative;display:flex;flex-direction:column;gap:28px">
        <div style="display:flex;align-items:center;gap:14px">${mark(56, 15)}<span style="font-size:40px;font-weight:600;letter-spacing:-.04em">vexora</span></div>
        <p style="margin:0;font-size:58px;line-height:1.02;font-weight:600;letter-spacing:-.04em">Seu currículo passa pelo robô e <span style="color:var(--color-muted)">chega no recrutador.</span></p>
        <p style="margin:0;font-family:var(--font-mono);font-size:16px;letter-spacing:.08em;text-transform:uppercase;color:var(--color-muted)">Currículo de 1 página para ATS · grátis</p>
      </div>
      <div style="position:relative;align-self:end;margin-bottom:-40px;height:556px;box-sizing:border-box;padding:34px 32px;background:#fff;color:#18181b;border-radius:4px 4px 0 0;box-shadow:0 24px 48px -24px rgba(24,24,27,.35);font-family:Arial,Helvetica,sans-serif;display:flex;flex-direction:column;gap:15px">
        <div style="display:flex;flex-direction:column;gap:3px">
          <span style="font-size:21px;font-weight:700">${SAMPLE_CV.name}</span>
          <span style="font-size:13px;color:#3f3f46">${SAMPLE_CV.role}</span>
          <span style="font-size:10.5px;color:#52525b">${SAMPLE_CV.contact}</span>
        </div>${sheet}
      </div>
    </div>`,
  );
  await page.screenshot({ path: "app/opengraph-image.png" });
  await copyFile("app/opengraph-image.png", "app/twitter-image.png");
});

test("ícones", async ({ page }) => {
  // Ícone da Apple: quadrado inteiro, o sistema arredonda os cantos.
  await page.setViewportSize({ width: 180, height: 180 });
  await renderArt(page, mark(180, 0));
  await page.screenshot({ path: "app/apple-icon.png" });

  // Base do favicon.ico: convertida para 16, 32 e 48 px fora daqui.
  await page.setViewportSize({ width: 256, height: 256 });
  await renderArt(page, mark(256, 68));
  await page.screenshot({ path: "test-results/favicon-256.png", omitBackground: true });
});
