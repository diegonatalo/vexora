import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { paths } from "@/lib/paths";
import { getCurrentUser } from "@/lib/session";

/** Só mostra o app com uma sessão válida; cookie velho ou expirado volta para entrar. */
export const RequireSession = async ({ children }: { children: ReactNode }) => {
  if (!(await getCurrentUser())) redirect(paths.signIn);
  return children;
};
