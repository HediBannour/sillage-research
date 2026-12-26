import { MagneticDropzone } from "@/interactions/magnetic-dropzone";
import { defineDemo, prop, tag } from "~/lib/demo";

// #region exemple
/** Envoi simulé dans le navigateur : rien ne quitte la page. Un fichier sur trois échoue, pour montrer la reprise. */
let attempts = 0;
function fakeUpload(file: File, { signal, onProgress }: { signal: AbortSignal; onProgress: (ratio: number) => void }) {
  const fails = ++attempts % 3 === 0;
  return new Promise<void>((resolve, reject) => {
    let ratio = 0;
    const timer = setInterval(() => {
      ratio += 0.03 + 60_000 / (file.size + 900_000);
      onProgress(ratio);
      if (fails && ratio > 0.6) {
        clearInterval(timer);
        reject(new Error("Connexion perdue à 60 %. Le fichier n’a pas été enregistré."));
      } else if (ratio >= 1) {
        clearInterval(timer);
        resolve();
      }
    }, 90);
    signal.addEventListener("abort", () => clearInterval(timer));
  });
}
// #endregion
export default defineDemo({
  controls: { multiple: { kind: "toggle", label: "Plusieurs fichiers", value: true } },
  render: ({ multiple }) => (
    <div className="w-full max-w-lg">
      <MagneticDropzone multiple={multiple} accept=".pdf,image/*" maxBytes={10_000_000} hint="PDF ou image, 10 Mo au plus" onUpload={fakeUpload} />
      <p className="mt-4 text-xs text-ink-3">Envoi simulé&nbsp;: aucun fichier ne quitte cette page, et un essai sur trois échoue exprès.</p>
    </div>
  ),
  usage: ({ multiple }) => ({
    jsx: tag("MagneticDropzone", [prop("multiple", multiple, true), 'accept=".pdf,image/*"', "maxBytes={10_000_000}", 'hint="PDF ou image, 10 Mo au plus"', "onUpload={fakeUpload}", 'className="w-full max-w-lg"']),
  }),
});
