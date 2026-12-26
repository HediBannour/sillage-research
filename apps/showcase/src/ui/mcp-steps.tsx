import type { ReactNode } from "react";
import { MorphingTabs } from "@/interactions/morphing-tabs";
import { CLAUDE_CODE, CODEX, CURSOR_JSON, CURSOR_LINK, MCP_URL, reachable } from "~/lib/mcp";
import { FACE, LOOK } from "~/ui/button";
import { CopyButton, Line, Marked } from "~/ui/code";

const LINK = "text-ink underline decoration-edge underline-offset-4 hover:decoration-ink";
const Out = ({ href, children }: { href: string; children: ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className={LINK}>{children}</a>;
const Steps = ({ children }: { children: ReactNode }) => <ol className="grid list-decimal gap-2 ps-5 text-sm text-ink-2 marker:text-ink-3">{children}</ol>;
const Note = ({ children }: { children: ReactNode }) => <p className="text-sm text-ink-2">{children}</p>;
const Panel = ({ children }: { children: ReactNode }) => <div className="grid grid-cols-[minmax(0,1fr)] gap-4 p-5">{children}</div>;
/** Tant que le site n'est ouvert que sur cette machine, deux services sur quatre ne peuvent pas le joindre : on le dit. */
const Far = () => (reachable ? null : <Note>Ce site est ouvert sur votre machine&nbsp;: ce service ne peut pas le joindre. L’adresse marchera une fois le site en ligne.</Note>);

/** Brancher le serveur, outil par outil. Les libellés cités sont ceux que chaque outil affiche, en anglais. */
export function McpSteps() {
  return (
    <MorphingTabs
      label="Votre outil"
      tabs={[
        {
          id: "claude-code",
          label: "Claude Code",
          content: (
            <Panel>
              <Note>Une commande, dans un terminal.</Note>
              <Line text={CLAUDE_CODE} />
              <Note><Marked text="Il sert alors dans tous vos projets. Pour vérifier&nbsp;: `claude mcp list`, ou `/mcp` dans une session." /></Note>
            </Panel>
          ),
        },
        {
          id: "claude",
          label: "Claude Desktop",
          content: (
            <Panel>
              <Line text={MCP_URL} />
              <Steps>
                <li>Ouvrez <Out href="https://claude.ai/customize/connectors">vos connecteurs</Out>, dans l’application ou sur claude.ai.</li>
                <li>Choisissez Add, puis Add custom connector, et collez l’adresse.</li>
                <li>Gardez No sign-in, puis Add.</li>
              </Steps>
              <Note>L’offre gratuite de Claude accepte un connecteur ajouté ainsi.</Note>
              <Far />
            </Panel>
          ),
        },
        {
          id: "chatgpt",
          label: "ChatGPT / Codex",
          content: (
            <Panel>
              <Note>Codex, et l’application ChatGPT de bureau qui lit le même réglage&nbsp;:</Note>
              <Line text={CODEX} />
              <Note>ChatGPT dans un navigateur&nbsp;:</Note>
              <Line text={MCP_URL} />
              <Steps>
                <li>Ouvrez <Out href="https://chatgpt.com/plugins">les plugins de ChatGPT</Out>, puis +, Add custom MCP server.</li>
                <li>Collez l’adresse dans Server URL et choisissez No authentication.</li>
                <li>Terminez par Create as a plugin, puis installez-le.</li>
              </Steps>
              <Far />
            </Panel>
          ),
        },
        {
          id: "cursor",
          label: "Cursor",
          content: (
            <Panel>
              <div className="flex flex-wrap items-center gap-3">
                <a href={CURSOR_LINK} className={`${FACE} ${LOOK.primary}`}>Ajouter à Cursor</a>
                <Note>Cursor s’ouvre et demande votre accord.</Note>
              </div>
              <div className="rounded-control border border-rule bg-card">
                <div className="flex items-center justify-between gap-3 border-b border-rule ps-4 pe-1">
                  <p className="font-code text-xs text-ink-2">.cursor/mcp.json</p>
                  <CopyButton text={CURSOR_JSON} look="quiet" className="min-h-9! px-3!" />
                </div>
                <pre tabIndex={0} dir="ltr" className="overflow-x-auto p-4 font-code text-xs leading-relaxed">{CURSOR_JSON}</pre>
              </div>
            </Panel>
          ),
        },
      ]}
    />
  );
}
