"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Figure } from "./Figure";

export function Problem() {
  const p = useLocale().t.problem;
  return (
    <section className="sec" id="problema">
      <div className="in">
        <div className="head">
          <h2>{p.title}</h2>
          <p className="lede">{p.lede}</p>
        </div>
        <div className="g duo" data-w="tab">
          {p.stats.map((s, i) => {
            const text = (
              <>
                <p>{s.label}</p>
                <p className="src">{s.source}</p>
              </>
            );
            return (
              <article key={i} className="card">
                <div className="face">
                  <Figure {...s} />
                  {i === 0 ? (
                    <>
                      <div className="ppl" aria-hidden="true">
                        {Array.from({ length: 100 }, (_, k) => (
                          <i key={k} className={k < Number(s.value) ? undefined : "no"} />
                        ))}
                      </div>
                      <div>{text}</div>
                    </>
                  ) : (
                    text
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
