import { existsSync } from "node:fs";
import { Client } from "pg";
import { createEmptyProfile, type Profile } from "@/lib/schema";
import { test } from "@playwright/test";
import { expect, openEditor, saved, signUpByApi } from "./fixtures";

// Gera os prints da landing em public/landing/. Fica fora da suíte normal:
// rode com `SCREENSHOTS=1 pnpm test:e2e e2e/screenshots.spec.ts`.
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
 * que a trava de lib/dev-database.ts já conferiu no playwright.config.ts).
 */
const seedProfile = async (email: string) => {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  try {
    const { rows } = await client.query<{ id: string }>(
      'select p.id from profiles p join "user" u on u.id = p.user_id where u.email = $1',
      [email],
    );
    const profile = { ...sampleProfile(), id: rows[0].id };
    await client.query(
      'update profiles set data = $1, version = version + 1 where id = $2',
      [JSON.stringify(profile), profile.id],
    );
  } finally {
    await client.end();
  }
};

for (const scheme of ["light", "dark"] as const) {
  test(`print do editor (${scheme})`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ colorScheme: scheme });
    const email = await signUpByApi(page.request, baseURL!);
    // abrir o editor cria o perfil vazio da conta; depois ele recebe o exemplo
    await openEditor(page);
    await seedProfile(email);
    await page.reload();
    await expect(page.getByLabel("Nome completo")).toHaveValue("Marina Duarte");
    await saved(page);
    // Dá tempo de a prévia do PDF renderizar.
    await page.waitForTimeout(3_000);
    await page.evaluate(() => window.scrollTo(0, 0));
    const name = scheme === "light" ? "editor-claro" : "editor-escuro";
    await page.screenshot({ path: `public/landing/${name}.png` });
  });
}
