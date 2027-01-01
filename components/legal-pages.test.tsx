import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PrivacyPage } from "@/components/legal-pages";

describe("PrivacyPage", () => {
  it("cita o cookie de sessão com o nome que ele tem no site publicado", () => {
    render(<PrivacyPage />);
    expect(screen.getByRole("region", { name: "Cookies e dados no navegador" })).toHaveTextContent(
      "O único cookie é o de sessão, __Secure-better-auth.session_token, necessário",
    );
  });
});
