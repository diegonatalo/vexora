import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import type { Account } from "@/types/account";

/**
 * A pessoa logada nesta requisição, ou null. Só o necessário sai daqui.
 * Com `cache`, o layout e a página leem a sessão uma vez só por requisição.
 */
export const getCurrentUser = cache(async (): Promise<Account | null> => {
  const result = await auth.api.getSession({ headers: await headers() });
  if (!result) return null;
  const { id, name, email } = result.user;
  return { id, name, email };
});
