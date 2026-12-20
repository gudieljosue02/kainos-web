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
  /* only ?lab shows the picker: a clean link such as ?p=1&s=1 shows the
     chosen combination without it */
  const lab = q.has("lab") ? 1 : 0;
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

/*
 * Switching the section treatment changes how tall the sections are, so the
 * section under the nav and how far into it the reader was are kept and put
 * back once the new treatment has measured itself.
 */
let anchor: { id: string; frac: number; delta: number } | null = null;
function captureAnchor() {
  const nav = (document.querySelector(".nav") as HTMLElement | null)?.offsetHeight ?? 58;
  const secs = Array.from(document.querySelectorAll<HTMLElement>(".paper section[id]"));
  const sec = secs.find((el) => el.getBoundingClientRect().bottom > nav + 1);
  if (!sec) return;
  const r = sec.getBoundingClientRect();
  if (r.top > window.innerHeight) return;
  anchor = { id: sec.id, frac: r.top < nav ? (nav - r.top) / r.height : 0, delta: r.top };
}
export function restoreLabAnchor(): boolean {
  const a = anchor;
  anchor = null;
  const el = a && document.getElementById(a.id);
  if (!a || !el) return false;
  const nav = (document.querySelector(".nav") as HTMLElement | null)?.offsetHeight ?? 58;
  const top = el.getBoundingClientRect().top + window.scrollY;
  const y = a.frac > 0 ? top + a.frac * el.offsetHeight - nav : top - a.delta;
  window.scrollTo({ top: Math.max(0, Math.round(y)), behavior: "instant" });
  return true;
}

export function setLab(next: { p?: number; s?: number }) {
  if (next.s && next.s !== Number(getSnapshot().split(",")[1])) captureAnchor();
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
