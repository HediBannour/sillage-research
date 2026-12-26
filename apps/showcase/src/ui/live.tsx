import { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { LiveGlobe } from "@/charts/live-globe";
import { usePulse, type Pulse } from "~/lib/pulse";

const SAYS: Record<Pulse["status"], string> = {
  demo: "Chiffres et impulsions d’exemple. Personne n’est compté tant qu’aucun compteur n’est branché.",
  waiting: "Connexion au compteur.",
  live: "Mis à jour en direct. Aucune adresse IP n’est gardée, seulement un pays et une ville.",
  snapshot: "Relevé à l’ouverture de la page. Aucune adresse IP n’est gardée.",
  offline: "Le compteur ne répond pas. Le site, lui, n’en dépend pas.",
};
const monthName = (month: string) => new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

/** Qui est là, où, en ce moment. Sans Worker branché, la section l'annonce et ne montre que des exemples. */
export function Live() {
  const host = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false));
    watch.observe(host.current);
    return () => watch.disconnect();
  }, []);
  const { status, counts, since, places, hit } = usePulse(seen);
  const figures: [string, number | undefined][] = [
    // Sans connexion, le dernier chiffre reçu n'est plus « maintenant ».
    ["En ligne maintenant", status === "offline" ? undefined : counts?.online],
    ["Visiteurs ce mois-ci", counts?.month],
    [since ? `Depuis le lancement, en ${monthName(since)}` : "Depuis le lancement", counts?.total],
  ];
  return (
    <section ref={host} id="live" aria-labelledby="live-title" className="grid items-center gap-x-16 gap-y-10 pt-28 xl:grid-cols-[22rem_minmax(0,1fr)]">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h2 id="live-title" className="title text-2xl">En direct</h2>
          {status === "demo" && <span className="code rounded-inner border border-rule-strong px-2 py-0.5 text-xs text-ink-2">Demo Mode</span>}
        </div>
        <dl className="mt-8 border-t border-rule">
          {figures.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-6 border-b border-rule py-4 last:border-b-0">
              <dt className="text-sm text-ink-2">{label}</dt>
              <dd className={`text-2xl font-medium tracking-tight tabular-nums ${status === "demo" ? "text-ink-2" : ""}`}>{value === undefined ? <span aria-label="inconnu">–</span> : value.toLocaleString("fr-FR")}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-5 max-w-sm text-sm text-ink-2">{SAYS[status]}</p>
        <p className="mt-3 max-w-sm text-sm text-ink-2">Le compteur est un Worker et un Durable Object de Cloudflare, prévus pour l’offre gratuite. Son code est dans <code className="code text-ink">packages/telemetry</code>. <Link href="/legal" className="text-ink underline decoration-rule-strong underline-offset-4 hover:decoration-ink">Ce qu’il garde</Link></p>
      </div>
      <LiveGlobe
        label={status === "demo" ? "Globe des visites, données d’exemple" : "Globe des visites de ce mois-ci"}
        data={places}
        pulse={hit}
        unit={["visiteur", "visiteurs"]}
        className="mx-auto aspect-square w-full max-w-[34rem]"
      />
    </section>
  );
}
