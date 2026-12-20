"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { EcoPanel } from "../eco/EcoPanel";

export function Alethia() {
  const { t } = useLocale();
  const a = t.alethia;
  return (
    <section id="alethia" aria-labelledby="alethia-t">
      <div className="shell">
        <header className="sec-head">
          <span className="eyebrow rv">{a.eyebrow}</span>
          <h2 id="alethia-t" className="rv" style={{ "--d": ".06s" } as React.CSSProperties}>
            {a.title}
          </h2>
          <p className="lede rv" style={{ "--d": ".14s" } as React.CSSProperties}>
            {a.body}
          </p>
        </header>
        <div className="prod-grid">
          <div className="steps" data-fx-group="pasos">
            {a.steps.map((s, i) => (
              <article key={s.n} className="step card lift rv" style={{ "--d": `${i * 0.1}s` } as React.CSSProperties}>
                <span className="num" aria-hidden="true">
                  {s.n}
                </span>
                <div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </article>
            ))}
          </div>
          <EcoPanel />
        </div>

        <header className="sub-head">
          <h3 className="rv">{a.kitTitle}</h3>
        </header>
        <div className="trio card rv" data-fx-solo>
          {a.kit.map((k, i) => (
            <div key={i}>
              <span className="label">{k.k}</span>
              <p>{k.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
