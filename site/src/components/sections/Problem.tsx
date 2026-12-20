"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Stat } from "./Stat";

export function Problem() {
  const { t } = useLocale();
  const p = t.problem;
  return (
    <section id="problema" aria-labelledby="problema-t">
      <div className="shell">
        <header className="sec-head">
          <span className="eyebrow" data-dust="text">
            {p.eyebrow}
          </span>
          <h2 id="problema-t" data-dust="text">
            {p.title}
          </h2>
          <p className="lede" data-dust="text">
            {p.body}
          </p>
        </header>
        <div className="stats">
          {p.stats.map((s, i) => (
            <Stat key={i} {...s} />
          ))}
        </div>
        <p className="footnote" data-dust="text">
          {p.footnote}
        </p>
      </div>
    </section>
  );
}
