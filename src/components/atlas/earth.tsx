"use client";

import { useEffect, useRef, type RefObject } from "react";
import { createSurface } from "@/lib/map/atlas-surface";
import {
  paintOverlay,
  paintStars,
  type Hit,
  type Boundaries,
} from "@/lib/map/atlas-overlay";
import {
  frameFor,
  clamp,
  homeCamera,
  rad,
  unproject,
  wrap,
  type Camera,
  type Location,
} from "@/lib/map/atlas-projection";
import type { Medium, Pin } from "@/lib/map/atlas-records";
import type { FlowScene } from "@/lib/map/transport";
import { makeFlowPainter } from "@/lib/map/transport-paint";

export type GlobeActions = {
  center(): Camera;
  fly(place: Location, zoom?: number): void;
  zoom(factor: number): void;
  home(): void;
};
type Props = {
  scene: FlowScene | null;
  facilityView: boolean;
  onLocal: (local: boolean) => void;
  pinpoint: boolean;
  control: RefObject<GlobeActions | null>;
  night: boolean;
  pins: Pin[];
  medium: Medium;
  selected: Pin | null;
  focus: Location | null;
  radius: number;
  onSelect: (pin: Pin) => void;
  onHover: (hit: Hit | null) => void;
  onBackground: (location: Location | null) => void;
};

export function Earth(props: Props) {
  const container = useRef<HTMLDivElement>(null);
  const coords = useRef<HTMLDivElement>(null);
  const options = useRef(props);
  const draw = useRef<() => void>(() => {});
  const { control: controlRef } = props;
  useEffect(() => {
    options.current = props;
  });
  useEffect(() => {
    draw.current();
  }, [
    props.night,
    props.pins,
    props.selected,
    props.focus,
    props.radius,
    props.medium,
    props.facilityView,
    props.scene,
  ]);
  useEffect(() => {
    const root = container.current!;
    const [stars, canvas, flow, overlay] = Array.from(
      root.querySelectorAll("canvas"),
    );
    let width = root.clientWidth,
      height = root.clientHeight;
    let current = { ...homeCamera };
    let local = false;
    let frame = frameFor(current, width, height);
    let lines: Boundaries = [];
    let hits: Hit[] = [],
      hovered: Hit | null = null;
    let anim = 0,
      refresh = 0,
      disposed = false;
    let target: Camera | null = null;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    let painter: ReturnType<typeof makeFlowPainter> = null;
    let ticker = 0,
      lastPaint = 0,
      elapsed = 0;
    function tickFlow(now: number) {
      ticker = 0;
      if (
        !painter ||
        disposed ||
        options.current.scene?.paused ||
        document.hidden
      )
        return;
      if (now - lastPaint >= 38) {
        elapsed += Math.min(80, now - lastPaint);
        lastPaint = now;
        painter(elapsed);
      }
      ticker = requestAnimationFrame(tickFlow);
    }
    function scheduleFlow() {
      if (
        painter &&
        !ticker &&
        !document.hidden &&
        !options.current.scene?.paused
      )
        ticker = requestAnimationFrame(tickFlow);
    }
    document.addEventListener("visibilitychange", scheduleFlow);
    const surface = createSurface(canvas, queue);
    const format = (v: number, neg: string, pos: string) =>
      Math.abs(v).toFixed(2) + "° " + (v < 0 ? neg : pos);
    function updatePosition(place: Location) {
      if (coords.current)
        coords.current.textContent =
          format(place.lat, "S", "N") + "   " + format(place.lng, "W", "E");
    }
    function paint() {
      if (disposed) return;
      frame = frameFor(current, width, height);
      if (local !== frame.zoom >= 6) {
        local = frame.zoom >= 6;
        options.current.onLocal(local);
      }
      surface.render(frame, options.current.night);
      painter = makeFlowPainter(
        flow,
        frame,
        options.current.scene,
        options.current.focus,
      );
      painter?.(elapsed);
      scheduleFlow();
      paintPins();
      updatePosition(current);
    }
    function paintPins() {
      hits = paintOverlay(
        overlay,
        frame,
        lines,
        options.current.pins,
        options.current.selected,
        hovered?.pin ?? null,
        options.current.focus,
        options.current.radius,
        options.current.medium,
        options.current.scene,
      );
      overlay.dataset.visible = String(hits.length);
      overlay.dataset.resolution = options.current.facilityView
        ? "facility"
        : "county";
    }
    function queue() {
      if (refresh || disposed) return;
      refresh = requestAnimationFrame(() => {
        refresh = 0;
        paint();
      });
    }
    function hover(hit: Hit | null) {
      if (hit?.pin === hovered?.pin) return;
      hovered = hit;
      options.current.onHover(hit);
      root.style.cursor = options.current.pinpoint
        ? "crosshair"
        : hit
          ? "pointer"
          : "grab";
      paintPins();
    }
    draw.current = () => {
      hover(null);
      queue();
    };
    fetch("/textures/atlas-lines.json")
      .then((response) => response.json())
      .then((data) => {
        if (!disposed) {
          lines = data;
          queue();
        }
      })
      .catch(() => {
        /* The imagery and evidence remain available without boundaries. */
      });
    const observer = new ResizeObserver(() => {
      width = root.clientWidth;
      height = root.clientHeight;
      paintStars(stars, width, height);
      hover(null);
      queue();
    });
    observer.observe(root);
    function stop() {
      cancelAnimationFrame(anim);
      target = null;
    }
    function move(to: Camera, duration: number) {
      stop();
      hover(null);
      const from = current;
      const next = {
        lng: wrap(to.lng),
        lat: clamp(to.lat, -89.8, 89.8),
        zoom: clamp(to.zoom, 0.47, 1300),
      };
      target = next;
      const start = performance.now();
      const delta = wrap(next.lng - from.lng);
      const excursion = Math.min(
        1,
        Math.hypot(delta, next.lat - from.lat) / 48,
      );
      const zoomOut =
        duration > 400
          ? Math.max(0, Math.log(Math.min(from.zoom, next.zoom))) * excursion
          : 0;
      function tick(now: number) {
        const t = reduce.matches ? 1 : clamp((now - start) / duration, 0, 1);
        const s = duration > 400 ? t * t * (3 - 2 * t) : 1 - (1 - t) ** 3;
        current = {
          lng: wrap(from.lng + delta * s),
          lat: from.lat + (next.lat - from.lat) * s,
          zoom:
            from.zoom *
            Math.exp(
              Math.log(next.zoom / from.zoom) * s -
                zoomOut * Math.sin(Math.PI * s),
            ),
        };
        paint();
        if (t < 1) anim = requestAnimationFrame(tick);
        else target = null;
      }
      anim = requestAnimationFrame(tick);
    }
    const zoom = (factor: number) =>
      move({ ...current, zoom: (target || current).zoom * factor }, 240);
    const home = () => move(homeCamera, 800);
    controlRef.current = {
      center: () => ({ ...current }),
      home,
      zoom,
      fly: (place, level = 2.5) => move({ ...place, zoom: level }, 780),
    };

    const fingers = new Map<number, { x: number; y: number }>();
    let clickTimer: ReturnType<typeof setTimeout> | undefined;
    let dragging = false,
      origin = { x: 0, y: 0 };
    function position(e: MouseEvent) {
      const r = root.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    function pick(x: number, y: number, radius: number) {
      if (options.current.pinpoint) return null;
      let best: Hit | null = null;
      for (const hit of hits) {
        if (hit.region) {
          const ctx = overlay.getContext("2d");
          if (ctx) {
            ctx.save();
            ctx.resetTransform();
            const inside = ctx.isPointInPath(hit.region, x, y);
            ctx.restore();
            if (inside) return hit;
          }
          continue;
        }
        const box = hit.label;
        if (
          box &&
          x >= box.x &&
          x <= box.x + box.w &&
          y >= box.y &&
          y <= box.y + box.h
        )
          return hit;
        const distance = Math.hypot(hit.x - x, hit.y - y);
        if (
          hit.pin.area &&
          (distance > (frame.compact ? 13 : 10) ||
            (best && !best.pin.area && radius < 8))
        )
          continue;
        if (distance < radius) {
          radius = distance;
          best = hit;
        }
      }
      return best;
    }
    function wheel(e: WheelEvent) {
      e.preventDefault();
      const { x, y } = position(e);
      const anchor = unproject(frame, x, y);
      const factor = Math.exp(
        -clamp(e.deltaY * (e.deltaMode === 1 ? 0.044 : 0.00165), -0.48, 0.48),
      );
      const to = {
        ...current,
        zoom: clamp((target || current).zoom * factor, 0.47, 1300),
      };
      if (anchor && (factor > 1 || to.zoom > 1)) {
        const point = unproject(frameFor(to, width, height), x, y);
        if (point) {
          to.lng += wrap(anchor.lng - point.lng);
          to.lat += anchor.lat - point.lat;
        }
      }
      move(to, 145);
    }
    function down(e: PointerEvent) {
      if (e.button !== 0) return;
      clearTimeout(clickTimer);
      stop();
      hover(null);
      root.setPointerCapture(e.pointerId);
      origin = position(e);
      fingers.set(e.pointerId, origin);
      dragging = fingers.size > 1;
      root.style.cursor = "grabbing";
    }
    function motion(e: PointerEvent) {
      const pos = position(e);
      const last = fingers.get(e.pointerId);
      if (!last) {
        if (e.pointerType === "touch" || target) return;
        hover(pick(pos.x, pos.y, 18));
        updatePosition(unproject(frame, pos.x, pos.y) || current);
        return;
      }
      if (!dragging && Math.hypot(pos.x - origin.x, pos.y - origin.y) < 4)
        return;
      dragging = true;
      const other = Array.from(fingers.entries()).find(
        ([id]) => id !== e.pointerId,
      )?.[1];
      const dist = (a: typeof last, b: typeof last) =>
        Math.hypot(a.x - b.x, a.y - b.y);
      const zoomFactor = other
        ? dist(pos, other) / Math.max(3, dist(last, other))
        : 1;
      const k = 1 / (rad * frame.scale * (other ? 2 : 1));
      current = {
        lat: clamp(current.lat + (pos.y - last.y) * k, -89.8, 89.8),
        lng: wrap(
          current.lng - ((pos.x - last.x) * k) / Math.max(0.14, frame.cos),
        ),
        zoom: clamp(current.zoom * zoomFactor, 0.47, 1300),
      };
      fingers.set(e.pointerId, pos);
      queue();
    }
    function up(e: PointerEvent) {
      if (!fingers.delete(e.pointerId)) return;
      if (!fingers.size) root.style.cursor = "grab";
      if (dragging || e.type !== "pointerup") return;
      const { x, y } = position(e);
      const pin = pick(x, y, e.pointerType === "touch" ? 26 : 18);
      if (pin) options.current.onSelect(pin.pin);
      else if (e.detail < 2) {
        const point = unproject(frame, x, y);
        clickTimer = setTimeout(() => options.current.onBackground(point), 260);
      }
    }
    const leave = () => {
      hover(null);
      updatePosition(current);
    };
    const dbl = (e: MouseEvent) => {
      clearTimeout(clickTimer);
      const { x, y } = position(e);
      if (pick(x, y, 18)) return;
      const center = unproject(frame, x, y);
      if (center) move({ ...center, zoom: current.zoom * 2 }, 340);
    };
    function key(e: KeyboardEvent) {
      const step = 80 / (frame.scale * rad);
      if (["+", "=", "-"].includes(e.key)) zoom(e.key === "-" ? 0.65 : 1.5);
      else if (e.key === "Home") home();
      else if (e.key === "Enter" && options.current.pinpoint)
        options.current.onBackground(current);
      else if (e.key === "Enter" && hits.length)
        options.current.onSelect(
          hits.reduce((best, h) =>
            Math.hypot(h.x - frame.cx, h.y - frame.cy) <
            Math.hypot(best.x - frame.cx, best.y - frame.cy)
              ? h
              : best,
          ).pin,
        );
      else if (e.key.startsWith("Arrow")) {
        const dx =
          Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft");
        const dy = Number(e.key === "ArrowUp") - Number(e.key === "ArrowDown");
        move(
          {
            ...current,
            lng: current.lng + (dx * step) / Math.max(0.15, frame.cos),
            lat: current.lat + dy * step,
          },
          210,
        );
      } else return;
      e.preventDefault();
    }
    root.addEventListener("pointerdown", down);
    root.addEventListener("pointermove", motion);
    root.addEventListener("pointerup", up);
    root.addEventListener("pointercancel", up);
    root.addEventListener("pointerleave", leave);
    root.addEventListener("dblclick", dbl);
    root.addEventListener("keydown", key);
    root.addEventListener("wheel", wheel, { passive: false });
    queue();
    return () => {
      disposed = true;
      stop();
      cancelAnimationFrame(refresh);
      cancelAnimationFrame(ticker);
      document.removeEventListener("visibilitychange", scheduleFlow);
      clearTimeout(clickTimer);
      root.removeEventListener("pointerdown", down);
      root.removeEventListener("pointermove", motion);
      root.removeEventListener("pointerup", up);
      root.removeEventListener("pointercancel", up);
      root.removeEventListener("pointerleave", leave);
      root.removeEventListener("dblclick", dbl);
      root.removeEventListener("keydown", key);
      root.removeEventListener("wheel", wheel);
      observer.disconnect();
      surface.dispose();
      controlRef.current = null;
    };
  }, [controlRef]);
  return (
    <>
      <div
        ref={container}
        className="earth-scene"
        role="application"
        tabIndex={0}
        aria-label="Interactive globe. Drag or use arrow keys to rotate, plus or minus to zoom, Enter to inspect the nearest visible marker, Home to return to the US."
      >
        <canvas aria-hidden="true" />
        <canvas aria-hidden="true" />
        <canvas aria-hidden="true" className="flow-canvas" />
        <canvas aria-hidden="true" />
      </div>
      <div className="earth-coordinates" ref={coords} />
    </>
  );
}
