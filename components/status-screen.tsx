import type { ReactNode, Ref } from "react";
import { BrandLink } from "@/components/landing/brand-link";
import { GRID } from "@/components/landing/sample-sheet";
import { KICKER } from "@/components/ui/styles";

type Props = {
  /** Rótulo curto acima do título, como "Erro 404". */
  code: string;
  title: string;
  text: string;
  /** Os botões e links da tela. */
  children: ReactNode;
  /** Com `ref`, o título pode receber o foco (a tela de erro leva o foco até ele). */
  headingRef?: Ref<HTMLHeadingElement>;
};

/** Folha de currículo em branco, inclinada: a ilustração das telas de 404 e de erro. */
const BlankSheet = () => (
  <div
    aria-hidden="true"
    className="border-line-strong bg-surface shadow-sheet flex aspect-[1/1.294] w-[92px] -rotate-[4deg] flex-col gap-1.5 rounded border border-dashed px-[11px] py-3"
  >
    <div className="bg-line-strong h-1.5 w-3/5 rounded-sm" />
    <div className="bg-line h-[3px] w-2/5 rounded-full" />
    <div className="bg-line-strong mt-1.5 h-px" />
    <div className="bg-line h-[3px] w-full rounded-full" />
    <div className="bg-line h-[3px] w-[86%] rounded-full" />
    <div className="bg-line-strong mt-1 h-px" />
    <div className="bg-line h-[3px] w-[92%] rounded-full" />
    <div className="bg-line h-[3px] w-[70%] rounded-full" />
  </div>
);

/**
 * Casca das telas de 404 e de erro: marca no topo e a mensagem no centro.
 * Leve de propósito: a tela de erro não pode depender do que pode ter quebrado.
 */
export const StatusScreen = ({ code, title, text, children, headingRef }: Props) => (
  <div className="relative flex min-h-screen flex-col overflow-hidden">
    <div
      aria-hidden="true"
      className={`${GRID} absolute inset-0 -z-10 opacity-50 [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_70%)]`}
    />
    <header className="px-5 py-4 sm:px-8">
      <BrandLink />
    </header>
    <main id="conteudo" className="grid flex-1 place-items-center px-6 pt-6 pb-24">
      <div className="flex max-w-[480px] flex-col items-center gap-5 text-center">
        <BlankSheet />
        <p className={`${KICKER} border-line bg-surface mt-2 inline-flex min-h-7 items-center rounded-full border px-3`}>
          {code}
        </p>
        <h1
          ref={headingRef}
          tabIndex={headingRef ? -1 : undefined}
          className="text-[32px] outline-none leading-tight font-semibold tracking-[-0.035em] text-balance sm:text-[44px]">{title}</h1>
        <p className="text-ink-2 text-[16.5px] leading-relaxed text-pretty">{text}</p>
        <div className="mt-2 flex flex-wrap justify-center gap-2.5">{children}</div>
      </div>
    </main>
  </div>
);
