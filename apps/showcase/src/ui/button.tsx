import type { ButtonHTMLAttributes } from "react";

export const LOOK = {
  primary: "bg-mark text-on-mark hover:bg-mark-hover",
  line: "border border-rule-strong text-ink hover:border-edge hover:bg-lift",
  quiet: "text-ink-2 hover:bg-lift hover:text-ink",
} as const;
export const FACE = "press inline-flex min-h-10 items-center justify-center gap-2 rounded-control px-4 text-sm font-medium whitespace-nowrap disabled:opacity-50";

export function Button({ look = "line", className = "", ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { look?: keyof typeof LOOK }) {
  return <button type="button" className={`${FACE} ${LOOK[look]} ${className}`} {...rest} />;
}
