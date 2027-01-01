// Koordinaterna kommer från getBoundingClientRect(), dvs relativt webbläsarens synliga yta.
function distanceToRect(x, y, rect) {
  const dx = Math.max(rect.left - x, 0, x - rect.right);
  const dy = Math.max(rect.top - y, 0, y - rect.bottom);
  return dx * dx + dy * dy;
}

// Släpp på ett kort eller i ett mellanrum i rutnätet. Utanför brädet avbryts flytten.
export function widgetDropTarget(x, y, board, tiles) {
  if (distanceToRect(x, y, board) !== 0) return "";
  let nearest = "";
  let distance = Infinity;
  for (const { id, rect } of tiles) {
    const next = distanceToRect(x, y, rect);
    if (next < distance) {
      distance = next;
      nearest = id;
    }
  }
  return nearest;
}

// Scrolla automatiskt när pekaren närmar sig över- eller nederkanten.
export function widgetScrollAmount(y, viewportHeight) {
  const edge = Math.min(80, viewportHeight / 4);
  if (!edge || y < 0 || y > viewportHeight) return 0;
  if (y < edge) return -Math.ceil(18 * (1 - y / edge));
  if (y > viewportHeight - edge)
    return Math.ceil(18 * (1 - (viewportHeight - y) / edge));
  return 0;
}
