"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Stat } from "./Stat";

export function Market() {
  const { t } = useLocale();
  const m = t.market;
  const c = m.compare;
  return (
    <section id="mercado" aria-labelledby="mercado-t">
      <div className="shell">
        <div className="hwrap">
          <div className="hsticky">
            <div className="htrack">
              <header className="sec-head">
                <span className="eyebrow rv">{m.eyebrow}</span>
                <h2 id="mercado-t" className="rv" style={{ "--d": ".06s" } as React.CSSProperties}>
                  {m.title}
                </h2>
                <p className="lede rv" style={{ "--d": ".14s" } as React.CSSProperties}>
                  {m.body}
                </p>
              </header>
              <div className="stats three" data-fx-group="mercado">
                {m.stats.map((s, i) => (
                  <Stat key={i} {...s} delay={i * 0.08} i={i} />
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="compare card lift rv" data-fx-solo="compare">
          <div className="ca">
            <span className="label">{c.aKey}</span>
            <span className="cv">{c.aValue}</span>
            <p>{c.aNote}</p>
          </div>
          <div className="cb">
            <span className="label">{c.bKey}</span>
            <span className="cv">{c.bValue}</span>
            <p>{c.bNote}</p>
          </div>
          <span className="label src">{c.source}</span>
        </div>

        <header className="sub-head">
          <h3 className="rv">{m.whyTitle}</h3>
        </header>
        <div className="why card rv" data-fx-solo>
          {m.why.map((w, i) => (
            <div key={i}>
              <span className="num" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <p>{w}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
