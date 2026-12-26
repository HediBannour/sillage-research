/** Un plus, qui devient une coche. */
export const PickIcon = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" aria-hidden="true">
    {on ? <path d="m3 8.5 3.2 3L13 4.5" /> : <path d="M8 3v10M3 8h10" />}
  </svg>
);
