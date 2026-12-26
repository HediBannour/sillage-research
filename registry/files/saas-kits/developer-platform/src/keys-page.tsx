import { useState, type FormEvent } from "react";
import { FluidSegmentedControl } from "@/components/sillage/interactions/fluid-segmented-control";
import { ModalDialog } from "@/components/sillage/interactions/modal-dialog";
import type { ApiKey } from "./keys";
import { said, type Platform } from "./platform";
import { Button, Copy, Heading } from "./ui";

export interface KeysPageProps {
  keys: readonly ApiKey[];
  platform: Platform;
  onCreated: (key: ApiKey, secret: string) => void;
  onRevoked: (id: string) => void;
}

/** Les clés : créer, reconnaître, révoquer. */
export function KeysPage({ keys, platform, onCreated, onRevoked }: KeysPageProps) {
  const [making, setMaking] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<ApiKey["scope"]>("test");
  const [secret, setSecret] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [doomed, setDoomed] = useState<ApiKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const taken = keys.some((k) => k.name.toLowerCase() === name.trim().toLowerCase());
  /** Attend la réponse du serveur. La fenêtre reste ouverte tant qu'il n'a pas dit oui. */
  const ask = async (request: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setProblem("");
    await request().catch((error: unknown) => setProblem(said(error)));
    setBusy(false);
  };
  const create = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || (taken && !secret)) return;
    void ask(async () => {
      const made = await platform.createKey(name.trim(), scope);
      onCreated(made.key, made.secret);
      setSecret(made.secret);
      setCopied(false);
    });
  };
  const close = () => {
    setMaking(false);
    setSecret(null);
    setName("");
    setProblem("");
  };
  const spare = () => {
    setDoomed(null);
    setProblem("");
  };
  return (
    <>
      <Heading title="Clés" aside={<Button look="main" onClick={() => setMaking(true)}>Créer une clé</Button>}>
        Une clé par service. Le jour où l’une d’elles fuit, vous ne coupez que celle-là.
      </Heading>
      {keys.length === 0 ? (
        <div className="rounded-(--sr-radius-panel) border border-(--sr-rule) p-8 sm:p-12">
          <h2 className="text-(length:--sr-text-xl)/[1.2] font-medium">Votre premier appel est à deux minutes</h2>
          <p className="mt-3 max-w-prose text-(--sr-ink-2)">Créez une clé de test. Elle répond comme la vraie, mais aucun colis ne part et rien n’est facturé.</p>
        </div>
      ) : (
        <ul className="border-t border-(--sr-rule)">
          {keys.map((key) => (
            <li key={key.id} className="grid items-center gap-x-6 gap-y-1 border-b border-(--sr-rule) py-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]">
              <div>
                <p className="font-medium">{key.name}</p>
                <p className="font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] text-(--sr-ink-2)">{key.start}…{key.end}</p>
              </div>
              <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">
                {key.lastUsed ? <>Utilisée {key.lastUsed}{key.usedBy && <>, par {key.usedBy}</>}</> : "Jamais utilisée"}
                <span className="block text-(--sr-ink-3)">{key.scope === "test" ? "Test" : "Production"}, créée {key.created}</span>
              </p>
              <Button look="quiet" className="justify-self-start sm:justify-self-end" onClick={() => setDoomed(key)}>Révoquer</Button>
            </li>
          ))}
        </ul>
      )}

      <ModalDialog
        open={making}
        // Fermer sans avoir copié, c'est perdre la clé : on ne ferme pas d'un clic à côté.
        light={secret === null}
        onOpenChange={close}
        title={secret ? "Copiez votre clé maintenant" : "Créer une clé"}
        description={secret ? "Nous ne gardons que son empreinte. Cette fenêtre fermée, personne ne pourra vous la redonner." : undefined}
        actions={secret ? <Button look={copied ? "main" : "quiet"} onClick={close}>{copied ? "Terminé" : "Fermer sans copier"}</Button> : undefined}
      >
        {secret ? (
          <div className="flex flex-wrap items-center gap-3 rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-card) p-3">
            <code tabIndex={0} className="min-w-0 flex-1 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] break-all">{secret}</code>
            <Copy text={secret} look="main" onCopied={() => setCopied(true)} />
          </div>
        ) : (
          <form onSubmit={create} className="grid gap-5">
            <label className="grid gap-2 text-(length:--sr-text-sm)/[1.45]">
              Quel service s’en servira&nbsp;?
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Boutique" autoComplete="off" aria-invalid={taken} className="min-h-11 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 placeholder:text-(--sr-ink-3) pointer-coarse:text-(length:--sr-text-base)/[1.55]" />
              {taken && <span role="alert" className="text-(--sr-bad)">Une clé porte déjà ce nom.</span>}
            </label>
            <FluidSegmentedControl className="justify-self-start" label="Portée" value={scope} onChange={setScope} options={[{ value: "test", label: "Test" }, { value: "live", label: "Production" }]} />
            <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{scope === "test" ? "Aucun colis ne part, rien n’est facturé." : "Chaque étiquette créée est un vrai envoi, facturé."}</p>
            {problem && <p role="alert" className="text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
            <Button type="submit" look="main" disabled={!name.trim() || taken} aria-busy={busy} className="justify-self-start">{busy ? "Création…" : "Créer la clé"}</Button>
          </form>
        )}
      </ModalDialog>

      <ModalDialog
        open={doomed !== null}
        onOpenChange={spare}
        title={`Révoquer «\u00a0${doomed?.name ?? ""}\u00a0»\u00a0?`}
        description={doomed?.lastUsed ? `Elle a servi ${doomed.lastUsed}${doomed.usedBy ? `, à ${doomed.usedBy}` : ""}. Ses appels échoueront tout de suite, sans retour possible.` : "Elle n’a jamais servi. Personne ne s’en apercevra."}
        actions={
          <>
            <Button look="quiet" onClick={spare}>Garder la clé</Button>
            <Button
              look="danger"
              aria-busy={busy}
              onClick={() =>
                doomed &&
                void ask(async () => {
                  await platform.revokeKey(doomed.id);
                  onRevoked(doomed.id);
                  setDoomed(null);
                })
              }
            >
              {busy ? "Révocation…" : "Révoquer la clé"}
            </Button>
          </>
        }
      >
        {problem && <p role="alert" className="text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
      </ModalDialog>
    </>
  );
}
