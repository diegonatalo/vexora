/** As rotas do app. O editor fica em `/app`; `/` é a landing. */
export const paths = {
  home: "/app",
  signIn: "/entrar",
  signUp: "/cadastro",
} as const;

/** Parâmetro com a página para onde voltar depois de entrar. */
export const RETURN_PARAM = "de";

/** Link para entrar que traz a pessoa de volta a `from` depois. */
export const signInPath = (from?: string) =>
  from && from !== paths.home
    ? `${paths.signIn}?${RETURN_PARAM}=${encodeURIComponent(from)}`
    : paths.signIn;
