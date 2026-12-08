import type { Metadata } from "next";
import { ResetPasswordScreen } from "@/components/reset-password-screen";

export const metadata: Metadata = {
  title: "Senha nova",
  description: "Escolha uma senha nova para a sua conta do Vexora.",
  alternates: { canonical: "/redefinir-senha" },
  robots: { index: false, follow: true },
};

export default function Page() {
  return <ResetPasswordScreen />;
}
