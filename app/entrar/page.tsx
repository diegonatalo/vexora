import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Entrar",
  description: "Entre na sua conta do Vexora para editar seu currículo e baixar o PDF.",
  alternates: { canonical: "/entrar" },
  robots: { index: false, follow: true },
};

export default function Page() {
  return <AuthScreen mode="sign-in" />;
}
