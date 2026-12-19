"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Stat } from "./Stat";

export function Impact() {
  const { t } = useLocale();
  const m = t.impact;
  return (
    <section id="impacto" aria-labelledby="impacto-t">
      <div className="shell">
        <header className="sec-head">
          <span className="eyebrow rv">{m.eyebrow}</span>
          <h2 id="impacto-t" className="rv" style={{ "--d": ".06s" } as React.CSSProperties}>
            {m.title}
          </h2>
        </header>
        <figure className="quote card rv">
          <blockquote>{m.quote}</blockquote>
        </figure>
        <div className="hwrap">
          <div className="hsticky">
            <div className="stats three" data-fx-group>
              {m.stats.map((s, i) => (
                <Stat key={i} {...s} delay={i * 0.08} i={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
