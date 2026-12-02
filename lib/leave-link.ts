/** O que importa de um clique num link para saber se ele tira a pessoa desta tela. */
export type LinkClick = {
  /** O `href` do link, como está no HTML (pode ser relativo). */
  href: string | null;
  target: string;
  download: boolean;
  /** Botão do mouse (0 = principal). */
  button: number;
  /** Ctrl, Cmd, Shift ou Alt: o navegador abre em outra aba ou janela. */
  modified: boolean;
  /** O endereço da tela atual. */
  current: string;
};

/**
 * Se o clique troca a tela atual por outra do mesmo site (navegação no cliente, que
 * não dispara o `beforeunload`). Abrir em outra aba, baixar, ir para outro site
 * (o `beforeunload` já cobre) e pular para uma âncora da mesma tela não contam.
 */
export function leavesScreen({ href, target, download, button, modified, current }: LinkClick): boolean {
  if (href === null || button !== 0 || modified || download) return false;
  if (target !== "" && target !== "_self") return false;
  let to: URL;
  let from: URL;
  try {
    from = new URL(current);
    to = new URL(href, from);
  } catch {
    return false;
  }
  if (to.origin !== from.origin) return false;
  return to.pathname !== from.pathname || to.search !== from.search;
}
