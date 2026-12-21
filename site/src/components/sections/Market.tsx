"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Figure } from "./Figure";

export function Market() {
  const m = useLocale().t.market;
  return (
    <section className="sec mkt" id="mercado">
      <div className="in">
        <h2>{m.title}</h2>
        <div className="g" data-w="">
          <article className="card cmp">
            <div className="face">
              <div>
                <div className="blk" aria-hidden="true">
                  {Array.from({ length: 30 }, (_, i) => (
                    <i key={i} />
                  ))}
                </div>
                <p className="k">{m.other.key}</p>
                <p className="v">{m.other.value}</p>
                <p>{m.other.body}</p>
              </div>
              <div className="kit">
                <div className="solo" aria-hidden="true" />
                <p className="k">{m.kit.key}</p>
                <p className="v">{m.kit.value}</p>
                <p>{m.kit.body}</p>
              </div>
              <p className="src w">{m.source}</p>
            </div>
          </article>
        </div>
        <div className="g" data-w="">
          <article className="card pan">
            <div className="face">
              {m.stats.map((s, i) => (
                <div key={i}>
                  <Figure {...s} />
                  <p>{s.label}</p>
                  <p className="src">{s.source}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
