/**
 * A file the spreadsheet opens without any setting, encoding mark included.
 * Where a number is written “1,5”, the comma is taken: the columns are separated by a semicolon.
 */
export function toCsv(rows: readonly (readonly (string | number)[])[], locale = "en-US"): string {
  const decimal = (0.5).toLocaleString(locale).charAt(1);
  const between = decimal === "," ? ";" : ",";
  const cell = (value: string | number) => {
    if (typeof value === "number") return String(Math.round(value * 100) / 100).replace(".", decimal);
    // A cell that starts with a calculation sign would be executed by the spreadsheet.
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
