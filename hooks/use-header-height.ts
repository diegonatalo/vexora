"use client";

import { useEffect, type RefObject } from "react";

/**
 * Publica a altura do cabeçalho fixo em `--editor-header-height` (globals.css), para o
 * foco nunca parar atrás dele (WCAG 2.4.11): com um aviso aberto, em telas pequenas, ele
 * passa de 200 px. Se crescer por cima do campo em uso, traz o campo de volta à vista.
 */
export function useHeaderHeight(headerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const header = headerRef.current;
    if (!header || !("ResizeObserver" in window)) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => {
      root.style.setProperty("--editor-header-height", `${header.offsetHeight}px`);
      const focused = document.activeElement;
      // `nearest` não rola se o campo já está inteiro à vista
      if (focused?.closest("form")) focused.scrollIntoView({ block: "nearest" });
    });
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--editor-header-height");
    };
  }, [headerRef]);
}
