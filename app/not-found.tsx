import Link from "next/link";
import type { Metadata } from "next";
import { StatusScreen } from "@/components/status-screen";
import { BUTTON } from "@/components/ui/styles";

export const metadata: Metadata = {
  title: "Página não encontrada",
  robots: { index: false },
};

export default function NotFound() {
  return (
    <StatusScreen
      code="Erro 404"
      title="Página não encontrada"
      text="O endereço que você tentou acessar não existe ou foi movido."
    >
      <Link href="/app" className={BUTTON.primary}>
        Abrir o editor
      </Link>
      <Link href="/" className={BUTTON.secondary}>
        Voltar ao início
      </Link>
    </StatusScreen>
  );
}
