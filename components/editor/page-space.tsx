"use client";

import { useId } from "react";
import { Icon } from "@/components/ui/icons";
import { CARD } from "@/components/ui/styles";
import { FIT_LEVELS } from "@/lib/fit";
import type { LayoutFit } from "@/types/pdf";
import type { Measurement } from "@/types/pdf";

type Props = {
  /** null enquanto o primeiro PDF é gerado. */
  measurement: Measurement | null;
  layoutFit: LayoutFit | null;
  fitted: boolean;
  /** O que enxugar quando não cabe (tópicos mais longos primeiro). */
  suggestions: string[];
};

/**
 * O espaço que resta. A medida vale para o espaçamento atual: antes do último nível de
 * ajuste, encher a página ainda não é o limite, porque o layout pode ser compactado.
 */
const freeSpaceText = (freeLines: number, canCompact: boolean) => {
  const left = freeLines === 1 ? "Resta cerca de 1 linha" : `Restam cerca de ${freeLines} linhas`;
  if (canCompact)
    return freeLines > 0
      ? `${left} neste espaçamento. Depois disso, o layout ainda pode ser compactado.`
      : "Neste espaçamento não cabe mais nada, mas o layout ainda pode ser compactado.";
  return freeLines > 0 ? `${left} antes de estourar a página.` : "A página está cheia.";
};

/** Cartão "Espaço da página": barra de uso e aviso de estouro. */
export const PageSpace = ({ measurement, layoutFit, fitted, suggestions }: Props) => {
  const titleId = useId();
  const pct = measurement?.usedPct ?? 0;
  const overflowed = measurement !== null && !fitted;

  return (
    <section className={`${CARD} p-4 sm:p-5`} aria-labelledby={titleId}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={titleId} className="text-[15px] font-semibold">
          Espaço da página
        </h2>
        {measurement && (
          <span
            className={
              overflowed
                ? "bg-warn-bg text-warn-ink rounded-full px-2.5 py-0.5 text-xs font-medium"
                : "text-ink-2 font-mono text-sm"
            }
          >
            {pct}% usado
          </span>
        )}
      </div>

      <div
        role="progressbar"
        aria-label="Espaço da página usado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(pct, 100)}
        aria-valuetext={measurement ? `${pct}% usado` : "Calculando"}
        className="bg-sunken mt-3 h-1.5 overflow-hidden rounded-full"
      >
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${overflowed ? "bg-warn-icon" : "bg-ink"}`}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>

      {!measurement && (
        <p className="text-muted mt-3 text-sm" role="status">
          Calculando…
        </p>
      )}

      {measurement && !overflowed && (
        <p className="text-muted mt-3 text-sm">
          {freeSpaceText(measurement.freeLines, (layoutFit?.level ?? 0) < FIT_LEVELS.length - 1)}
        </p>
      )}

      {measurement && layoutFit && layoutFit.level > 0 && !overflowed && (
        <p className="text-muted mt-1 text-sm">
          Ajuste automático para caber em 1 página: {layoutFit.description}.
        </p>
      )}

      {overflowed && (
        <div
          role="alert"
          className="bg-warn-bg text-warn-ink border-warn-line mt-3 flex items-start gap-2.5 rounded-field border p-3 text-sm"
        >
          <Icon
            name="alert"
            size={18}
            className="text-warn-icon mt-0.5 shrink-0"
          />
          <div>
            <p>
              <strong className="font-semibold">O CV passa de 1 página</strong>{" "}
              mesmo no layout mais compacto. Nada foi cortado: enxugue o
              conteúdo para poder baixar.
            </p>
            {suggestions.length > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {suggestions.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
