// CSV-export som fungerar med kalkylprogram. Apostrof skyddar textfält mot
// formelinjektion; numeriska värden (inklusive negativa resultat) förblir tal.
export function encodeCsv(rows, language = "en") {
  const delimiter = language === "sv" ? ";" : ",";
  const cell = (value) => {
    if (typeof value === "number") {
      return language === "sv"
        ? String(value).replace(".", ",")
        : String(value);
    }
    let text = String(value ?? "");
    if (/^[\s\uFEFF]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text))
      text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return (
    "\uFEFF" + rows.map((row) => row.map(cell).join(delimiter)).join("\r\n")
  );
}
