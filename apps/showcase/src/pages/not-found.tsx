import { Link } from "wouter";

export function NotFound({ what = "cette page" }: { what?: string }) {
  return (
    <div className="mx-auto max-w-[96rem] px-5 py-28 sm:px-8">
      <h1 className="title text-2xl">On ne trouve pas {what}.</h1>
      <div className="mt-8 flex flex-wrap gap-2">
        <Link href="/#catalog" className="press inline-flex min-h-10 items-center rounded-control bg-mark px-4 text-sm font-medium text-on-mark hover:bg-mark-hover">Ouvrir le catalogue</Link>
        <Link href="/" className="press inline-flex min-h-10 items-center rounded-control border border-rule-strong px-4 text-sm font-medium hover:border-edge hover:bg-lift">Revenir à l’accueil</Link>
      </div>
    </div>
  );
}
