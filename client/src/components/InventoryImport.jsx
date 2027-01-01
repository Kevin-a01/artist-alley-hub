import { useState } from "react";
import { Download, Upload } from "lucide-react";
import { Button, ErrorText, Field, Modal } from "./UI";
import { useTranslation } from "../i18n";
import {
  previewInventoryCsv,
  inventoryCsvHeaders,
  inventoryCsvRows,
} from "../../../shared/inventoryCsv.js";
import { downloadCsv } from "../exportCsv";
import { money, nameOf } from "../utils";

export default function InventoryImport({ shop, mutate, onClose }) {
  const { t: tr, language, locale } = useTranslation();
  const [csv, setCsv] = useState(""),
    [fileName, setFileName] = useState("");
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const preview = csv ? previewInventoryCsv(csv, shop) : null;
  async function load(file) {
    setError("");
    setCsv("");
    setFileName("");
    if (!file) return;
    if (file.size > 500000) {
      setError("CSV-filen får vara högst 500 KB.");
      return;
    }
    try {
      setCsv(await file.text());
      setFileName(file.name);
    } catch {
      setError("CSV-filen kunde inte läsas.");
    }
  }
  async function submit(event) {
    event.preventDefault();
    if (busy || !preview?.rows.length || preview.errors.length) return;
    setBusy(true);
    setError("");
    try {
      await mutate("/inventory/import", "POST", { csv });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title={tr("CSV-verktyg")}
      subtitle={tr(
        "Lägg till produkter från en CSV-fil. Befintliga produkter skrivs aldrig över.",
      )}
      wide
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <div className="csv-export-row">
        <Button
          icon={Download}
          variant="secondary"
          disabled={!shop.inventory.length || busy}
          onClick={() =>
            downloadCsv("inventory.csv", inventoryCsvRows(shop), language)
          }
        >
          {tr("Exportera CSV")}
        </Button>
      </div>
      <form className="stack" onSubmit={submit}>
        <div className="import-intro">
          <p>
            {tr(
              "Spara ditt kalkylblad från Excel eller Google Sheets som CSV (UTF-8). Ange namn, pris och antal. Grupp, kategori, maker och tillverkningsmål är valfria.",
            )}
          </p>
          <Button
            variant="secondary"
            icon={Download}
            onClick={() =>
              downloadCsv(
                "inventory-template.csv",
                [inventoryCsvHeaders],
                language,
              )
            }
          >
            {tr("Ladda ned CSV-mall")}
          </Button>
        </div>
        <Field
          label={tr("Välj CSV-fil")}
          hint={
            tr(
              "Max 500 produkter och 500 KB. Priser anges i butikens valuta:",
            ) +
            " " +
            shop.currency
          }
        >
          <input
            type="file"
            accept=".csv,text/csv,text/plain"
            disabled={busy}
            onChange={(e) => void load(e.target.files?.[0])}
          />
        </Field>
        {fileName && <small>{fileName}</small>}
        {preview && (
          <section className="import-preview">
            <h3>
              {tr("Förhandsgranskning")} · {preview.rows.length}{" "}
              {tr("produkter")}
            </h3>
            {preview.errors.length > 0 && (
              <div className="error" role="alert">
                <div>
                  <strong>
                    {tr("Rätta felen i filen och ladda upp den igen.")}
                  </strong>
                  <ul>
                    {preview.errors.slice(0, 20).map((item, i) => (
                      <li key={i}>
                        {item.row ? tr("Rad") + " " + item.row + ": " : ""}
                        {tr(item.message)}
                      </li>
                    ))}
                  </ul>
                  {preview.errors.length > 20 && (
                    <small>{tr("Visar de första 20 felen.")}</small>
                  )}
                </div>
              </div>
            )}
            {preview.rows.length > 0 && (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      {[
                        "Produkt",
                        "Produktgrupp",
                        "Pris",
                        "Antal",
                        "Kategori",
                        "Maker",
                        "Tillverkningsmål",
                      ].map((label) => (
                        <th key={label}>{tr(label)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.slice(0, 30).map((row, i) => (
                      <tr key={i}>
                        <td>
                          <strong>{row.name}</strong>
                        </td>
                        <td>{row.group || "—"}</td>
                        <td>{money(row.priceCents, shop.currency, locale)}</td>
                        <td>{row.quantity}</td>
                        <td>{nameOf(shop.categories, row.categoryId)}</td>
                        <td>{nameOf(shop.makers, row.makerId)}</td>
                        <td>{row.goal ?? "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {preview.rows.length > 30 && (
              <p className="workspace-note">
                {tr(
                  "Förhandsgranskningen visar de första 30 produkterna. Alla giltiga rader importeras.",
                )}
              </p>
            )}
          </section>
        )}
        <ErrorText message={error} />
        <div className="form-actions">
          <Button variant="secondary" disabled={busy} onClick={onClose}>
            {tr("Avbryt")}
          </Button>
          <Button
            type="submit"
            icon={Upload}
            disabled={
              busy || !preview?.rows.length || preview.errors.length > 0
            }
          >
            {busy ? tr("Sparar…") : tr("Importera produkter")}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
