import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  EyeOff,
  GripVertical,
  LayoutGrid,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { Button, Empty, ErrorText, Panel } from "./UI";
import { useTranslation } from "../i18n";
import {
  dashboardOptions,
  defaultDashboard,
} from "../../../shared/workspace.js";
import {
  availableWidgets,
  dashboardDraft,
  dashboardSizeOptions,
  defaultDashboardLayout,
  moveWidget,
  visibleWidgets,
  widgetSizes,
} from "../../../shared/dashboard.js";

// Redigeringen sker i en lokal kopia. Servern uppdateras först när användaren sparar.
export default function DashboardLayout({
  shop,
  mutate,
  navigate,
  widgets,
  heading,
  actions,
}) {
  const { t: tr } = useTranslation();
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [dragged, setDragged] = useState("");
  const [dropTarget, setDropTarget] = useState("");
  const editing = draft !== null;
  const owner = shop.role === "owner";
  const preferences = draft ?? dashboardDraft(shop);
  const available = availableWidgets(shop);
  const visible = visibleWidgets(shop, preferences);
  const hidden = available.filter(([id]) => !preferences.dashboard[id]);
  const label = (id) =>
    tr(dashboardOptions.find(([key]) => key === id)?.[1] ?? id);

  function startEditing() {
    setDraft(dashboardDraft(shop));
    setError("");
    setSaved(false);
  }
  function changeVisibility(id, value) {
    setDraft(
      (previous) =>
        previous && {
          ...previous,
          dashboard: { ...previous.dashboard, [id]: value },
        },
    );
  }
  function changeSize(id, size) {
    if (!widgetSizes(id).includes(size)) return;
    setDraft(
      (previous) =>
        previous && {
          ...previous,
          dashboardLayout: previous.dashboardLayout.map((item) =>
            item.id === id ? { ...item, size } : item,
          ),
        },
    );
  }
  function changeOrder(id, targetId) {
    setDraft(
      (previous) =>
        previous && {
          ...previous,
          dashboardLayout: moveWidget(previous.dashboardLayout, id, targetId),
        },
    );
  }
  function reset() {
    setDraft({
      dashboard: defaultDashboard(),
      dashboardLayout: defaultDashboardLayout(),
    });
    setError("");
  }
  function cancel() {
    setDraft(null);
    setError("");
    setDragged("");
    setDropTarget("");
  }
  async function save() {
    if (!draft || busy) return;
    setBusy(true);
    setError("");
    try {
      await mutate("/dashboard", "PATCH", draft);
      setDraft(null);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="page-heading">
        {heading}
        <div className="dashboard-heading-actions">
          {!editing && actions}
          {owner && !editing && (
            <Button variant="secondary" icon={Pencil} onClick={startEditing}>
              {tr("Redigera widgets")}
            </Button>
          )}
        </div>
      </div>
      {saved && (
        <p className="dashboard-layout-status" role="status">
          <Check size={16} /> {tr("Widgetlayouten har sparats.")}
        </p>
      )}
      {editing && (
        <section className="widget-editor" aria-label={tr("Redigera widgets")}>
          <div className="widget-editor-head">
            <div className="widget-editor-intro">
              <span className="widget-editor-icon">
                <LayoutGrid size={24} />
              </span>
              <div>
                <h2>{tr("Anpassa din överblick")}</h2>
                <p>
                  {tr(
                    "Dra korten i önskad ordning eller använd pilarna. Ändra bredd eller dölj kort du inte behöver.",
                  )}
                </p>
              </div>
            </div>
            <div className="widget-editor-actions">
              <Button
                variant="secondary"
                icon={RotateCcw}
                onClick={reset}
                disabled={busy}
              >
                {tr("Återställ standard")}
              </Button>
              <Button
                variant="secondary"
                icon={X}
                onClick={cancel}
                disabled={busy}
              >
                {tr("Avbryt")}
              </Button>
              <Button icon={Check} onClick={save} disabled={busy}>
                {busy ? tr("Sparar…") : tr("Spara layout")}
              </Button>
            </div>
          </div>
          {hidden.length > 0 && (
            <div className="hidden-widgets">
              <strong>{tr("Lägg till widgets")}</strong>
              <div className="hidden-widget-list">
                {hidden.map(([id]) => (
                  <Button
                    key={id}
                    variant="secondary"
                    icon={Plus}
                    onClick={() => changeVisibility(id, true)}
                    disabled={busy}
                  >
                    {label(id)}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {available.length === 0 && (
            <div className="hidden-widgets">
              <p>
                {tr(
                  "Aktivera en funktion i Inställningar för att få fler widgets.",
                )}
              </p>
              <Button
                variant="secondary"
                onClick={() => navigate("settings")}
                disabled={busy}
              >
                {tr("Inställningar")}
              </Button>
            </div>
          )}
          <ErrorText message={error} />
        </section>
      )}
      {!visible.length && (
        <Panel>
          <Empty
            icon={LayoutGrid}
            title={tr("Din överblick är tom")}
            detail={
              editing
                ? tr("Lägg till widgets från listan ovan.")
                : owner
                  ? tr(
                      "Välj vilka widgets du vill se. Avstängda funktioner aktiveras i Inställningar.",
                    )
                  : tr("Butiksägaren kan välja vilka kort som ska visas.")
            }
            action={
              !editing &&
              owner && (
                <Button icon={Plus} onClick={startEditing}>
                  {tr("Redigera widgets")}
                </Button>
              )
            }
          />
        </Panel>
      )}
      <div
        className={"widget-board" + (editing ? " editing" : "")}
        aria-label={tr("Widgets")}
      >
        {visible.map(({ id, size }, index) => (
          <div
            key={id}
            data-widget-id={id}
            data-size={size}
            className={
              "widget-tile" +
              (dragged === id ? " widget-dragged" : "") +
              (dropTarget === id ? " widget-drop-target" : "")
            }
            onDragOver={
              editing
                ? (e) => {
                    if (!dragged || busy || dragged === id) return;
                    e.preventDefault();
                    e.dataTransfer.dropEffect = "move";
                    setDropTarget(id);
                  }
                : undefined
            }
            onDragLeave={
              editing
                ? (e) => {
                    if (
                      !(e.relatedTarget instanceof Node) ||
                      !e.currentTarget.contains(e.relatedTarget)
                    )
                      setDropTarget((previous) =>
                        previous === id ? "" : previous,
                      );
                  }
                : undefined
            }
            onDrop={
              editing
                ? (e) => {
                    e.preventDefault();
                    if (dragged && !busy) changeOrder(dragged, id);
                    setDragged("");
                    setDropTarget("");
                  }
                : undefined
            }
          >
            {editing && (
              <div className="widget-controls">
                <div className="widget-controls-title">
                  <span
                    className="widget-drag-handle"
                    draggable={!busy}
                    title={tr("Dra för att flytta widget")}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", id);
                      setDragged(id);
                    }}
                    onDragEnd={() => {
                      setDragged("");
                      setDropTarget("");
                    }}
                  >
                    <GripVertical size={18} />
                  </span>
                  <strong>{label(id)}</strong>
                  <Button
                    variant="icon"
                    aria-label={tr("Dölj widget") + ": " + label(id)}
                    title={tr("Dölj widget")}
                    onClick={() => changeVisibility(id, false)}
                    disabled={busy}
                  >
                    <EyeOff size={17} />
                  </Button>
                </div>
                <div className="widget-controls-actions">
                  <div className="widget-move-buttons">
                    <Button
                      variant="secondary"
                      title={tr("Flytta tidigare")}
                      aria-label={tr("Flytta tidigare") + ": " + label(id)}
                      onClick={() => changeOrder(id, visible[index - 1].id)}
                      disabled={busy || index === 0}
                    >
                      <ArrowUp size={16} />
                    </Button>
                    <Button
                      variant="secondary"
                      title={tr("Flytta senare")}
                      aria-label={tr("Flytta senare") + ": " + label(id)}
                      onClick={() => changeOrder(id, visible[index + 1].id)}
                      disabled={busy || index === visible.length - 1}
                    >
                      <ArrowDown size={16} />
                    </Button>
                  </div>
                  <label className="widget-size">
                    <span className="sr-only">
                      {tr("Storlek")} – {label(id)}
                    </span>
                    <select
                      value={size}
                      disabled={busy}
                      onChange={(e) => changeSize(id, e.target.value)}
                    >
                      {dashboardSizeOptions
                        .filter(([value]) => widgetSizes(id).includes(value))
                        .map(([value, name]) => (
                          <option key={value} value={value}>
                            {tr(name)}
                          </option>
                        ))}
                    </select>
                  </label>
                </div>
              </div>
            )}
            {/* Under redigering visas riktiga kort, men deras navigering och andra åtgärder är pausade. */}
            <div className="widget-content" inert={editing || undefined}>
              {widgets[id]}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
