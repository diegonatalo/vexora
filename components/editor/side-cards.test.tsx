import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AtsCard } from "@/components/editor/ats-card";
import { PageSpace } from "@/components/editor/page-space";

// Com cacheComponents a tela anterior fica montada e escondida: cada cópia precisa de ids próprios.
describe("cartões do editor", () => {
  it("AtsCard: a seção tem o nome do título e um id por cópia", () => {
    render(
      <>
        <AtsCard checks={null} />
        <AtsCard checks={null} />
      </>,
    );
    const regions = screen.getAllByRole("region", { name: "Verificação ATS" });
    expect(regions).toHaveLength(2);
    expect(regions[0].getAttribute("aria-labelledby")).not.toBe(regions[1].getAttribute("aria-labelledby"));
  });

  it("PageSpace: a seção tem o nome do título e um id por cópia", () => {
    const props = { measurement: null, layoutFit: null, fitted: true, suggestions: [] };
    render(
      <>
        <PageSpace {...props} />
        <PageSpace {...props} />
      </>,
    );
    const regions = screen.getAllByRole("region", { name: "Espaço da página" });
    expect(regions).toHaveLength(2);
    expect(regions[0].getAttribute("aria-labelledby")).not.toBe(regions[1].getAttribute("aria-labelledby"));
  });
});
