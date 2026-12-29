"use client";

import { useEffect, useRef, type PointerEvent } from "react";

export function usePillGlide(active: string) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = ref.current;
    if (!bar) return;
    const update = () => {
      const selected = bar.querySelector<HTMLElement>('[aria-selected="true"], [aria-pressed="true"]');
      if (!selected) return;
      bar.style.setProperty("--pill-x", selected.offsetLeft + "px");
      bar.style.setProperty("--pill-y", selected.offsetTop + "px");
      bar.style.setProperty("--pill-w", selected.offsetWidth + "px");
      bar.style.setProperty("--pill-h", selected.offsetHeight + "px");
      bar.dataset.pillReady = "true";
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(bar);
    for (const child of Array.from(bar.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [active]);
  return ref;
}

function allowsPointerMotion(event: PointerEvent<HTMLElement>) {
  return event.pointerType === "mouse" && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function magneticMove(event: PointerEvent<HTMLElement>) {
  if (!allowsPointerMotion(event)) return;
  const el = event.currentTarget;
  const box = el.getBoundingClientRect();
  el.style.setProperty("--mag-x", Math.max(-5, Math.min(5, (event.clientX - box.left - box.width / 2) * .12)) + "px");
  el.style.setProperty("--mag-y", Math.max(-4, Math.min(4, (event.clientY - box.top - box.height / 2) * .16)) + "px");
}

export function resetMagnet(event: PointerEvent<HTMLElement>) {
  event.currentTarget.style.setProperty("--mag-x", "0px");
  event.currentTarget.style.setProperty("--mag-y", "0px");
}

const previous = new WeakMap<HTMLElement, { x: number; y: number; t: number }>();

export function velocityTilt(event: PointerEvent<HTMLElement>) {
  if (!allowsPointerMotion(event)) return;
  const el = event.currentTarget;
  const last = previous.get(el);
  const now = performance.now();
  const dt = last ? Math.max(12, now - last.t) : 16;
  const dx = last ? (event.clientX - last.x) / dt : 0;
  const dy = last ? (event.clientY - last.y) / dt : 0;
  previous.set(el, {x: event.clientX, y: event.clientY, t: now});
  const box = el.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - .5;
  const y = (event.clientY - box.top) / box.height - .5;
  el.style.setProperty("--tilt-x", Math.max(-5, Math.min(5, -y * 5 - dy * 1.5)) + "deg");
  el.style.setProperty("--tilt-y", Math.max(-5, Math.min(5, x * 5 + dx * 1.5)) + "deg");
}

export function resetTilt(event: PointerEvent<HTMLElement>) {
  previous.delete(event.currentTarget);
  event.currentTarget.style.setProperty("--tilt-x", "0deg");
  event.currentTarget.style.setProperty("--tilt-y", "0deg");
}
