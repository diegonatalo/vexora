import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LandingPage } from "@/components/landing/landing-page";
import { PrivacyPage } from "@/components/legal-pages";
import { buildDataExport } from "@/lib/data-export";

const textOf = (page: React.ReactElement) => render(page).container.textContent!.replace(/\s+/g, " ");

describe("o que o site promete sobre os dados", () => {
  it("a landing não promete mais do que a política diz", () => {
    const text = textOf(<LandingPage />);
    expect(text).not.toMatch(/só você (vê|lê|consegue)/i);
    expect(text).not.toMatch(/apaga tudo/i);
    expect(text).toContain("nenhuma outra conta vê");
  });

  it("a política diz o que vai e o que não vai no arquivo de dados", () => {
    const text = textOf(<PrivacyPage />);
    expect(text).not.toMatch(/tudo o que fica guardado|baixa todos os dados/);
    expect(text).toContain("o nome, o e-mail e a data de criação da conta e o currículo inteiro");
    expect(text).toContain("A senha, as sessões, as contagens e os links dos e-mails não vão no arquivo");
    const file = buildDataExport({ name: "Ana", email: "ana@exemplo.com", createdAt: new Date(0) }, null, new Date(0));
    expect(Object.keys(file)).toEqual(["app", "version", "exportedAt", "account", "profile"]);
    expect(Object.keys(file.account)).toEqual(["name", "email", "createdAt"]);
  });
});
