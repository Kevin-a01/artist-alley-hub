import { test } from "node:test";
import assert from "node:assert/strict";
import {
  widgetDropTarget,
  widgetScrollAmount,
} from "../client/src/hooks/widgetDragGeometry.js";
import { defaultDashboardLayout, moveWidget } from "../shared/dashboard.js";

const rect = (left, top, right, bottom) => ({ left, top, right, bottom });
const board = rect(100, 100, 700, 500);
const tiles = [
  { id: "inventory", rect: rect(100, 100, 390, 290) },
  { id: "sales", rect: rect(410, 100, 700, 290) },
  { id: "history", rect: rect(100, 310, 700, 500) },
];

test("Widgets kan flyttas vågrätt, lodrätt och genom mellanrum i rutnätet", () => {
  assert.equal(widgetDropTarget(500, 140, board, tiles), "sales");
  assert.equal(widgetDropTarget(200, 400, board, tiles), "history");
  assert.equal(widgetDropTarget(406, 140, board, tiles), "sales");
  assert.equal(widgetDropTarget(200, 308, board, tiles), "history");
  assert.equal(widgetDropTarget(200, 140, board, tiles), "inventory");
  assert.equal(widgetDropTarget(200, 140, board, []), "");
  // Drag använder samma sparbara ordning som pilknapparna.
  const layout = defaultDashboardLayout();
  const target = widgetDropTarget(500, 140, board, tiles);
  const moved = moveWidget(layout, "inventory", target);
  assert.equal(
    moved.findIndex((item) => item.id === "inventory"),
    layout.findIndex((item) => item.id === "sales"),
  );
  assert.equal(
    moved.find((item) => item.id === "inventory").size,
    layout[0].size,
  );
});

test("Släpp utanför brädet väljer inget mål, även efter scroll", () => {
  assert.equal(widgetDropTarget(99, 150, board, tiles), "");
  assert.equal(widgetDropTarget(701, 150, board, tiles), "");
  assert.equal(widgetDropTarget(200, 99, board, tiles), "");
  assert.equal(widgetDropTarget(200, 501, board, tiles), "");
  const shifted = tiles.map(({ id, rect }) => ({
    id,
    rect: { ...rect, top: rect.top - 200, bottom: rect.bottom - 200 },
  }));
  assert.equal(
    widgetDropTarget(200, 200, rect(100, -100, 700, 300), shifted),
    "history",
  );
});

test("Drag nära skärmens kanter scrollar i rätt riktning", () => {
  assert.ok(widgetScrollAmount(10, 800) < 0);
  assert.ok(widgetScrollAmount(790, 800) > 0);
  assert.equal(widgetScrollAmount(400, 800), 0);
  assert.equal(widgetScrollAmount(-5, 800), 0);
  assert.equal(widgetScrollAmount(801, 800), 0);
  assert.ok(widgetScrollAmount(1, 800) < widgetScrollAmount(60, 800));
  assert.equal(widgetScrollAmount(100, 200), 0);
});
