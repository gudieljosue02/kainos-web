"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function Routes() {
  const r = useLocale().t.routes;
  return (
    <section className="sec six">
      <div className="in">
        <h2>{r.title}</h2>
        <div className="g" data-w="">
          <article className="card pan">
            <div className="face">
              {r.items.map((s, i) => (
                <div key={i}>
                  <p className="tag">{s.tag}</p>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              ))}
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
