"use client";

import { Fragment, memo, useRef, type ComponentProps, type ReactNode } from "react";
import { useCopy } from "../hooks/use-copy";
import { useReducedMotion } from "../hooks/use-reduced-motion";
import { useSteadyText } from "../hooks/use-steady-text";
import { INKS, inkLines } from "../lib/code-ink";
import { blockOf, firstLevel, heldBack, hiddenHost, piecesOf, safeHref, textOf, type Block, type Inline } from "../lib/markdown";

export interface StreamingMarkdownProps extends Omit<ComponentProps<"div">, "children"> {
  /** Le Markdown reçu jusqu'ici. */
  text: string;
  /** Vrai tant que la suite arrive. */
  streaming?: boolean;
  /**
   * Les mots arrivent par paquets ; vrai, ils s'écrivent d'un trait. En mouvement réduit, le texte reçu s'affiche aussitôt.
   * @default true
   */
  steady?: boolean;
  /**
   * Niveau du premier titre de la réponse, quel que soit le nombre de dièses écrit par le modèle. Dans une page, il vient sous ceux de la page.
   * @default 3
   */
  level?: 2 | 3 | 4;
  /** Dessine un bloc de code à votre façon. `null` garde le dessin d'origine. À déclarer hors du composant. */
  renderCode?: (code: string, lang: string, open: boolean) => ReactNode;
  /**
   * Les images à charger. Sans ce réglage, une image devient un lien : un modèle trompé pourrait glisser vos données dans son adresse.
   */
  allowImage?: (src: string) => boolean;
  /** Textes de l'interface. */
  labels?: Partial<typeof LABELS>;
  className?: string;
}

const LABELS = {
  code: "Code",
  copy: "Copier",
  copied: "Copié",
  failed: "Copie refusée",
  table: "Tableau",
  done: "Fait",
  todo: "À faire",
  image: (alt: string) => (alt ? `Image\u00a0: ${alt}` : "Image"),
};

type Drawing = Pick<StreamingMarkdownProps, "renderCode" | "allowImage" | "labels"> & { level: number; first: number };
const LINK = "underline decoration-edge underline-offset-3 outline-mark hover:decoration-current focus-visible:outline-2";
const SIZES = ["text-xl", "text-lg", "text-base"];

/** Une réponse en Markdown, dessinée pendant qu'elle s'écrit. Aucune marque ne clignote, et rien de ce qui est déjà lu ne bouge. */
export function StreamingMarkdown({ text, streaming = false, steady = true, level = 3, renderCode, allowImage, labels, className = "", ...rest }: StreamingMarkdownProps) {
  const reduced = useReducedMotion();
  const written = useSteadyText(text, streaming, steady && !reduced);
  const open = streaming || written.length < text.length;
  const pieces = piecesOf(open ? heldBack(written) : written);
  const first = firstLevel(pieces);
  return (
    <div {...rest} aria-busy={open || undefined} className={`grid [:where(&)]:min-w-0 gap-4 leading-relaxed wrap-break-word text-ink ${className}`}>
      {pieces.map((raw, i) => (
        <Piece key={i} raw={raw} open={open && i === pieces.length - 1} level={level} first={first} renderCode={renderCode} allowImage={allowImage} labels={labels} />
      ))}
      {open && pieces.length === 0 && <p><Caret /></p>}
    </div>
  );
}

/** Un bloc terminé garde son texte brut : React ne le redessine pas, et une sélection en cours y survit. */
const Piece = memo(function Piece({ raw, open, ...drawing }: Drawing & { raw: string; open: boolean }) {
  const block = blockOf(raw, open);
  return block && <View block={block} open={open} drawing={drawing} top />;
});

const Caret = () => <span aria-hidden="true" className="ms-0.5 inline-block h-[1.1em] w-[0.45em] rounded-[1px] bg-ink-2 align-text-bottom motion-safe:animate-pulse" />;

function View({ block, open, drawing, top = false }: { block: Block; open: boolean; drawing: Drawing; top?: boolean }) {
  const words = { ...LABELS, ...drawing.labels };
  // Une réponse en arabe dans une page en français se lit de droite à gauche, et l'inverse : chaque bloc suit sa propre langue.
  const dir = top ? "auto" : undefined;
  switch (block.kind) {
    case "heading": {
      const Title = `h${Math.min(6, Math.max(drawing.level, drawing.level + block.level - drawing.first))}` as "h3";
      return (
        <Title dir={dir} className={`mt-2 font-medium tracking-tight text-balance first:mt-0 ${SIZES[block.level - 1] ?? "text-base"}`}>
          <Rich inside={block.inside} drawing={drawing} />
          {open && <Caret />}
        </Title>
      );
    }
    case "text":
      return (
        <p dir={dir} className="min-w-0">
          <Rich inside={block.inside} drawing={drawing} />
          {open && <Caret />}
        </p>
      );
    case "rule":
      return <hr className="border-rule-strong" />;
    case "quote":
      return (
        <blockquote dir={dir} className="grid gap-3 border-s-2 border-edge ps-4 text-ink-2">
          <Blocks blocks={block.blocks} open={open} drawing={drawing} />
        </blockquote>
      );
    case "code":
      return drawing.renderCode?.(block.text, block.lang, block.open && open) ?? <CodePart text={block.text} lang={block.lang} words={words} />;
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      const tasks = block.items.some((item) => item.done !== undefined);
      return (
        <List dir={dir} start={block.ordered && block.start !== 1 ? block.start : undefined} className={`grid gap-1.5 ${tasks ? "" : `ps-6 marker:text-ink-3 ${block.ordered ? "list-decimal marker:tabular-nums" : "list-disc"}`}`}>
          {block.items.map((item, i) => {
            const inner = <Blocks blocks={item.blocks} open={open && i === block.items.length - 1} drawing={drawing} />;
            if (item.done === undefined) return <li key={i} className="space-y-1.5 ps-1">{inner}</li>;
            return (
              <li key={i} className="flex gap-2.5">
                <svg viewBox="0 0 16 16" role="img" aria-label={item.done ? words.done : words.todo} className={`mt-[0.35em] size-4 shrink-0 ${item.done ? "text-ink" : "text-edge"}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="3" />
                  {item.done && <path d="M4.8 8.3l2.2 2.2 4.2-4.8" />}
                </svg>
                <div className="min-w-0 space-y-1.5">{inner}</div>
              </li>
            );
          })}
        </List>
      );
    }
    case "table": {
      const side = (i: number) => (block.align[i] === "end" ? "text-end tabular-nums" : block.align[i] === "center" ? "text-center" : "text-start");
      return (
        <div dir={dir} role="region" aria-label={words.table} tabIndex={0} className="overflow-x-auto overscroll-x-contain outline-mark focus-visible:outline-2">
          <table className="w-full border-collapse text-[0.9375em]">
            <thead>
              <tr>{block.head.map((cell, i) => <th key={i} scope="col" className={`border-b border-edge py-2 pe-6 font-medium whitespace-nowrap last:pe-0 ${side(i)}`}><Rich inside={cell} drawing={drawing} /></th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>{row.map((cell, i) => <td key={i} className={`border-b border-rule py-2 pe-6 align-top last:pe-0 ${side(i)}`}><bdi><Rich inside={cell} drawing={drawing} /></bdi></td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
}

const Blocks = ({ blocks, open, drawing }: { blocks: readonly Block[]; open: boolean; drawing: Drawing }) => (
  <>
    {blocks.map((block, i) => <View key={i} block={block} open={open && i === blocks.length - 1} drawing={drawing} />)}
    {open && blocks.length === 0 && <Caret />}
  </>
);

function Rich({ inside, drawing }: { inside: readonly Inline[]; drawing: Drawing }): ReactNode {
  const words = { ...LABELS, ...drawing.labels };
  return inside.map((node, i) => {
    switch (node.kind) {
      case "text":
        return <Fragment key={i}>{node.text}</Fragment>;
      case "break":
        return <br key={i} />;
      case "code":
        return <code key={i} dir="auto" className="rounded-inner bg-lift px-1 py-0.5 font-code text-[0.875em] wrap-anywhere box-decoration-clone">{node.text}</code>;
      case "strong":
        return <strong key={i} className="font-semibold"><Rich inside={node.inside} drawing={drawing} /></strong>;
      case "em":
        return <em key={i}><Rich inside={node.inside} drawing={drawing} /></em>;
      case "del":
        return <del key={i} className="text-ink-2"><Rich inside={node.inside} drawing={drawing} /></del>;
      case "image": {
        const src = safeHref(node.src);
        if (src && drawing.allowImage?.(src)) return <img key={i} src={src} alt={node.alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="inline-block max-w-full rounded-control" />;
        return <Anchor key={i} href={node.src} label={words.image(node.alt)}>{words.image(node.alt)}</Anchor>;
      }
      case "link":
        return <Anchor key={i} href={node.href} label={textOf(node.inside)}><Rich inside={node.inside} drawing={drawing} /></Anchor>;
    }
  });
}

/** Une adresse douteuse n'est pas un lien. Un texte qui cite un autre site que celui où il mène est suivi du vrai. */
function Anchor({ href, label, children }: { href: string; label: string; children: ReactNode }) {
  const safe = safeHref(href);
  if (!safe) return children;
  const away = /^(?:https?:)?\/\//i.test(safe);
  const host = hiddenHost(label, safe);
  return (
    <>
      <a href={safe} {...(away ? { target: "_blank", rel: "noreferrer nofollow" } : {})} className={LINK}>{children}</a>
      {host && <span className="text-warn"> (<bdi>{host}</bdi>)</span>}
    </>
  );
}

function CodePart({ text, lang, words }: { text: string; lang: string; words: typeof LABELS }) {
  const { state, copy } = useCopy();
  const body = useRef<HTMLElement>(null);
  const take = async () => {
    if (!(await copy(text)) && body.current) getSelection()?.selectAllChildren(body.current);
  };
  return (
    <div className="min-w-0 overflow-hidden rounded-panel border border-rule bg-surface">
      <div className="flex min-h-10 items-center justify-between gap-4 border-b border-rule ps-4 pe-1.5 text-xs text-ink-2">
        <span className="font-code">{lang || words.code}</span>
        <button type="button" onClick={() => void take()} className="min-h-8 rounded-control px-2.5 font-medium outline-mark hover:bg-lift hover:text-ink focus-visible:outline-2 pointer-coarse:min-h-11">
          <span aria-live="polite">{state === "copied" ? words.copied : state === "failed" ? words.failed : words.copy}</span>
        </button>
      </div>
      <pre tabIndex={0} dir="ltr" translate="no" className="overflow-x-auto overscroll-x-contain p-4 font-code text-xs leading-5 outline-mark -outline-offset-2 focus-visible:outline-2">
        <code ref={body}>
          {inkLines(text, lang).map((parts, i) => (
            <Fragment key={i}>
              {i > 0 && "\n"}
              {parts.map((part, at) => (part.ink === "plain" ? part.text : <span key={at} className={INKS[part.ink]}>{part.text}</span>))}
            </Fragment>
          ))}
        </code>
      </pre>
    </div>
  );
}
