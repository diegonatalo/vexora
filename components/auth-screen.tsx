"use client";

import Link from "next/link";
import { AuthForm, type AuthMode } from "@/components/auth-form";
import { BrandLink } from "@/components/landing/brand-link";
import { SiteFooter } from "@/components/site-footer";
import { CARD } from "@/components/ui/styles";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage, safeRedirect, type SignUpInput } from "@/lib/auth-form";
import { RETURN_PARAM, paths } from "@/lib/paths";
import { SOURCE_URL } from "@/lib/site";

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
    <div className="flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
        <BrandLink />
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <main id="conteudo" className="flex flex-1 items-start justify-center px-4 pt-6 pb-12 sm:pt-12">
        <div className={`${CARD} w-full max-w-md p-6 sm:p-8`}>
          <h1 className="font-display text-3xl font-bold tracking-tight">{copy.title}</h1>
          <p className="text-muted mt-2 mb-6 text-pretty">{copy.lead}</p>
          <AuthForm mode={mode} onSubmit={(values) => send(mode, values).catch(() => authErrorMessage(null))} />
          <p className="text-muted mt-6 text-center text-sm">
            {copy.switchText}{" "}
            <Link
              href={copy.switchHref}
              className="text-ink decoration-accent font-semibold underline decoration-2 underline-offset-4"
            >
              {copy.switchLabel}
            </Link>
          </p>
        </div>
      </main>

      <SiteFooter privacy terms sourceUrl={SOURCE_URL} authorUrl="https://diegonatalo.dev" />
    </div>
  );
};
