"use client";

import { useSyncExternalStore } from "react";
import { PARTICLE_STYLES, SECTION_FX, setLab, useLab } from "@/lib/lab";

/* the panel can fold into a small pill so it never sits on the art being judged;
   the choice lasts for the browser tab */
const KEY = "kainos-lab-folded";
const folds = new Set<() => void>();
let folded: boolean | null = null;
function readFolded() {
  if (folded === null) {
    try {
      folded = window.sessionStorage.getItem(KEY) === "1";
    } catch {
      folded = false;
    }
  }
  return folded;
}
function setFolded(v: boolean) {
  folded = v;
  try {
    window.sessionStorage.setItem(KEY, v ? "1" : "0");
  } catch {
    /* storage can be blocked; the panel still folds for this page view */
  }
  folds.forEach((fn) => fn());
}
function subscribeFold(fn: () => void) {
  folds.add(fn);
  return () => folds.delete(fn);
}

export function LabPanel() {
  const { p, s, lab } = useLab();
  const isFolded = useSyncExternalStore(subscribeFold, readFolded, () => false);
  if (!lab) return null;
  if (isFolded) {
    const pn = PARTICLE_STYLES.find((o) => o.id === p)?.name;
    const sn = SECTION_FX.find((o) => o.id === s)?.name;
    return (
      <button type="button" className="lab lab-pill" aria-expanded="false" onClick={() => setFolded(false)}>
        <span className="lab-pill-k">Variantes</span>
        <span className="lab-pill-v">
          {pn}, {sn}
        </span>
      </button>
    );
  }
  return (
    <div className="lab" role="group" aria-label="Variantes de diseño">
      <div className="lab-row">
        <span>Partículas</span>
        {PARTICLE_STYLES.map((o) => (
          <button key={o.id} type="button" aria-pressed={p === o.id} onClick={() => setLab({ p: o.id })}>
            {o.name}
          </button>
        ))}
      </div>
      <div className="lab-row">
        <span>Secciones</span>
        {SECTION_FX.map((o) => (
          <button key={o.id} type="button" aria-pressed={s === o.id} onClick={() => setLab({ s: o.id })}>
            {o.name}
          </button>
        ))}
      </div>
      <button type="button" className="lab-fold" aria-expanded="true" aria-label="Ocultar el panel de variantes" onClick={() => setFolded(true)}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <path d="M4 6.5 8 10l4-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
}
