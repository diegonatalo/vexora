"use client";

import Link from "next/link";
import { AuthForm, type AuthMode } from "@/components/auth-form";
import { BrandLink } from "@/components/landing/brand-link";
import { GRID, SampleSheet } from "@/components/landing/sample-sheet";
import { Icon } from "@/components/ui/icons";
import { CARD } from "@/components/ui/styles";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, safeRedirect, type SignUpInput } from "@/lib/auth-form";
import { ATS_CHECKS } from "@/lib/landing";
import { footerLinks } from "@/lib/legal";
import { RETURN_PARAM, paths } from "@/lib/paths";
import { AUTHOR_URL, SOURCE_URL } from "@/lib/site";

const COPY = {
  "sign-in": {
    title: "Entrar",
    lead: "Seu currículo salvo na sua conta, em qualquer computador ou celular.",
    switchText: "Ainda não tem conta?",
    switchLabel: "Criar conta",
    switchHref: paths.signUp,
  },
  "sign-up": {
    title: "Criar conta",
    lead: "Grátis. Cadastre o perfil uma vez e baixe o CV de 1 página quando precisar.",
    switchText: "Já tem conta?",
    switchLabel: "Entrar",
    switchHref: paths.signIn,
  },
} as const;

/** Lido só no envio, para a página não depender da URL ao renderizar. */
const returnTo = () => safeRedirect(new URLSearchParams(window.location.search).get(RETURN_PARAM));

const send = async (mode: AuthMode, values: SignUpInput) => {
  const { error } =
    mode === "sign-up"
      ? await authClient.signUp.email(values)
      : await authClient.signIn.email({ email: values.email, password: values.password });
  if (error) return authErrorMessage(error);
  // navegação completa: o editor abre do zero, já com o currículo da conta
  window.location.assign(returnTo());
  return null;
};

export const AuthScreen = ({ mode }: { mode: AuthMode }) => {
  const copy = COPY[mode];
  return (
    <div className="grid min-h-full flex-1 lg:grid-cols-[1fr_1.05fr]">
      <div className="flex min-h-full flex-col px-4 py-3 sm:px-8 sm:py-5">
        <header className="flex items-center gap-3">
          <BrandLink />
          <div className="ml-auto">
            <ThemeToggle />
          </div>
        </header>

        <main id="conteudo" className="flex flex-1 flex-col justify-center py-10 sm:py-14">
          <div className="mx-auto w-full max-w-[400px]">
            <h1 className="text-[34px] leading-tight font-semibold tracking-[-0.035em] sm:text-[40px]">{copy.title}</h1>
            <p className="text-ink-2 mt-2.5 mb-7 text-pretty">{copy.lead}</p>
            <AuthForm mode={mode} onSubmit={(values) => send(mode, values).catch(() => authErrorMessage(null))} />
            <p className="border-line text-muted mt-7 border-t pt-6 text-[15px]">
              {copy.switchText}{" "}
              <Link
                href={copy.switchHref}
                className="text-ink decoration-line-strong font-medium underline underline-offset-4"
              >
                {copy.switchLabel}
              </Link>
            </p>
          </div>
        </main>

        <nav aria-label="Rodapé" className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-[13.5px] lg:justify-start">
          {footerLinks({ privacy: true, terms: true, sourceUrl: SOURCE_URL, authorUrl: AUTHOR_URL }).map((link) =>
            link.external ? (
              <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-ink py-2">
                {link.label}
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
              {ATS_CHECKS.slice(1, 3).concat(ATS_CHECKS[5]).map((check) => (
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
};
