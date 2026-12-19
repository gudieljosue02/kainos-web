"use client";

import { useSyncExternalStore } from "react";

/*
 * Variant picker for reviewing styles on the preview. The choice lives in
 * the URL (?p=1..3 particle style, ?s=1..3 section scroll treatment) so a
 * link can be shared; ?lab shows the picker panel.
 */
export const PARTICLE_STYLES = [
  { id: 1, name: "Cinta" },
  { id: 2, name: "Polvo" },
  { id: 3, name: "Píxeles" },
] as const;
export const SECTION_FX = [
  { id: 1, name: "Apilar" },
  { id: 2, name: "Horizontal" },
  { id: 3, name: "Profundidad" },
] as const;

const DEFAULT = "1,1,0";
const listeners = new Set<() => void>();
let snap: string | null = null;

function pick(v: string | null) {
  const n = Number(v);
  return n === 1 || n === 2 || n === 3 ? n : 1;
}
function read(): string {
  const q = new URLSearchParams(window.location.search);
  const lab = q.has("lab") || q.has("p") || q.has("s") ? 1 : 0;
  return `${pick(q.get("p"))},${pick(q.get("s"))},${lab}`;
}
function getSnapshot() {
  if (snap === null) snap = read();
  return snap;
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setLab(next: { p?: number; s?: number }) {
  const url = new URL(window.location.href);
  if (next.p) url.searchParams.set("p", String(next.p));
  if (next.s) url.searchParams.set("s", String(next.s));
  url.searchParams.set("lab", "1");
  window.history.replaceState(null, "", url);
  snap = read();
  listeners.forEach((fn) => fn());
}

export function useLab() {
  const v = useSyncExternalStore(subscribe, getSnapshot, () => DEFAULT);
  const [p, s, lab] = v.split(",").map(Number);
  return { p, s, lab: lab === 1 };
}
