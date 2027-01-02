import type { ReactNode } from "react";
import { catalog, published } from "~/lib/catalog";
import { demoMode } from "~/lib/pulse";
import { Button } from "~/ui/button";

/** Tout ce que le site range sur l'appareil. Une clé de plus dans le code se déclare ici : scripts/tests/pages.test.mjs le vérifie. */
const KEPT: [key: string, what: string][] = [
  ["sillage-view", "Votre choix de fond clair ou sombre, et de mouvement réduit."],
  ["sillage-brand", "La couleur, l’arrondi et la police de «\u00a0Votre marque\u00a0»."],
  ["sillage-brand-css", "La même chose, déjà calculée, pour que la page s’affiche tout de suite à vos couleurs."],
  ["sillage-selection", "Les pièces mises de côté, avec leurs réglages."],
  ["sillage-labels", "La langue des textes d’interface que vous copiez."],
  ["sillage-stars", "Le nombre d’étoiles du dépôt et l’heure où le redemander. GitHub reçoit alors votre adresse IP, au plus une fois par demi-heure. Seulement quand le dépôt est en ligne."],
  ["sillage-pulse-month", "Le mois de votre dernière visite comptée, pour ne pas vous compter deux fois. Seulement quand le compteur est branché."],
];

/** Efface les choix gardés, puis recharge : la page repart comme à la première visite. */
function forget() {
  try {
    for (const [key] of KEPT) localStorage.removeItem(key);
  } catch {
    // Stockage refusé : il n'y avait rien.
  }
  location.reload();
}

export function LegalPage() {
  const { anonymous, name, address, contact, xHandle, host } = catalog.publisher;
  const who: [string, ReactNode][] = [
    ["Éditeur", name],
    ["Adresse", address],
    ["Contact", contact.includes("@") ? <a href={`mailto:${contact}`} className={LINK}>{contact}</a> : contact],
    ["X", xHandle && <a href={`https://x.com/${xHandle}`} rel="me" className={LINK}>@{xHandle}</a>],
    ["Hébergeur", host],
  ];
  const known = who.filter(([, value]) => value);
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">Mentions et données</h1>
      <p className="mt-5 max-w-2xl text-lg text-ink-2">Le site s’utilise sans compte. Il n’écrit aucun cookie et ne montre aucune publicité. Ses polices, ses images et ses scripts viennent de lui, sauf un&nbsp;: le script de mesure de son hébergeur, Cloudflare.</p>
      <div className="mt-16 grid max-w-5xl gap-16">
        <section>
          <h2 className="title text-xl">Qui publie</h2>
          {anonymous && (xHandle ? (
            <p className="mt-4 max-w-prose text-ink-2">Une personne, à titre non professionnel. Elle se présente sur son compte X. L’hébergeur a de quoi l’identifier.</p>
          ) : (
            <p className="mt-4 max-w-prose text-ink-2">Une personne, à titre non professionnel. Elle a choisi de ne pas donner son nom ici. L’hébergeur a de quoi l’identifier.</p>
          ))}
          {known.length > 0 ? (
            <dl className="mt-5 text-sm">
              {known.map(([label, value]) => (
                <div key={label} className="grid gap-x-8 gap-y-1 border-b border-rule py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
                  <dt>{label}</dt>
                  <dd className="whitespace-pre-line text-ink-2">{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 max-w-prose text-ink-2">Cette copie du site n’indique pas encore qui la publie. Cela se remplit dans <code className="text-sm text-ink">sillage.config.json</code>, sous <code className="text-sm text-ink">publisher</code>.</p>
          )}
          <p className="mt-4 max-w-prose text-ink-2">
            Le code est libre, sous <a href="/LICENSE.txt" className={LINK}>licence MIT</a>. Les projets tiers et leurs licences ont <a href="/THIRD_PARTY_LICENSES.txt" className={LINK}>leur propre liste</a>.
            {published && <> Les sources sont sur <a href={`https://github.com/${catalog.githubRepo}`} className={LINK}>GitHub</a>.</>}
          </p>
          <p className="mt-4 max-w-prose text-ink-2">GitHub, Claude et ChatGPT sont des marques de leurs propriétaires. Ces entreprises ne publient pas ce site et ne le recommandent pas.</p>
        </section>

        <section>
          <h2 className="title text-xl">Ce qui reste sur votre appareil</h2>
          <p className="mt-4 max-w-prose text-ink-2">Vos choix sont gardés par votre navigateur, dans son stockage local. Ils n’en sortent pas.</p>
          <dl className="mt-5 text-sm">
            {KEPT.map(([key, what]) => (
              <div key={key} className="grid gap-x-8 gap-y-1 border-b border-rule py-3 sm:grid-cols-[11rem_minmax(0,1fr)]">
                <dt className="font-code text-xs leading-5">{key}</dt>
                <dd className="text-ink-2">{what}</dd>
              </div>
            ))}
          </dl>
          <Button className="mt-6" onClick={forget}>Tout effacer et recharger</Button>
        </section>

        <section>
          <h2 className="title text-xl">Ce qui est compté</h2>
          {demoMode ? (
            <p className="mt-4 max-w-prose text-ink-2">Par le site, rien&nbsp;: les chiffres de la section «&nbsp;En direct&nbsp;» sont des exemples, et le disent.</p>
          ) : (
            <ul className="mt-4 grid max-w-prose list-disc gap-2 ps-5 text-ink-2 marker:text-ink-3">
              <li>Un nombre de visiteurs par mois.</li>
              <li>Par ville et par mois, un nombre et une position arrondie au degré, soit une centaine de kilomètres. Une ville n’apparaît qu’à partir de trois visiteurs, et s’efface après treize mois.</li>
              <li>Votre adresse IP sert à trouver la ville et à limiter les abus. Ce compteur ne l’écrit nulle part.</li>
              <li>Avec «&nbsp;Ne pas me suivre&nbsp;» ou Global Privacy Control, votre visite n’est pas comptée.</li>
            </ul>
          )}
          <p className="mt-4 max-w-prose text-ink-2">L’hébergeur, lui, reçoit l’adresse IP de chaque visiteur, comme pour n’importe quel site. Il ajoute aussi à chaque page son script de mesure, qui lui envoie l’adresse de la page, son temps d’affichage et la version de votre navigateur. Ce script n’écrit rien sur votre appareil, ni cookie ni autre chose.</p>
        </section>

        <section>
          <h2 className="title text-xl">Le serveur MCP</h2>
          <p className="mt-4 max-w-prose text-ink-2">Il reçoit les mots que votre agent cherche et le nom des pièces qu’il prend. Il répond avec des fichiers déjà publics et ne garde rien&nbsp;: ni demande, ni adresse, ni journal. Votre code ne lui est jamais envoyé.</p>
        </section>

        <section>
          <h2 className="title text-xl">Le micro</h2>
          <p className="mt-4 max-w-prose text-ink-2">Les effets de voix parlent avec un signal simulé. Le vrai micro ne s’ouvre que si vous appuyez pour l’activer. Le son reste dans la page&nbsp;: rien n’est envoyé, et il disparaît quand vous la fermez.</p>
        </section>
      </div>
    </div>
  );
}

const LINK = "text-ink underline decoration-edge underline-offset-4 hover:decoration-ink";
