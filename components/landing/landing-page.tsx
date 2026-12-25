import Link from "next/link";
import { BrandMark } from "@/components/landing/brand-link";
import { LandingHeader } from "@/components/landing/landing-header";
import { GRID, SampleSheet } from "@/components/landing/sample-sheet";
import { Screenshot } from "@/components/landing/screenshot";
import { SiteFooter } from "@/components/site-footer";
import { InPageLink } from "@/components/skip-link";
import { Icon } from "@/components/ui/icons";
import { BUTTON, CARD, KICKER } from "@/components/ui/styles";
import { ATS_CHECKS, FAQ, FEATURES, HERO, STEPS } from "@/lib/landing";
import { AUTHOR_URL, SOURCE_URL } from "@/lib/site";

const SECTION = "mx-auto w-full max-w-6xl px-4 sm:px-6";
const H2 = "text-3xl font-semibold tracking-[-0.03em] text-balance sm:text-[44px] sm:leading-[1.1]";

/** Linhas cinzas que fazem as vezes de texto nos currículos desenhados. */
const Lines = ({ widths }: { widths: string[] }) => (
  <div className="space-y-1.5" aria-hidden="true">
    {widths.map((w, i) => (
      <div key={i} className="h-1.5 rounded-full bg-zinc-200" style={{ width: w }} />
    ))}
  </div>
);

/** Currículo de duas colunas, com foto, ícones e barras: o que o ATS costuma embaralhar. */
const TwoColumnCv = () => (
  <div className="shadow-sheet mx-auto grid aspect-[1/1.294] w-full max-w-[14rem] grid-cols-[38%_1fr] overflow-hidden rounded bg-white">
    <div className="flex flex-col gap-2.5 bg-zinc-700 p-3">
      <div className="mx-auto size-9 rounded-full bg-zinc-500" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span className="size-2 rounded-sm bg-zinc-400" />
          <div className="h-1.5 flex-1 rounded-full bg-zinc-500" />
        </div>
      ))}
      <div className="mt-1 space-y-1.5">
        {["80%", "55%", "70%"].map((w) => (
          <div key={w} className="h-1.5 rounded-full bg-zinc-600">
            <div className="h-1.5 rounded-full bg-zinc-300" style={{ width: w }} />
          </div>
        ))}
      </div>
    </div>
    <div className="flex flex-col gap-2.5 p-3">
      <div className="h-2.5 w-3/4 rounded-sm bg-zinc-700" />
      <Lines widths={["100%", "90%", "95%"]} />
      <div className="grid grid-cols-2 gap-1.5">
        <div className="h-8 rounded-sm bg-zinc-100" />
        <div className="h-8 rounded-sm bg-zinc-100" />
      </div>
      <Lines widths={["95%", "80%", "90%", "70%"]} />
    </div>
  </div>
);

/** Currículo de coluna única, como o que o Vexora gera. */
const SingleColumnCv = () => (
  <div className="shadow-sheet mx-auto flex aspect-[1/1.294] w-full max-w-[14rem] flex-col gap-2.5 overflow-hidden rounded bg-white p-4 text-zinc-900">
    <div className="h-2.5 w-1/2 rounded-sm bg-zinc-900" />
    <div className="h-1.5 w-1/3 rounded-full bg-zinc-400" />
    {["RESUMO", "EXPERIÊNCIA", "FORMAÇÃO", "HABILIDADES"].map((title) => (
      <div key={title} className="space-y-1">
        <p className="border-b border-zinc-700 pb-px font-[Arial,Helvetica,sans-serif] text-[0.45rem] font-bold tracking-[0.14em]">
          {title}
        </p>
        <Lines widths={["100%", "92%", "72%"]} />
      </div>
    ))}
  </div>
);

/** Página inicial: apresenta o Vexora e leva ao editor (`/app`). */
export const LandingPage = () => (
  <>
    <LandingHeader />
    <main id="conteudo" className="flex flex-1 flex-col">
      <section className="border-line border-b" aria-label="Seu currículo passa pelo robô e chega no recrutador.">
        <div className={`${SECTION} grid items-center gap-12 py-12 sm:py-20 lg:grid-cols-[1.02fr_1fr] lg:gap-16 lg:py-24`}>
          <div className="flex flex-col gap-6">
            <p className={`${KICKER} border-line bg-surface inline-flex min-h-[30px] items-center gap-2 self-start rounded-full border px-3`}>
              <span aria-hidden="true" className="bg-ok size-1.5 rounded-full" />
              {HERO.kicker}
            </p>
            <h1 className="text-[40px] leading-[1.02] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-[68px]">
              Seu currículo passa pelo robô e <span className="text-muted">chega no recrutador.</span>
            </h1>
            <p className="text-ink-2 max-w-[540px] text-[16.5px] leading-relaxed text-pretty sm:text-lg">
              {HERO.subtitle}
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Link href="/app" className={`${BUTTON.primary} min-h-12 px-5 text-base`}>
                Criar meu currículo
                <Icon name="arrow-right" size={17} />
              </Link>
              <InPageLink href="#antes-depois" className={`${BUTTON.secondary} min-h-12 px-5 text-base`}>
                Por que coluna única?
              </InPageLink>
            </div>
            <p className="text-muted text-sm">{HERO.note}</p>
          </div>

          {/* A folha que o Vexora gera, com a verificação ATS do editor por cima. */}
          <div className="relative sm:py-8 sm:pl-8">
            <div aria-hidden="true" className={`${GRID} absolute inset-0 -z-10 rounded-[20px] opacity-60 max-sm:bottom-24`} />
            <div className="px-3 pt-5 sm:ml-10 sm:p-0">
              <SampleSheet />
            </div>
            <div className={`${CARD} shadow-pop relative -mt-14 p-4 sm:absolute sm:right-0 sm:bottom-0 sm:mt-0 sm:w-[300px]`}>
              <div className="flex items-center justify-between gap-3">
                <p className="text-[15px] font-semibold">Verificação ATS</p>
                <span className="bg-ok-soft text-ok-ink rounded-full px-2.5 py-0.5 text-xs font-medium">
                  {ATS_CHECKS.length} de {ATS_CHECKS.length} ok
                </span>
              </div>
              <ul className="mt-3.5 space-y-2.5 text-[13.5px] leading-snug">
                {ATS_CHECKS.map((check) => (
                  <li key={check} className="text-ink-2 flex items-start gap-2.5">
                    <span aria-hidden="true" className="bg-ok-soft text-ok grid size-[18px] shrink-0 place-items-center rounded-full">
                      <Icon name="check" size={11} strokeWidth={3} />
                    </span>
                    {check}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="antes-depois" className={`${SECTION} scroll-mt-20 py-20 sm:py-28`} aria-label="O robô lê o texto do PDF, não o desenho">
        <p className={KICKER}>01 · Antes e depois</p>
        <h2 className={`${H2} mt-3.5 max-w-2xl`}>
          O robô lê o texto do PDF, não o desenho
        </h2>
        <p className="text-ink-2 mt-4 max-w-2xl text-[17px] leading-relaxed">
          Colunas, ícones e barras de habilidade deixam o currículo bonito, mas o sistema de triagem lê o texto na ordem
          em que ele aparece no arquivo e costuma embaralhar tudo.
        </p>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          <figure className={`${CARD} m-0 overflow-hidden`}>
            <div className="border-line bg-sunken border-b px-6 py-8 sm:py-12">
              <TwoColumnCv />
            </div>
            <figcaption className="flex items-start gap-3 p-5">
              <span className="bg-warn-bg text-warn-ink inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium">
                Embaralha
              </span>
              <span className="text-ink-2 text-[15px] leading-normal">
                <strong className="text-ink font-semibold">Duas colunas, ícones e barras:</strong> o ATS mistura as
                colunas e ignora o que é imagem.
              </span>
            </figcaption>
          </figure>
          <figure className={`${CARD} m-0 overflow-hidden`}>
            <div className="border-line bg-sunken border-b px-6 py-8 sm:py-12">
              <SingleColumnCv />
            </div>
            <figcaption className="flex items-start gap-3 p-5">
              <span className="bg-ok-soft text-ok-ink inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-medium">
                Passa
              </span>
              <span className="text-ink-2 text-[15px] leading-normal">
                <strong className="text-ink font-semibold">Coluna única, títulos padrão:</strong> o texto sai na ordem
                certa, do jeito que o Vexora gera.
              </span>
            </figcaption>
          </figure>
        </div>
      </section>

      <section id="como" className="bg-stage border-line scroll-mt-20 border-y py-20 sm:py-28" aria-label="Três passos até o PDF">
        <div className={SECTION}>
          <p className={KICKER}>02 · Como funciona</p>
          <h2 className={`${H2} mt-3.5`}>
            Três passos até o PDF
          </h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-3 md:gap-10">
            {STEPS.map((step, index) => (
              <li key={step.title} className="border-line-strong flex flex-col gap-3 border-t pt-5">
                <span className="text-muted font-mono text-[13px]">0{index + 1}</span>
                <h3 className="text-xl font-semibold tracking-[-0.015em]">{step.title}</h3>
                <p className="text-ink-2 leading-relaxed">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14">
            <Screenshot />
          </div>
        </div>
      </section>

      {/* Os recursos apresentados como uma folha de currículo. */}
      <section className={`${SECTION} flex flex-col items-center gap-10 py-20 sm:py-28`} aria-label="Recursos">
        <div className="flex flex-col items-center gap-3.5 text-center">
          <p className={KICKER}>03 · Recursos</p>
          <p className="text-ink-2 max-w-md text-[17px]">
            Apresentados do jeito que o Vexora entende melhor: numa folha de coluna única.
          </p>
        </div>
        <div className="shadow-sheet w-full max-w-3xl rounded bg-white px-6 py-8 font-[Arial,Helvetica,sans-serif] text-zinc-900 sm:px-16 sm:py-14">
          <h2 className="text-2xl font-bold tracking-[0.02em] sm:text-[30px]">
            VEXORA
          </h2>
          <p className="mt-1 text-sm text-zinc-600">Currículo de 1 página para ATS · grátis</p>
          <div className="mt-8 space-y-6">
            {FEATURES.map((feature) => (
              <div key={feature.title}>
                <h3 className="border-b border-zinc-700 pb-1 text-[11px] font-bold tracking-[0.16em] uppercase">
                  {feature.title}
                </h3>
                <p className="mt-2 text-[14.5px] leading-relaxed text-zinc-800">{feature.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="perguntas" className="bg-stage border-line scroll-mt-20 border-t" aria-label="Perguntas frequentes">
        <div className={`${SECTION} grid gap-8 py-20 sm:py-28 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20`}>
          <div className="flex flex-col gap-4">
            <p className={KICKER}>04 · Perguntas</p>
            <h2 className={H2}>
              Perguntas frequentes
            </h2>
            <p className="text-ink-2 text-[15px] leading-relaxed">
              O perfil fica na sua conta, nenhuma outra conta vê, e excluir a conta apaga os seus dados do app.{" "}
              <Link href="/privacidade" className="text-ink decoration-line-strong font-medium underline underline-offset-[3px]">
                Leia a política de privacidade
              </Link>
              .
            </p>
          </div>
          <dl className="border-line-strong divide-line-strong divide-y border-y">
            {FAQ.map((item) => (
              <div key={item.question} className="flex flex-col gap-2 py-5">
                <dt className="text-[17px] font-semibold tracking-[-0.01em]">{item.question}</dt>
                <dd className="text-ink-2 leading-relaxed">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-line border-t" aria-label="Pronto para montar o seu?">
        <div className={`${SECTION} flex flex-col items-center gap-4 py-20 text-center sm:py-28`}>
          <BrandMark size={44} />
          <h2 className={`${H2} mt-2`}>
            Pronto para montar o seu?
          </h2>
          <p className="text-ink-2 text-[17px]">Leva alguns minutos, e você pode voltar quando quiser.</p>
          <Link href="/app" className={`${BUTTON.primary} mt-2 min-h-12 px-6 text-base`}>
            Criar meu currículo
            <Icon name="arrow-right" size={17} />
          </Link>
        </div>
      </section>
    </main>
    <SiteFooter privacy terms sourceUrl={SOURCE_URL} authorUrl={AUTHOR_URL} />
  </>
);
