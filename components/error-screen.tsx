"use client";

import { useEffect } from "react";
import Link from "next/link";
import { StatusScreen } from "@/components/status-screen";
import { BUTTON } from "@/components/ui/styles";

type ErrorScreenProps = {
  error: unknown;
  retry: () => void;
};

export const ErrorScreen = ({ error, retry }: ErrorScreenProps) => {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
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
