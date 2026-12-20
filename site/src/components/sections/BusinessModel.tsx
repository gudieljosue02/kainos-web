"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function BusinessModel() {
  const { t } = useLocale();
  const m = t.model;
  return (
    <section id="modelo" aria-labelledby="modelo-t">
      <div className="shell">
        <header className="sec-head">
          <span className="eyebrow" data-dust="text">
            {m.eyebrow}
          </span>
          <h2 id="modelo-t" data-dust="text">
            {m.title}
          </h2>
          <p className="lede" data-dust="text">
            {m.body}
          </p>
        </header>
        <div className="segs">
          {m.segments.map((s, i) => (
            <article key={i} className="seg card lift" data-dust="card">
              <span className="label">{s.label}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
