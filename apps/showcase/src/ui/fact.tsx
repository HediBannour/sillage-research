import type { ReactNode } from "react";

/** Une ligne de repère : son nom, puis ce qu'elle dit. */
export const Fact = ({ name, children }: { name: string; children: ReactNode }) => (
  <div className="grid grid-cols-[8rem_minmax(0,1fr)] gap-4 border-t border-rule pt-4">
    <dt className="text-ink-2">{name}</dt>
    <dd className="wrap-anywhere">{children}</dd>
  </div>
);
