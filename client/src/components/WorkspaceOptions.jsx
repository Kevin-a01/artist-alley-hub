import { useTranslation } from "../i18n";
import {
  Check,
  LayoutDashboard,
  Palette,
  Scissors,
  PenTool,
  Store,
} from "lucide-react";
import {
  templates,
  moduleOptions,
  dashboardOptions,
  toggleModule,
} from "../../../shared/workspace.js";
import { themeOptions } from "../utils";

const templateIcons = [Palette, Scissors, PenTool, Store];

export function TemplateChoices({ value, onChange }) {
  const { t: tr } = useTranslation();
  return (
    <div className="workspace-choices">
      {templates.map((template, i) => {
        const Icon = templateIcons[i];
        return (
          <button
            type="button"
            key={template.id}
            aria-pressed={value === template.id}
            className={
              "workspace-choice " + (value === template.id ? "chosen" : "")
            }
            onClick={() => onChange(template)}
          >
            <span className="workspace-choice-icon">
              <Icon size={22} />
            </span>
            <span>
              <strong>{tr(template.label)}</strong>
              <small>{tr(template.description)}</small>
            </span>
            {value === template.id && (
              <Check size={18} className="choice-check" />
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ModuleChoices({ modules, onChange }) {
  const { t: tr } = useTranslation();
  return (
    <div className="workspace-choices">
      {moduleOptions.map(([key, label, detail]) => (
        <label
          className={"workspace-choice " + (modules[key] ? "chosen" : "")}
          key={key}
        >
          <input
            type="checkbox"
            checked={modules[key]}
            onChange={(e) =>
              onChange(toggleModule(modules, key, e.target.checked))
            }
          />
          <span>
            <strong>{tr(label)}</strong>
            <small>{tr(detail)}</small>
          </span>
        </label>
      ))}
    </div>
  );
}

export function DashboardChoices({ modules, dashboard, onChange }) {
  const { t: tr } = useTranslation();
  return (
    <div className="workspace-choices">
      {dashboardOptions.map(([key, label, module]) => (
        <label
          className={
            "workspace-choice " + (!modules[module] ? "unavailable" : "")
          }
          key={key}
        >
          <input
            type="checkbox"
            checked={modules[module] && dashboard[key]}
            disabled={!modules[module]}
            onChange={(e) =>
              onChange({ ...dashboard, [key]: e.target.checked })
            }
          />
          <span>
            <strong>{tr(label)}</strong>
            {!modules[module] && <small>{tr("Aktivera modulen först")}</small>}
          </span>
        </label>
      ))}
    </div>
  );
}

// Samma temaväljare i onboarding och inställningar.
export function ThemeChoices({ value, onChange }) {
  const { t: tr } = useTranslation();
  return (
    <div className="workspace-themes">
      {themeOptions.map(([id, label]) => (
        <button
          type="button"
          key={id}
          aria-pressed={value === id}
          className={"workspace-theme " + (value === id ? "chosen" : "")}
          onClick={() => onChange(id)}
        >
          <div className="mini-workspace" data-theme={id} aria-hidden="true">
            <div className="mini-sidebar">
              <LayoutDashboard size={15} />
              <i />
              <i />
              <i />
            </div>
            <div className="mini-main">
              <i />
              <div>
                <b />
                <b />
              </div>
              <b />
            </div>
          </div>
          <span>
            {tr(label)}
            {value === id && <Check size={16} />}
          </span>
        </button>
      ))}
    </div>
  );
}
