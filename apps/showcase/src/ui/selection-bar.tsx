import { Link, useLocation } from "wouter";
import { loadChosen, selectionPrompt } from "~/lib/copy";
import { usePicks } from "~/lib/selection";
import { useView } from "~/lib/view";
import { FACE, LOOK } from "~/ui/button";
import { CopyButton } from "~/ui/code";

/** Ce qu'on a gardé en chemin. Rien tant que rien n'est choisi. */
export function SelectionBar() {
  const picks = usePicks();
  const [path] = useLocation();
  const { mode } = useView();
  const shown = picks.length > 0 && path !== "/selection";
  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 bottom-3 z-20 flex justify-center lg:start-[17rem]">
      {shown && (
        <div className="appear pointer-events-auto flex max-w-full items-center gap-1 rounded-panel bg-surface p-1.5 ps-4 text-sm shadow-float">
          <span className="me-2 whitespace-nowrap tabular-nums">{picks.length} {picks.length > 1 ? "pièces" : "pièce"}</span>
          <CopyButton look="quiet" label="Copy Prompt" name="Copy Prompt, pour toute la sélection" text={() => loadChosen(picks).then((list) => selectionPrompt(list, { mode }))} className="px-3!" />
          <Link href="/selection" className={`${FACE} ${LOOK.line} px-3!`}>Ouvrir<span className="sr-only"> la sélection</span></Link>
        </div>
      )}
    </div>
  );
}
