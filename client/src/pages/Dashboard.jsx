import {
  moduleEnabled,
  widgetEnabled,
  dashboardOptions,
} from "../../../shared/workspace.js";
import {
  Archive,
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
  const show = (key) => widgetEnabled(shop, key);
  const primaryAction = [
    ["sales", "Ny försäljning"],
    ["commissions", "Commissions"],
    ["inventory", "Öppna Inventory"],
    ["calendar", "Planera event"],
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
            Hej, {user.name}! <span className="heading-sparkle">✳</span>
          </h1>
          <p>Här är din kreativa arbetsyta.</p>
        </div>
        {primaryAction ? (
          <Button icon={Plus} onClick={() => navigate(primaryAction[0])}>
            {primaryAction[1]}
          </Button>
        ) : (
          <Button onClick={() => navigate("settings")}>
            Anpassa arbetsytan
          </Button>
        )}
      </div>
      {!dashboardOptions.some(([key]) => show(key)) && (
        <Panel>
          <Empty
            icon={Sparkles}
            title="Din överblick är tom"
            detail={
              shop.role === "owner"
                ? "Aktivera funktioner och välj vilka kort som ska visas i Inställningar."
                : "Butiksägaren kan välja vilka kort som ska visas."
            }
            action={
              shop.role === "owner" && (
                <Button onClick={() => navigate("settings")}>
                  Anpassa överblick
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
            label="Lagervärde"
            value={money(inventoryValue(shop.inventory), shop.currency)}
            detail={count + " st i lager"}
          />
        )}
        {show("production") && (
          <Stat
            icon={Target}
            label="Kvar att tillverka"
            value={totalRemaining(shop.inventory) + " st"}
            detail={goals.length + " produkter med mål kvar"}
            tone="accent"
          />
        )}
        {show("sales") && (
          <Stat
            icon={ShoppingBag}
            label="Aktiv försäljning"
            value={money(salesValue(shop.sales), shop.currency)}
            detail={active?.name || "Ej arkiverad försäljning"}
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
              ) + " i beställningsvärde"
            }
          />
        )}
      </div>
      <div className="dashboard-grid workspace-dashboard-grid">
        {show("calendar") && (
          <section className="event-hero">
            <div className="event-hero-content">
              <span className="event-label">
                <CalendarDays size={16} /> Nästa event
              </span>
              {next ? (
                <>
                  <h2>{next.name}</h2>
                  <p>
                    <MapPin size={16} />
                    {next.location || "Plats inte angiven"}{" "}
                    <span className="dot-divider" /> {dateText(next.date)}
                  </p>
                  <Button
                    variant="hero"
                    icon={ArrowRight}
                    onClick={() => navigate("calendar")}
                  >
                    Planera inför eventet
                  </Button>
                </>
              ) : (
                <>
                  <h2>Vad händer härnäst?</h2>
                  <p>Planera nästa konvent i kalendern.</p>
                  <Button
                    variant="hero"
                    icon={Plus}
                    onClick={() => navigate("calendar")}
                  >
                    Lägg till event
                  </Button>
                </>
              )}
            </div>
            {next && (
              <div className="countdown">
                <Sparkles size={25} strokeWidth={1.3} />
                <strong>{dayDistance(next.date)}</strong>
                <span>
                  {dayDistance(next.date) === 1 ? "dag kvar" : "dagar kvar"}
                </span>
              </div>
            )}
          </section>
        )}
        {show("checklist") && (
          <Panel
            title="Checklista"
            icon={CheckCircle2}
            action={
              <TextLink onClick={() => navigate("calendar")}>Kalender</TextLink>
            }
          >
            {tasks.length ? (
              <>
                <div className="checklist-progress">
                  <strong>
                    {tasks.filter((t) => t.done).length} av {tasks.length} klara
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
                title="Inga uppgifter ännu"
                detail="Lägg till en packlista i kalendern."
              />
            )}
          </Panel>
        )}
        {show("production") && (
          <Panel
            title="Tillverkningsplan"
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
                title="Ingen tillverkning kvar"
                detail="Lägg till ett måltal på en lagerprodukt."
              />
            )}
          </Panel>
        )}
        {show("history") && (
          <Panel
            title="Senaste konvent"
            icon={Archive}
            action={
              <TextLink onClick={() => navigate("history")}>Historik</TextLink>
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
                        <small>{dateText(a.date)}</small>
                      </div>
                      <strong>{money(salesValue(a.sales), a.currency)}</strong>
                    </button>
                  ))}
                </div>
                <div className="panel-note">
                  Arkiverade intäkter är försäljningsvärde, inte vinst.
                </div>
              </>
            ) : (
              <Empty
                icon={Archive}
                title="Ingen historik ännu"
                detail="Arkivera försäljningen efter ett konvent."
              />
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
