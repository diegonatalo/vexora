import Link from "next/link";
import type { ReactNode, Ref } from "react";
import { BrandLink } from "@/components/landing/brand-link";
import { GRID, SampleSheet } from "@/components/landing/sample-sheet";
import { Icon } from "@/components/ui/icons";
import { BUTTON, CARD } from "@/components/ui/styles";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ATS_CHECKS } from "@/lib/landing";
import { footerLinks } from "@/lib/legal";
import { paths } from "@/lib/paths";
import { AUTHOR_URL, SOURCE_URL } from "@/lib/site";

/** Botão principal das telas da conta (o mesmo do formulário de entrar). */
export const primaryButtonClass = `${BUTTON.primary} mt-1 min-h-12`;

/** Link de texto das telas da conta. */
export const textLinkClass = "text-ink decoration-line-strong font-medium underline underline-offset-4";

/**
 * Moldura das telas da conta: entrar, criar conta, recuperar a senha, escolher uma
 * senha nova e confirmar o e-mail. Coluna do formulário à esquerda e, em telas
 * largas, a folha de exemplo à direita.
 */
export const AuthLayout = ({ children }: { children: ReactNode }) => (
  <div className="grid min-h-full flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
    <div className="flex min-h-full min-w-0 flex-col px-4 py-3 sm:px-8 sm:py-5">
      <header className="flex items-center gap-3">
        <BrandLink />
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <main id="conteudo" className="flex flex-1 flex-col justify-center py-10 sm:py-14">
        <div className="mx-auto w-full max-w-[400px]">{children}</div>
      </main>

      <nav aria-label="Rodapé" className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13.5px] lg:justify-start">
        {footerLinks({ privacy: true, terms: true, sourceUrl: SOURCE_URL, authorUrl: AUTHOR_URL }).map((link) =>
          link.external ? (
            <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink py-2">
              {link.label}
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          ) : (
            <Link key={link.href} href={link.href} className="text-muted hover:text-ink py-2">
              {link.label}
            </Link>
          ),
        )}
      </nav>
    </div>

    {/* O que a pessoa vai montar: a folha de exemplo com a verificação ATS. */}
    <aside
      aria-label="O que você monta no Vexora"
      className="border-line bg-stage relative m-4 ml-0 hidden flex-col items-center justify-center gap-10 overflow-hidden rounded-[20px] border p-14 lg:flex"
    >
      <div aria-hidden="true" className={`${GRID} absolute inset-0 opacity-60`} />
      <div className="relative flex items-end">
        <SampleSheet className="w-[330px]" />
        <div className={`${CARD} shadow-pop mb-9 -ml-16 w-60 p-4`}>
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Verificação ATS</p>
            <span className="bg-ok-soft text-ok-ink rounded-full px-2 py-0.5 text-[11.5px] font-medium">
              {ATS_CHECKS.length} de {ATS_CHECKS.length} ok
            </span>
          </div>
          <ul className="mt-3 space-y-2 text-[12.5px]">
            {ATS_CHECKS.slice(1, 3).concat("Cabe em 1 página").map((check) => (
              <li key={check} className="text-ink-2 flex items-center gap-2">
                <span aria-hidden="true" className="bg-ok-soft text-ok grid size-4 shrink-0 place-items-center rounded-full">
                  <Icon name="check" size={10} strokeWidth={3} />
                </span>
                {check}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="relative max-w-[420px] text-center text-[22px] leading-snug font-medium tracking-[-0.02em] text-balance">
        Passa pelo robô. <span className="text-muted">Chega no recrutador.</span>
      </p>
    </aside>
  </div>
);

export const AuthHeading = ({ title, lead, ref }: { title: string; lead?: ReactNode; ref?: Ref<HTMLHeadingElement> }) => (
  <>
    {/* com `ref`, o título recebe o foco quando a tela troca sem navegar */}
    <h1
      ref={ref}
      tabIndex={ref ? -1 : undefined}
      className="text-[34px] leading-tight font-semibold tracking-[-0.035em] outline-none sm:text-[40px]"
    >
      {title}
    </h1>
    {lead && <p className="text-ink-2 mt-2.5 mb-7 text-pretty">{lead}</p>}
  </>
);

/** Moldura com o título: as telas dos e-mails da conta. */
export const AuthShell = ({ title, lead, children }: { title: string; lead?: ReactNode; children: ReactNode }) => (
  <AuthLayout>
    <AuthHeading title={title} lead={lead} />
    {children}
  </AuthLayout>
);

/**
 * Aviso de que deu certo (ou do que fazer agora), lido pelo leitor de tela. Sem texto, a
 * região fica no DOM mas escondida da vista: ela já existe quando o aviso chega. Com `ref`,
 * pode receber o foco quando toma o lugar do formulário.
 */
export const AuthNotice = ({ children, ref }: { children?: ReactNode; ref?: Ref<HTMLParagraphElement> }) => (
  <p
    ref={ref}
    tabIndex={ref ? -1 : undefined}
    role="status"
    className={
      children
        ? "bg-ok-soft text-ok-ink flex items-start gap-2 rounded-xl px-4 py-3 text-sm"
        : "sr-only"
    }
  >
    {children ? (
      <>
        <Icon name="check" size={16} className="mt-0.5 shrink-0" />
        <span>{children}</span>
      </>
    ) : null}
  </p>
);

/** Rodapé da coluna, com o link de volta (o mesmo estilo do "Já tem conta?"). */
export const AuthFooter = ({ children }: { children: ReactNode }) => (
  <p className="border-line text-muted mt-7 border-t pt-6 text-[15px]">{children}</p>
);

export const BackToSignIn = ({ label = "Voltar para entrar" }: { label?: string }) => (
  <AuthFooter>
    <Link href={paths.signIn} className={textLinkClass}>
      {label}
    </Link>
  </AuthFooter>
);
