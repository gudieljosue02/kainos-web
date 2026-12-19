"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Stat } from "./Stat";

export function Problem() {
  const { t } = useLocale();
  const p = t.problem;
  return (
    <section id="problema" aria-labelledby="problema-t">
      <div className="shell">
        <div className="hwrap">
          <div className="hsticky">
            <div className="htrack">
              <header className="sec-head">
                <span className="eyebrow rv">{p.eyebrow}</span>
                <h2 id="problema-t" className="rv" style={{ "--d": ".06s" } as React.CSSProperties}>
                  {p.title}
                </h2>
                <p className="lede rv" style={{ "--d": ".14s" } as React.CSSProperties}>
                  {p.body}
                </p>
              </header>
              <div className="stats" data-fx-group="problema">
                {p.stats.map((s, i) => (
                  <Stat key={i} {...s} delay={i * 0.08} i={i} />
                ))}
              </div>
            </div>
            <div className="hbar" aria-hidden="true">
              <i />
            </div>
          </div>
        </div>
        <p className="footnote">{p.footnote}</p>
      </div>
    </section>
  );
}
