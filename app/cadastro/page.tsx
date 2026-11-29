import type { Metadata } from "next";
import { AuthScreen } from "@/components/auth-screen";

export const metadata: Metadata = {
  title: "Criar conta",
  description: "Crie sua conta grátis no Vexora e monte um CV de 1 página otimizado para ATS.",
  alternates: { canonical: "/cadastro" },
  robots: { index: false, follow: true },
};

export default function Page() {
  return <AuthScreen mode="sign-up" />;
}
