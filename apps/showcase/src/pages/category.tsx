import { catalog, type Family } from "~/lib/catalog";
import { Gallery } from "~/ui/gallery";

/** Une catégorie du catalogue, dans l'ordre de la galerie. */
export function CategoryPage({ family }: { family: Family }) {
  const { label, line } = catalog.categories[family];
  return (
    <div className="mx-auto max-w-[96rem] px-5 pt-10 pb-28 sm:px-8 sm:pt-16">
      <h1 className="title text-3xl">{label}</h1>
      <p className="mt-5 mb-14 max-w-xl text-lg text-ink-2">{line}</p>
      <Gallery family={family} />
    </div>
  );
}
