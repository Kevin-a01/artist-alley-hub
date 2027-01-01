import { useEffect, useRef, useState } from "react";
import { widgetDropTarget, widgetScrollAmount } from "./widgetDragGeometry.js";

// Pointer Events fungerar för mus, penna och touch. Ref håller den aktiva
// pekaren synkron även när React inte hunnit uppdatera sin förhandsvisning.
export default function useWidgetDrag(enabled, onMove) {
  const boardRef = useRef(null);
  const sessionRef = useRef(null);
  const frameRef = useRef(0);
  const [drag, setDrag] = useState(null);

  function targetAt(x, y) {
    const board = boardRef.current;
    if (!board) return "";
    const tiles = Array.from(
      board.querySelectorAll(":scope > [data-widget-id]"),
      (tile) => ({
        id: tile.dataset.widgetId,
        rect: tile.getBoundingClientRect(),
      }),
    );
    return widgetDropTarget(x, y, board.getBoundingClientRect(), tiles);
  }

  function draw() {
    const session = sessionRef.current;
    if (!session?.active) return;
    const { id, x, y, offsetX, offsetY, width, height } = session;
    const next = {
      id,
      x: x - offsetX,
      y: y - offsetY,
      width,
      height,
      target: targetAt(x, y),
    };
    setDrag((previous) =>
      previous && Object.keys(next).every((key) => previous[key] === next[key])
        ? previous
        : next,
    );
  }

  function tick() {
    const session = sessionRef.current;
    if (!session?.active) return;
    // Rutnätet kan bli långt. Trigga scroll även om pekaren hålls stilla.
    const board = boardRef.current?.getBoundingClientRect();
    if (board && session.x >= board.left && session.x <= board.right) {
      const amount = widgetScrollAmount(session.y, window.innerHeight);
      if (amount) window.scrollBy(0, amount);
    }
    draw();
    frameRef.current = requestAnimationFrame(tick);
  }

  function stop() {
    const session = sessionRef.current;
    sessionRef.current = null;
    cancelAnimationFrame(frameRef.current);
    frameRef.current = 0;
    const board = boardRef.current;
    if (session && board?.hasPointerCapture(session.pointerId))
      board.releasePointerCapture(session.pointerId);
    setDrag(null);
  }

  useEffect(() => {
    if (!enabled) return;
    function escape(event) {
      if (event.key === "Escape" && sessionRef.current) stop();
    }
    window.addEventListener("keydown", escape);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("keydown", escape);
      window.removeEventListener("blur", stop);
      stop();
    };
  }, [enabled]);

  function onPointerDown(event) {
    if (
      !enabled ||
      sessionRef.current ||
      !event.isPrimary ||
      event.button !== 0
    )
      return;
    const tile = event.target.closest("[data-widget-id]");
    if (!tile || tile.parentElement !== boardRef.current) return;
    // Knappar och storleksmeny ska fungera som vanligt. På touch används rubriken
    // som greppyta så att man fortfarande kan scrolla genom att dra över innehållet.
    if (event.target.closest("button, select, input, textarea, label, a"))
      return;
    if (
      event.pointerType === "touch" &&
      !event.target.closest(".widget-controls-title")
    )
      return;
    const { left, top, width, height } = tile.getBoundingClientRect();
    sessionRef.current = {
      id: tile.dataset.widgetId,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      x: event.clientX,
      y: event.clientY,
      offsetX: event.clientX - left,
      offsetY: event.clientY - top,
      width,
      height,
      active: false,
    };
    // Brädet får fortsatt alla pekarhändelser även när pekaren hamnar utanför kortet.
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    const session = sessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    session.x = event.clientX;
    session.y = event.clientY;
    if (!session.active) {
      // Små rörelser vid ett vanligt klick ska inte flytta något.
      if (
        Math.hypot(session.x - session.startX, session.y - session.startY) < 5
      )
        return;
      session.active = true;
      tick();
    }
  }

  function onPointerUp(event) {
    const session = sessionRef.current;
    if (!session || session.pointerId !== event.pointerId) return;
    const target = session.active ? targetAt(event.clientX, event.clientY) : "";
    if (target && target !== session.id) onMove(session.id, target);
    stop();
  }

  function onPointerCancel(event) {
    if (sessionRef.current?.pointerId === event.pointerId) stop();
  }

  return {
    boardRef,
    drag,
    cancelDrag: stop,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
    },
  };
}
