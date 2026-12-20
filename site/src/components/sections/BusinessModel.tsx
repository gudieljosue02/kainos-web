"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function BusinessModel() {
  const { t } = useLocale();
  const m = t.model;
  return (
    <section id="modelo" aria-labelledby="modelo-t">
      <div className="shell">
        <div className="hwrap">
          <div className="hsticky">
            <div className="htrack">
              <header className="sec-head">
                <span className="eyebrow rv">{m.eyebrow}</span>
                <h2 id="modelo-t" className="rv" style={{ "--d": ".06s" } as React.CSSProperties}>
                  {m.title}
                </h2>
                <p className="lede rv" style={{ "--d": ".14s" } as React.CSSProperties}>
                  {m.body}
                </p>
              </header>
              <div className="segs" data-fx-group="modelo">
                {m.segments.map((s, i) => (
                  <article key={i} className="seg card lift rv" style={{ "--d": `${(i % 3) * 0.08}s`, "--i": i } as React.CSSProperties}>
                    <span className="label">{s.label}</span>
                    <h3>{s.title}</h3>
                    <p>{s.body}</p>
                  </article>
                ))}
              </div>
            </div>
            <div className="hbar" aria-hidden="true">
              <i />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
