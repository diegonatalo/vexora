const BASE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-field px-4 font-medium transition duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 disabled:active:translate-y-0 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 aria-disabled:active:translate-y-0";

export const BUTTON = {
  /** Ação principal (uma por tela). */
  primary: `${BASE} bg-accent text-on-accent hover:bg-accent-strong`,
  inverse: `${BASE} bg-ink text-paper hover:opacity-90`,
  secondary: `${BASE} border border-line-strong bg-surface text-ink hover:bg-sunken`,
  /** Ação sem volta (excluir). */
  danger: `${BASE} bg-danger-bg text-white hover:opacity-90`,
  /** Sem borda: ações discretas dentro de cards. */
  ghost: `${BASE} text-muted hover:bg-sunken hover:text-ink`,
  /** Quadrado, só ícone (use com aria-label). */
  icon: `inline-flex size-11 shrink-0 items-center justify-center rounded-field border border-line bg-surface text-muted transition duration-150 hover:bg-sunken hover:text-ink active:translate-y-px`,
} as const;

export const CARD = "rounded-card border border-line bg-surface shadow-card";

/** Rótulo pequeno em caixa-alta (títulos de grupos). */
export const KICKER =
  "font-mono text-xs font-medium tracking-[0.08em] text-muted uppercase";
