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
          <span className="eyebrow" data-dust="text">
            {a.eyebrow}
          </span>
          <h2 id="alethia-t" data-dust="text">
            {a.title}
          </h2>
          <p className="lede" data-dust="text">
            {a.body}
          </p>
        </header>
        <div className="prod-grid">
          <div className="steps">
            {a.steps.map((s) => (
              <article key={s.n} className="step card lift" data-dust="card">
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
          <h3 data-dust="text">{a.kitTitle}</h3>
        </header>
        <div className="trio card" data-dust="panel">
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
