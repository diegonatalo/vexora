/**
 * Endereço público do site, usado em sitemap, robots e Open Graph.
 * Defina NEXT_PUBLIC_SITE_URL para um domínio próprio; em desenvolvimento usa
 * localhost; no resto, https://vexoradn.vercel.app.
 */
const DEFAULT_ADDRESS = "https://vexoradn.vercel.app";

function resolveUrl(): string {
  const defined = process.env.NEXT_PUBLIC_SITE_URL;
  if (defined) return defined.replace(/\/+$/, "");
  if (process.env.NODE_ENV === "development") return "http://localhost:3000";
  return DEFAULT_ADDRESS;
}

export const SITE_URL = resolveUrl();
export const SITE_NAME = "Vexora";

/** O cookie de sessão do Better Auth, que ganha o prefixo `__Secure-` quando o endereço é https. */
export const sessionCookieName = (siteUrl: string) =>
  `${siteUrl.startsWith("https://") ? "__Secure-" : ""}better-auth.session_token`;

/**
 * Contato para pedidos sobre dados pessoais (LGPD, art. 18), mostrado em `/privacidade`.
 * Caixa única dos projetos; o `+vexora` separa os pedidos deste app.
 */
export const PRIVACY_EMAIL = "contato.diegonatalo+vexora@gmail.com";

/** Site de quem fez, no rodapé. */
export const AUTHOR_URL = "https://diegonatalo.dev";

/** Repositório público, no rodapé. */
export const SOURCE_URL = "https://github.com/diegonatalo/vexora";

/** Rotas públicas, usadas pelo sitemap. */
export const ROUTES = ["/", "/privacidade", "/termos"];
export const SITE_DESCRIPTION =
  "Cadastre seu perfil uma vez e baixe um CV de 1 página otimizado para ATS. Seu perfil fica salvo na sua conta.";
