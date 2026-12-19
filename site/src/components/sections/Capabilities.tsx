"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function Capabilities() {
  const { t } = useLocale();
  const c = t.capabilities;
  return (
    <section id="capacidades" aria-labelledby="capacidades-t">
      <div className="shell">
        <div className="hwrap">
          <div className="hsticky">
            <div className="htrack">
              <header className="sec-head">
                <span className="eyebrow rv">{c.eyebrow}</span>
                <h2 id="capacidades-t" className="rv" style={{ "--d": ".06s" } as React.CSSProperties}>
                  {c.title}
                </h2>
                <p className="lede rv" style={{ "--d": ".14s" } as React.CSSProperties}>
                  {c.body}
                </p>
              </header>
              <div className="caps" data-fx-group="capacidades">
                {c.groups.map((g, i) => (
                  <article key={i} className="cap card lift rv" style={{ "--d": `${i * 0.08}s`, "--i": i } as React.CSSProperties}>
                    <span className="label">{g.label}</span>
                    <h3>{g.title}</h3>
                    <div className="tags">
                      {g.tags.map((tag, j) => (
                        <span key={j}>{tag}</span>
                      ))}
                    </div>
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
