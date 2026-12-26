import type { ReactNode } from "react";
import { Link } from "wouter";
import { prepare } from "~/lib/route";

/** Lien vers une fiche. Survol ou focus : la fiche commence à charger, l'ouverture est immédiate. */
export function ItemLink({ href, children, ...rest }: { href: string; className?: string; children: ReactNode; tabIndex?: number; "aria-label"?: string; "aria-current"?: "page" }) {
  const early = () => void prepare(href);
  return (
    <Link href={href} onPointerEnter={early} onFocus={early} {...rest}>
      {children}
    </Link>
  );
}
