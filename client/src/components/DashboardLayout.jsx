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
import useWidgetDrag from "../hooks/useWidgetDrag";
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
  const { boardRef, drag, cancelDrag, pointerHandlers } = useWidgetDrag(
    editing && !busy,
    changeOrder,
  );

  function reset() {
    cancelDrag();
    setDraft({
      dashboard: defaultDashboard(),
      dashboardLayout: defaultDashboardLayout(),
    });
    setError("");
  }
  function cancel() {
    setDraft(null);
    setError("");
    cancelDrag();
  }
  async function save() {
    if (!draft || busy) return;
    cancelDrag();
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
                    "Dra ett kort dit du vill ha det och släpp. På mobil drar du i rubriken. Du kan också använda pilarna.",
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
        ref={boardRef}
        className={
          "widget-board" +
          (editing ? " editing" : "") +
          (drag ? " dragging" : "")
        }
        aria-label={tr("Widgets")}
        {...pointerHandlers}
        onDragStart={editing ? (event) => event.preventDefault() : undefined}
      >
        {visible.map(({ id, size }, index) => {
          const lifted = drag?.id === id;
          const destination = drag?.target === id && !lifted;
          return (
            <div
              key={id}
              data-widget-id={id}
              data-size={size}
              className={
                "widget-tile" +
                (lifted ? " widget-dragged" : "") +
                (destination ? " widget-drop-target" : "")
              }
              style={lifted ? { minHeight: drag.height } : undefined}
            >
              {/* Kortet lyfts visuellt, men platsen i rutnätet behålls tills användaren släpper. */}
              <div
                className="widget-surface"
                style={
                  lifted
                    ? {
                        width: drag.width,
                        height: drag.height,
                        transform: `translate3d(${drag.x}px, ${drag.y}px, 0)`,
                      }
                    : undefined
                }
              >
                {editing && (
                  <div className="widget-controls">
                    <div className="widget-controls-title">
                      <span
                        className="widget-drag-handle"
                        title={tr("Dra för att flytta widget")}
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
                            .filter(([value]) =>
                              widgetSizes(id).includes(value),
                            )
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
            </div>
          );
        })}
      </div>
    </>
  );
}
