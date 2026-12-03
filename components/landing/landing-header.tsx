import Link from "next/link";
import { BrandLink } from "@/components/landing/brand-link";
import { InPageLink } from "@/components/skip-link";
import { BUTTON } from "@/components/ui/styles";
import { ThemeToggle } from "@/components/ui/theme-toggle";

const NAV: { href: `#${string}`; label: string }[] = [
  { href: "#antes-depois", label: "Por que coluna única" },
  { href: "#como", label: "Como funciona" },
  { href: "#perguntas", label: "Perguntas" },
];

export const LandingHeader = () => (
  <header className="border-line bg-paper/90 sticky top-0 z-30 border-b backdrop-blur-md">
    <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
      <BrandLink />
      <nav aria-label="Página" className="ml-6 hidden gap-1 md:flex">
        {NAV.map((item) => (
          <InPageLink
            key={item.href}
            href={item.href}
            className="text-muted hover:text-ink rounded-lg px-3 py-2.5 text-[15px] transition-colors"
          >
            {item.label}
          </InPageLink>
        ))}
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <ThemeToggle />
        {/* Quem já tem sessão cai direto no editor; os outros, na tela de entrar. */}
        <Link href="/app" className={`${BUTTON.ghost} text-ink`}>
          Entrar
        </Link>
        <Link href="/cadastro" className={`${BUTTON.primary} max-sm:hidden`}>
          Criar conta
        </Link>
      </div>
    </div>
  </header>
);
