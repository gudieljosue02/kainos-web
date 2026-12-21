"use client";

import Image from "next/image";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Tablet } from "../Tablet";

export function How() {
  const h = useLocale().t.how;
  return (
    <section className="how" id="alethia">
      <div className="wrap" id="wrap">
        <div className="sec scene" id="scene">
          <h2 id="how2">{h.title}</h2>
          <div className="tabw">
            <Tablet layer="ann2" alt={h.screen}>
              <div className="scr" id="raw">
                <Image src="/onda/raw.webp" width={972} height={728} alt={h.raw} unoptimized />
              </div>
            </Tablet>
            <p className="cap" id="cap" data-s="2">
              {h.captions.map((c, i) => (
                <span key={i} className={`c${i}`}>
                  {c}
                </span>
              ))}
            </p>
          </div>
          <div className="steps" id="steps">
            {h.steps.map((s, i) => (
              <article key={i} className="card">
                <div className="face">
                  <p className="tag">{s.tag}</p>
                  <div className="bar" aria-hidden="true">
                    {h.steps.map((_, k) => (
                      <i key={k} className={k <= i ? "on" : undefined} />
                    ))}
                  </div>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
