/**
 * Un fichier que le tableur ouvre sans réglage, marque d'encodage comprise.
 * Là où un nombre s'écrit « 1,5 », la virgule est prise : les colonnes se séparent par un point-virgule.
 */
export function toCsv(rows: readonly (readonly (string | number)[])[], locale = "fr-FR"): string {
  const decimal = (0.5).toLocaleString(locale).charAt(1);
  const between = decimal === "," ? ";" : ",";
  const cell = (value: string | number) => {
    if (typeof value === "number") return String(Math.round(value * 100) / 100).replace(".", decimal);
    // Une cellule qui commence par un signe de calcul serait exécutée par le tableur.
    const safe = /^[=+\-@\t]/.test(value) ? `'${value}` : value;
    return safe.includes(between) || /["\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
  };
  return `\uFEFF${rows.map((row) => row.map(cell).join(between)).join("\r\n")}`;
}

export function download(name: string, text: string) {
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([text], { type: "text/csv" })), download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
