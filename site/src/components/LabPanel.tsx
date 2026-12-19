"use client";

import { PARTICLE_STYLES, SECTION_FX, setLab, useLab } from "@/lib/lab";

export function LabPanel() {
  const { p, s, lab } = useLab();
  if (!lab) return null;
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
    </div>
  );
}
