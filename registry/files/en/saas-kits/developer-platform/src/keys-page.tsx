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

/** The keys: create, recognize, revoke. */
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
  /** Waits for the server's answer. The window stays open until it says yes. */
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
      <Heading title="Keys" aside={<Button look="main" onClick={() => setMaking(true)}>Create a key</Button>}>
        One key per service. The day one of them leaks, you only cut that one.
      </Heading>
      {keys.length === 0 ? (
        <div className="rounded-(--sr-radius-panel) border border-(--sr-rule) p-8 sm:p-12">
          <h2 className="text-(length:--sr-text-xl)/[1.2] font-medium">Your first call is two minutes away</h2>
          <p className="mt-3 max-w-prose text-(--sr-ink-2)">Create a test key. It answers like the real one, but no parcel leaves and nothing is billed.</p>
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
                {key.lastUsed ? <>Used {key.lastUsed}{key.usedBy && <>, by {key.usedBy}</>}</> : "Never used"}
                <span className="block text-(--sr-ink-3)">{key.scope === "test" ? "Test" : "Production"}, created {key.created}</span>
              </p>
              <Button look="quiet" className="justify-self-start sm:justify-self-end" onClick={() => setDoomed(key)}>Revoke</Button>
            </li>
          ))}
        </ul>
      )}

      <ModalDialog
        open={making}
        // Closing without copying means losing the key: a click outside does not close it.
        light={secret === null}
        onOpenChange={close}
        title={secret ? "Copy your key now" : "Create a key"}
        description={secret ? "We only keep its hash. Once this window is closed, nobody can give it back to you." : undefined}
        actions={secret ? <Button look={copied ? "main" : "quiet"} onClick={close}>{copied ? "Finished" : "Close without copying"}</Button> : undefined}
      >
        {secret ? (
          <div className="flex flex-wrap items-center gap-3 rounded-(--sr-radius-control) border border-(--sr-rule-strong) bg-(--sr-card) p-3">
            <code tabIndex={0} className="min-w-0 flex-1 font-(family-name:--sr-font-code) text-(length:--sr-text-xs)/[1.4] break-all">{secret}</code>
            <Copy text={secret} look="main" onCopied={() => setCopied(true)} />
          </div>
        ) : (
          <form onSubmit={create} className="grid gap-5">
            <label className="grid gap-2 text-(length:--sr-text-sm)/[1.45]">
              Which service will use it? <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Shop" autoComplete="off" aria-invalid={taken} className="min-h-11 rounded-(--sr-radius-control) border border-(--sr-edge) bg-(--sr-card) px-3 placeholder:text-(--sr-ink-3) pointer-coarse:text-(length:--sr-text-base)/[1.55]" /> {taken && <span role="alert" className="text-(--sr-bad)">A key already has this name.</span>}
            </label>
            <FluidSegmentedControl className="justify-self-start" label="Reach" value={scope} onChange={setScope} options={[{ value: "test", label: "Test" }, { value: "live", label: "Production" }]} />
            <p className="text-(length:--sr-text-sm)/[1.45] text-(--sr-ink-2)">{scope === "test" ? "No parcel leaves, nothing is billed." : "Every label created is a real shipment, and is billed."}</p>
            {problem && <p role="alert" className="text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
            <Button type="submit" look="main" disabled={!name.trim() || taken} aria-busy={busy} className="justify-self-start">{busy ? "Creating…" : "Create the key"}</Button>
          </form>
        )}
      </ModalDialog>

      <ModalDialog
        open={doomed !== null}
        onOpenChange={spare}
        title={`Revoke “${doomed?.name ?? ""}”?`}
        description={doomed?.lastUsed ? `It was used ${doomed.lastUsed}${doomed.usedBy ? `, by ${doomed.usedBy}` : ""}. Its calls will fail right away, and this cannot be undone.` : "It was never used. No one will notice."}
        actions={
          <>
            <Button look="quiet" onClick={spare}>Keep the key</Button>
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
              {busy ? "Revoking…" : "Revoke the key"}
            </Button>
          </>
        }
      >
        {problem && <p role="alert" className="text-(length:--sr-text-sm)/[1.45] text-(--sr-bad)">{problem}</p>}
      </ModalDialog>
    </>
  );
}
