import Link from "next/link";
import { Icon } from "@/components/ui/icons";

/** A marca: o V que também é um "ok", ao lado de "vexora" em minúsculas. */
export const BrandMark = ({ size = 32 }: { size?: number }) => (
  <span
    className="bg-ink text-paper grid shrink-0 place-items-center"
    style={{ width: size, height: size, borderRadius: Math.round(size * 0.28) }}
    aria-hidden="true"
  >
    <Icon name="logo" size={Math.round(size * 0.56)} />
  </span>
);

/** Marca do Vexora com link para a página inicial. */
export const BrandLink = ({ wordmarkClassName = "" }: { wordmarkClassName?: string }) => (
  <Link href="/" aria-label="Vexora, página inicial" className="flex items-center gap-2.5 rounded-xl">
    <BrandMark />
    <span className={`text-[22px] font-semibold tracking-[-0.04em] ${wordmarkClassName}`}>vexora</span>
  </Link>
);
