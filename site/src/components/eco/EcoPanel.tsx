"use client";

import { useEffect, useRef } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { mountEco } from "./eco";

export function EcoPanel() {
  const { t } = useLocale();
  const ref = useRef<HTMLDivElement>(null);
  const e = t.alethia.eco;
  const c = e.chrome;

  useEffect(() => {
    if (!ref.current) return;
    return mountEco(ref.current, { sim: c.sim, freq: c.freq, gain: c.gain, depth: c.depth, frozen: c.frozen, fluid: c.fluid, liver: c.liver });
  }, [c.sim, c.freq, c.gain, c.depth, c.frozen, c.fluid, c.liver]);

  return (
    <figure className="scanfig card lift rv" style={{ "--d": ".16s" } as React.CSSProperties} data-drift="-1">
      <div className="eco" ref={ref} role="img" aria-label={e.label}>
        <canvas data-layer="scan" aria-hidden="true" />
        <canvas data-layer="ai" aria-hidden="true" />
      </div>
      <div className="eco-cap" aria-hidden="true">
        {e.caption}
      </div>
      <figcaption>{e.figcaption}</figcaption>
    </figure>
  );
}
