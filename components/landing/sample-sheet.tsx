import { SAMPLE_CV } from "@/lib/landing";

/** Fundo quadriculado bem leve, atrás das folhas de currículo. */
export const GRID =
  "bg-[linear-gradient(var(--color-line)_1px,transparent_1px),linear-gradient(90deg,var(--color-line)_1px,transparent_1px)] bg-[size:24px_24px]";

/** A folha de exemplo do topo: o PDF que o Vexora gera, em branco nos dois temas. */
export const SampleSheet = ({ className = "" }: { className?: string }) => (
  <figure
    aria-label="Exemplo de currículo gerado pelo Vexora"
    className={`shadow-sheet m-0 flex aspect-[1/1.294] w-full flex-col gap-3 overflow-hidden rounded bg-white px-6 py-7 font-[Arial,Helvetica,sans-serif] text-zinc-900 sm:max-w-[400px] sm:gap-4 sm:px-8 sm:py-9 ${className}`}
  >
    <div className="space-y-0.5">
      <p className="text-[15px] font-bold tracking-[0.01em] sm:text-xl">{SAMPLE_CV.name}</p>
      <p className="text-[10px] text-zinc-700 sm:text-[12.5px]">{SAMPLE_CV.role}</p>
      <p className="text-[8.5px] text-zinc-600 sm:text-[10.5px]">{SAMPLE_CV.contact}</p>
    </div>
    {SAMPLE_CV.sections.map((section) => (
      <div key={section.title} className="space-y-1">
        <p className="border-b border-zinc-700 pb-0.5 text-[7.5px] font-bold tracking-[0.14em] sm:text-[9px]">
          {section.title}
        </p>
        <p className="text-[8.5px] leading-[1.45] text-zinc-800 sm:text-[10.5px]">{section.text}</p>
      </div>
    ))}
  </figure>
);

