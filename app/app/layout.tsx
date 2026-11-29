import type { Metadata } from "next";
import { Suspense } from "react";
import { AppLoading } from "@/components/app-loading";
import { RequireSession } from "@/components/require-session";

export const metadata: Metadata = {
  title: "Editor de CV",
  robots: { index: false, follow: false },
};

/**
 * O editor mora em `/app` e pede login. O `proxy.ts` manda quem não tem o cookie
 * para `/entrar`; aqui a sessão é conferida de verdade, dentro do <Suspense>,
 * então a tela de carregamento sai na hora.
 */
// Tudo aqui depende da sessão, que só existe na requisição.
export const instant = false;

export default function EditorLayout({ children }: LayoutProps<"/app">) {
  return (
    <Suspense fallback={<AppLoading />}>
      <RequireSession>{children}</RequireSession>
    </Suspense>
  );
}
