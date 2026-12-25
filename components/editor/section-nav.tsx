"use client";

import { useId } from "react";
import { Icon } from "@/components/ui/icons";
import { KICKER } from "@/components/ui/styles";
import { SECTIONS, type SectionId, type SectionStatus } from "@/lib/sections";

/**
 * As seções do editor. No celular, uma faixa de botões que rola de lado; a
 * partir de `lg`, uma lista com o número da seção à direita.
 */
export const SectionNav = ({
  active,
  status,
  completedCount,
  onSelect,
}: {
  active: SectionId;
  status: Record<SectionId, SectionStatus>;
  /** Quantas seções já estão completas (barra de progresso). */
  completedCount: number;
  onSelect: (id: SectionId) => void;
}) => {
  const titleId = useId();
  const total = SECTIONS.length;
  const pct = Math.round((completedCount / total) * 100);
  return (
    <nav aria-labelledby={titleId} className="lg:rounded-card lg:border-line lg:bg-surface lg:border lg:px-2.5 lg:pt-4 lg:pb-2.5">
      <div className="mb-2.5 flex items-baseline justify-between px-0.5 lg:px-2">
        <h2 id={titleId} className={KICKER}>
          Seções
        </h2>
        <span className="text-muted font-mono text-xs">
          {completedCount} de {total}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Seções concluídas"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={completedCount}
        className="bg-sunken mb-3 hidden h-1 overflow-hidden rounded-full lg:mx-2 lg:block"
      >
        <div
          className="bg-ink h-full rounded-full transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>

      {/*
        `relative`: o texto `sr-only` de cada item (posição absoluta) fica preso à faixa que
        rola. Sem isso, ele se posiciona pela página e a faz rolar de lado em 320 px (WCAG 1.4.10).
      */}
      <ul className="relative -mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:px-0 lg:pb-0">
        {SECTIONS.map(({ id, title }, i) => {
          const s = status[id];
          const isActive = id === active;
          return (
            <li key={id} className="shrink-0 lg:shrink">
              <button
                type="button"
                onClick={() => onSelect(id)}
                // na faixa do celular, o navegador não rola até um botão que já aparece só em parte
                onFocus={(e) => e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest" })}
                aria-current={isActive ? "step" : undefined}
                className={`flex min-h-11 w-full items-center gap-2.5 rounded-full border px-3.5 text-left text-sm whitespace-nowrap transition-colors duration-150 lg:rounded-[9px] lg:border-0 lg:px-2.5 lg:text-[14.5px] lg:whitespace-normal ${
                  isActive
                    ? "bg-ink text-paper border-ink lg:bg-accent-soft lg:text-ink font-medium"
                    : "border-line bg-surface text-ink-2 hover:bg-sunken lg:bg-transparent"
                }`}
              >
                {s.completed ? (
                  <span
                    aria-hidden="true"
                    className="bg-ok text-surface grid size-[18px] shrink-0 place-items-center rounded-full"
                  >
                    <Icon name="check" size={11} strokeWidth={3.2} />
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="border-line-strong size-[18px] shrink-0 rounded-full border-[1.5px]"
                  />
                )}
                <span className="flex-1">{title}</span>
                <span aria-hidden="true" className="text-muted hidden font-mono text-xs lg:inline">
                  {i + 1}
                </span>
                <span className="sr-only">
                  {s.completed ? " (concluída)" : " (incompleta)"}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
