import { lazy, Suspense, type ComponentType } from "react";
import { useSearch } from "wouter";
import { catalog } from "~/lib/catalog";
import { fetchPage } from "~/lib/copy";
import { PageBar } from "~/ui/page-bar";
import { Arrived } from "~/ui/waiting";
import "~/styles/fonts.css";

const pages = Object.fromEntries(
  Object.entries(import.meta.glob<Record<string, ComponentType>>("../../../../packages/pages/*/page.tsx")).map(([path, load]) => [
    path.split("/").at(-2) ?? "",
    lazy(() => load().then((m) => ({ default: Object.values(m)[0] as ComponentType }))),
  ]),
);

/** Une page futuriste à la taille de sa fenêtre : /preview/pages/watch-atelier. Dans un cadre, ou avec « ?bare », elle est seule. */
export function FullPage({ name }: { name: string }) {
  const bare = new URLSearchParams(useSearch()).has("bare") || parent !== window;
  const Page = pages[name];
  if (!Page) return <p className="p-8 text-ink">Aucune page nommée {name}.</p>;
  return (
    <>
      <Suspense>
        <div data-own className="contents">
          <Page />
        </div>
        <Arrived />
      </Suspense>
      {!bare && <PageBar section="pages" name={name} list={catalog.pages} copy={(what) => fetchPage(name, what)} />}
    </>
  );
}
