"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function Capabilities() {
  const { t } = useLocale();
  const c = t.capabilities;
  return (
    <section id="capacidades" aria-labelledby="capacidades-t">
      <div className="shell">
        <header className="sec-head">
          <span className="eyebrow" data-dust="text">
            {c.eyebrow}
          </span>
          <h2 id="capacidades-t" data-dust="text">
            {c.title}
          </h2>
          <p className="lede" data-dust="text">
            {c.body}
          </p>
        </header>
        <div className="caps">
          {c.groups.map((g, i) => (
            <article key={i} className="cap card lift" data-dust="card">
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
    </section>
  );
}
