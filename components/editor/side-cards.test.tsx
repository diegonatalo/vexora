import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AtsCard } from "@/components/editor/ats-card";
import { PageSpace } from "@/components/editor/page-space";
import { FIT_LEVELS } from "@/lib/fit";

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

describe("PageSpace: o que resta na página", () => {
  const show = (level: number, freeLines: number) =>
    render(
      <PageSpace
        measurement={{ pages: 1, text: "", images: 0, pastMargin: [], usedPct: 100, freeLines }}
        layoutFit={FIT_LEVELS[level]}
        fitted
        suggestions={[]}
      />,
    );
  const last = FIT_LEVELS.length - 1;

  it("antes do último nível, não diz que a página está cheia", () => {
    show(0, 0);
    expect(screen.queryByText(/está cheia/)).toBeNull();
    expect(screen.getByText(/ainda pode ser compactado/)).toBeInTheDocument();
  });

  it("antes do último nível, a estimativa vale só para o espaçamento atual", () => {
    show(last - 1, 5);
    expect(screen.getByText(/^Restam cerca de 5 linhas neste espaçamento\./)).toBeInTheDocument();
    expect(screen.queryByText(/estourar/)).toBeNull();
  });

  it("no último nível, diz o limite de verdade", () => {
    show(last, 1);
    expect(screen.getByText("Resta cerca de 1 linha antes de estourar a página.")).toBeInTheDocument();
    show(last, 0);
    expect(screen.getByText("A página está cheia.")).toBeInTheDocument();
  });
});
