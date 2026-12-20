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
        <header className="sec-head">
          <span className="eyebrow" data-dust="text">
            {m.eyebrow}
          </span>
          <h2 id="mercado-t" data-dust="text">
            {m.title}
          </h2>
          <p className="lede" data-dust="text">
            {m.body}
          </p>
        </header>
        <div className="stats three">
          {m.stats.map((s, i) => (
            <Stat key={i} {...s} />
          ))}
        </div>

        <div className="compare card lift" data-dust="panel">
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
          <h3 data-dust="text">{m.whyTitle}</h3>
        </header>
        <div className="why card" data-dust="panel">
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
