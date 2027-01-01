import {
  collectSales,
  financeSummary,
  salesBreakdown,
} from "../../../shared/finance.js";
import { Breakdown } from "../components/FinanceUI";
import { useTranslation } from "../i18n";
import {
  moduleEnabled,
  widgetEnabled,
  dashboardOptions,
} from "../../../shared/workspace.js";
import {
  Archive,
  Wallet,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardPenLine,
  Coins,
  Package,
  Plus,
  ShoppingBag,
  Target,
  ArrowRight,
  MapPin,
  Sparkles,
} from "lucide-react";
import {
  Button,
  Empty,
  Panel,
  Stat,
  TextLink,
  ProductImage,
  Progress,
} from "../components/UI";
import {
  dateText,
  dayDistance,
  inventoryValue,
  money,
  nameOf,
  remaining,
  salesValue,
  today,
  totalRemaining,
} from "../utils";

export default function Dashboard({ shop, user, navigate, mutate }) {
  const { t: tr, locale } = useTranslation();
  const show = (key) => widgetEnabled(shop, key);
  const finance = financeSummary(shop);
  const topProducts = salesBreakdown(
    collectSales(shop),
    (row) => JSON.stringify([row.group, row.name]),
    (row) => (row.group ? row.group + " · " : "") + row.name,
  ).slice(0, 3);
  const primaryAction = [
    ["sales", tr("Ny försäljning")],
    ["commissions", "Commissions"],
    ["inventory", tr("Öppna Inventory")],
    ["calendar", tr("Planera event")],
    ["expenses", tr("Öppna ekonomi")],
    ["analytics", tr("Öppna statistik")],
  ].find(([key]) => moduleEnabled(shop, key));
  const upcoming = [...shop.events]
    .filter((e) => e.date >= today())
    .sort((a, b) => a.date.localeCompare(b.date));
  const next = upcoming[0],
    goals = shop.inventory
      .filter((p) => remaining(p) > 0)
      .sort((a, b) => remaining(b) - remaining(a));
  const commissions = shop.commissions.filter((c) => c.status !== "archived");
  const tasks = next ? shop.tasks.filter((t) => t.date === next.date) : [];
  const count = shop.inventory.reduce((sum, p) => sum + p.quantity, 0),
    active = shop.events.find((e) => e.id === shop.activeEventId);
  return (
    <>
      <div className="page-heading">
        <div>
          <p className="eyebrow">
            <span className="status-dot" /> {shop.name}
          </p>
          <h1>
            {tr("Hej, ")}
            {user.name}! <span className="heading-sparkle">✳</span>
          </h1>
          <p>{tr("Här är din kreativa arbetsyta.")}</p>
        </div>
        {primaryAction ? (
          <Button icon={Plus} onClick={() => navigate(primaryAction[0])}>
            {primaryAction[1]}
          </Button>
        ) : (
          <Button onClick={() => navigate("settings")}>
            {tr("Anpassa arbetsytan")}
          </Button>
        )}
      </div>
      {!dashboardOptions.some(([key]) => show(key)) && (
        <Panel>
          <Empty
            icon={Sparkles}
            title={tr("Din överblick är tom")}
            detail={
              shop.role === "owner"
                ? tr(
                    "Aktivera funktioner och välj vilka kort som ska visas i Inställningar.",
                  )
                : tr("Butiksägaren kan välja vilka kort som ska visas.")
            }
            action={
              shop.role === "owner" && (
                <Button onClick={() => navigate("settings")}>
                  {tr("Anpassa överblick")}
                </Button>
              )
            }
          />
        </Panel>
      )}
      <div className="stats-grid workspace-stats">
        {show("inventory") && (
          <Stat
            icon={Coins}
            label={tr("Lagervärde")}
            value={money(inventoryValue(shop.inventory), shop.currency, locale)}
            detail={count + tr(" st i lager")}
          />
        )}
        {show("production") && (
          <Stat
            icon={Target}
            label={tr("Kvar att tillverka")}
            value={totalRemaining(shop.inventory) + tr(" st")}
            detail={goals.length + tr(" produkter med mål kvar")}
            tone="accent"
          />
        )}
        {show("sales") && (
          <Stat
            icon={ShoppingBag}
            label={tr("Aktiv försäljning")}
            value={money(salesValue(shop.sales), shop.currency, locale)}
            detail={active?.name || tr("Ej arkiverad försäljning")}
          />
        )}
        {show("commissions") && (
          <Stat
            icon={ClipboardPenLine}
            label="Commissions"
            value={commissions.length}
            detail={
              money(
                commissions.reduce((s, c) => s + c.priceCents, 0),
                shop.currency,
                locale,
              ) + tr(" i beställningsvärde")
            }
          />
        )}
      </div>
      <div className="dashboard-grid workspace-dashboard-grid">
        {show("expenses") && (
          <Panel
            title={tr("Ekonomisk överblick")}
            icon={Wallet}
            action={
              <TextLink onClick={() => navigate("expenses")}>
                {tr("Ekonomi")}
              </TextLink>
            }
          >
            <div className="finance-dashboard-summary">
              <div>
                <small>{tr("Försäljningsvärde")}</small>
                <strong>{money(finance.revenue, shop.currency, locale)}</strong>
              </div>
              <div>
                <small>{tr("Registrerade utgifter")}</small>
                <strong>
                  {money(finance.expenses, shop.currency, locale)}
                </strong>
              </div>
              <div className={finance.result < 0 ? "finance-negative" : ""}>
                <small>{tr("Resultat efter utgifter")}</small>
                <strong>{money(finance.result, shop.currency, locale)}</strong>
              </div>
            </div>
            <p className="workspace-note">
              {tr("Resultatet visar registrerade belopp, inte bokförd vinst.")}
            </p>
          </Panel>
        )}
        {show("analytics") && (
          <Panel
            title={tr("Försäljningsstatistik")}
            icon={BarChart3}
            action={
              <TextLink onClick={() => navigate("analytics")}>
                {tr("Statistik")}
              </TextLink>
            }
          >
            <Breakdown
              currency={shop.currency}
              rows={topProducts.map((group) => ({
                ...group,
                amount: group.revenue,
                detail: group.quantity + tr(" sålda produkter"),
              }))}
              emptyLabel={tr("Inga försäljningar")}
            />
          </Panel>
        )}
        {show("calendar") && (
          <section className="event-hero">
            <div className="event-hero-content">
              <span className="event-label">
                <CalendarDays size={16} />
                {tr(" Nästa event")}
              </span>
              {next ? (
                <>
                  <h2>{next.name}</h2>
                  <p>
                    <MapPin size={16} />
                    {next.location || tr("Plats inte angiven")}{" "}
                    <span className="dot-divider" />{" "}
                    {dateText(next.date, locale)}
                  </p>
                  <Button
                    variant="hero"
                    icon={ArrowRight}
                    onClick={() => navigate("calendar")}
                  >
                    {tr("Planera inför eventet")}
                  </Button>
                </>
              ) : (
                <>
                  <h2>{tr("Vad händer härnäst?")}</h2>
                  <p>{tr("Planera nästa konvent i kalendern.")}</p>
                  <Button
                    variant="hero"
                    icon={Plus}
                    onClick={() => navigate("calendar")}
                  >
                    {tr("Lägg till event")}
                  </Button>
                </>
              )}
            </div>
            {next && (
              <div className="countdown">
                <Sparkles size={25} strokeWidth={1.3} />
                <strong>{dayDistance(next.date)}</strong>
                <span>
                  {dayDistance(next.date) === 1
                    ? tr("dag kvar")
                    : tr("dagar kvar")}
                </span>
              </div>
            )}
          </section>
        )}
        {show("checklist") && (
          <Panel
            title={tr("Checklista")}
            icon={CheckCircle2}
            action={
              <TextLink onClick={() => navigate("calendar")}>
                {tr("Kalender")}
              </TextLink>
            }
          >
            {tasks.length ? (
              <>
                <div className="checklist-progress">
                  <strong>
                    {tasks.filter((t) => t.done).length}
                    {tr(" av ")}
                    {tasks.length}
                    {tr(" klara")}
                  </strong>
                  <div className="progress-track">
                    <div
                      style={{
                        width:
                          (tasks.filter((t) => t.done).length / tasks.length) *
                            100 +
                          "%",
                      }}
                    />
                  </div>
                </div>
                <ul className="check-list">
                  {tasks.slice(0, 4).map((t) => (
                    <li key={t.id}>
                      <label>
                        <input
                          type="checkbox"
                          checked={t.done}
                          onChange={() =>
                            mutate("/tasks/" + t.id, "PATCH", {
                              done: !t.done,
                            }).catch(() => {})
                          }
                        />
                        <span className={t.done ? "completed" : ""}>
                          {t.name}
                        </span>
                      </label>
                      <small>{nameOf(shop.makers, t.makerId)}</small>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <Empty
                icon={CheckCircle2}
                title={tr("Inga uppgifter ännu")}
                detail={tr("Lägg till en packlista i kalendern.")}
              />
            )}
          </Panel>
        )}
        {show("production") && (
          <Panel
            title={tr("Tillverkningsplan")}
            icon={Target}
            action={
              <TextLink onClick={() => navigate("inventory")}>
                Inventory
              </TextLink>
            }
          >
            {goals.length ? (
              <div className="production-list">
                {goals.slice(0, 4).map((p) => (
                  <button
                    className="production-item"
                    key={p.id}
                    onClick={() => navigate("inventory")}
                  >
                    <ProductImage
                      product={p}
                      category={nameOf(shop.categories, p.categoryId)}
                      small
                    />
                    <div>
                      <strong>
                        {p.group ? p.group + " · " : ""}
                        {p.name}
                      </strong>
                      <small>{nameOf(shop.makers, p.makerId)}</small>
                      <Progress product={p} />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <Empty
                icon={Package}
                title={tr("Ingen tillverkning kvar")}
                detail={tr("Lägg till ett måltal på en lagerprodukt.")}
              />
            )}
          </Panel>
        )}
        {show("history") && (
          <Panel
            title={tr("Senaste konvent")}
            icon={Archive}
            action={
              <TextLink onClick={() => navigate("history")}>
                {tr("Historik")}
              </TextLink>
            }
          >
            {shop.archives.length ? (
              <>
                <div className="history-list">
                  {shop.archives.slice(0, 3).map((a) => (
                    <button key={a.id} onClick={() => navigate("history")}>
                      <div className="list-icon">
                        <Archive size={19} />
                      </div>
                      <div>
                        <strong>{a.name}</strong>
                        <small>{dateText(a.date, locale)}</small>
                      </div>
                      <strong>
                        {money(salesValue(a.sales), a.currency, locale)}
                      </strong>
                    </button>
                  ))}
                </div>
                <div className="panel-note">
                  {tr("Arkiverade intäkter är försäljningsvärde, inte vinst.")}
                </div>
              </>
            ) : (
              <Empty
                icon={Archive}
                title={tr("Ingen historik ännu")}
                detail={tr("Arkivera försäljningen efter ett konvent.")}
              />
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
