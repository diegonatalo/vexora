import "server-only";
import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";

/**
 * Numa Server Action, ler uma sessão vencida ou encerrada apagaria o cookie, e o `nextCookies`
 * gravaria isso na resposta. Mudar um cookie faz o Next renderizar a rota de novo, o layout
 * manda para o login, e o que a pessoa digitou some antes do aviso de sessão terminada.
 *
 * Este plugin tira o apagamento da resposta, só na leitura pelo servidor (`auth.api`). O
 * cookie velho não dá acesso a nada, e entrar de novo o substitui. A renovação de uma sessão
 * válida continua gravando o cookie, e a rota HTTP (`/api/auth/get-session`) não muda.
 * Precisa vir antes do `nextCookies`, que lê os mesmos cabeçalhos.
 */
export const keepSessionCookie = (): BetterAuthPlugin => ({
  id: "keep-session-cookie",
  hooks: {
    after: [
      {
        matcher: (ctx) => ctx.path === "/get-session",
        handler: createAuthMiddleware(async (ctx) => {
          // pela rota HTTP (`_flag` "router"), o cookie vencido sai normalmente
          if ("_flag" in ctx && ctx._flag === "router") return;
          if (!ctx.context.session) ctx.context.responseHeaders?.delete("set-cookie");
        }),
      },
    ],
  },
});
