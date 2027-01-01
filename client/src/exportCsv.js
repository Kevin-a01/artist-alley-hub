import { encodeCsv } from "../../shared/csv.js";

// Exporten sker helt lokalt när användaren klickar på knappen.
export function downloadCsv(filename, rows, language) {
  const data = new Blob([encodeCsv(rows, language)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Ge webbläsaren tid att börja ladda ned innan den lokala URL:en frigörs.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
