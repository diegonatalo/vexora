"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { StatusScreen } from "@/components/status-screen";
import { BUTTON } from "@/components/ui/styles";

type ErrorScreenProps = {
  error: unknown;
  retry: () => void;
};

/**
 * Tela de erro. O elemento que tinha o foco some junto com a tela que quebrou, então o foco
 * vai para o título: o leitor de tela lê "Algo deu errado" e o Tab segue para os botões.
 */
export const ErrorScreen = ({ error, retry }: ErrorScreenProps) => {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <StatusScreen
      headingRef={headingRef}
      code="Erro inesperado"
      title="Algo deu errado"
      text="Esta página encontrou um erro inesperado. Tente de novo ou volte ao início."
    >
      <button type="button" onClick={() => retry()} className={BUTTON.primary}>
        Tentar de novo
      </button>
      <Link href="/" className={BUTTON.secondary}>
        Voltar ao início
      </Link>
    </StatusScreen>
  );
};
