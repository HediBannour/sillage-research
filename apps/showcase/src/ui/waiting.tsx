import { Component, useEffect, type ReactNode } from "react";
import { Button } from "~/ui/button";

/** Ce qu'un kit, une page ou un site dit à la page qui l'affiche dans un cadre, une fois dessiné. */
export const ARRIVED = "sillage-kit-arrive";
/** Le dit. À poser juste après ce que l'on attend. */
export function Arrived() {
  useEffect(() => {
    if (parent !== window) parent.postMessage(ARRIVED, location.origin);
  }, []);
  return null;
}

/** Attente. Ne se montre qu'après 300 ms : en dessous, un indicateur fait paraître l'attente plus longue. */
export function Waiting({ className = "min-h-[60dvh]" }: { className?: string }) {
  return (
    <div className={`waiting flex items-center justify-center text-sm text-ink-3 ${className}`} role="status">
      Chargement
    </div>
  );
}

/** Un fichier qui n'arrive pas : chaque navigateur le dit à sa façon, en anglais. */
const LOST = /dynamically imported module|importing a module script|preload css|failed to fetch|load failed/i;

interface Props {
  children: ReactNode;
  /** Change de valeur quand le contenu change : l'erreur précédente est oubliée. */
  resetKey?: string;
}
export class Safe extends Component<Props, { error: Error | null }> {
  override state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  override componentDidUpdate(before: Props) {
    if (before.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  override render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="m-6 max-w-prose rounded-panel bg-bad-wash px-5 py-4 text-sm">
        <p className="font-medium text-bad">Cet élément n’a pas pu s’afficher.</p>
        <p className="mt-1 text-ink-2">{LOST.test(this.state.error.message) ? "Un fichier n’est pas arrivé\u00a0: la connexion a coupé, ou le site vient d’être mis à jour." : this.state.error.message}</p>
        <Button className="mt-3" onClick={() => location.reload()}>Recharger la page</Button>
      </div>
    );
  }
}
