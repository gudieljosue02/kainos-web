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
          <span className="eyebrow" data-dust="text">
            {m.eyebrow}
          </span>
          <h2 id="impacto-t" data-dust="text">
            {m.title}
          </h2>
        </header>
        <figure className="quote card" data-dust="panel">
          <blockquote>{m.quote}</blockquote>
        </figure>
        <div className="stats three">
          {m.stats.map((s, i) => (
            <Stat key={i} {...s} />
          ))}
        </div>
      </div>
    </section>
  );
}
