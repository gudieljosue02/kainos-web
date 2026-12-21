"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { Tablet } from "../Tablet";

export function Hero() {
  const h = useLocale().t.hero;
  return (
    <section className="hero" id="inicio">
      <div className="pin">
        <div className="bg old" />
        <div className="bg soft" id="soft" />
        <div className="shade" />
        <div className="say" id="then">
          <h1>{h.then.title}</h1>
          <p className="lede">{h.then.lede}</p>
        </div>
        <div className="say" id="now">
          <h1>{h.now.title}</h1>
          <p className="lede">{h.now.lede}</p>
          <div className="btns">
            <a className="btn" href="#contacto">
              {h.now.primary}
            </a>
            <a className="btn line" href="#alethia">
              {h.now.secondary}
            </a>
          </div>
        </div>
        <div className="persp">
          <Tablet id="tab" layer="ann1" alt={h.tablet} eager />
        </div>
        <p className="cue" id="cue">
          {h.cue}
        </p>
      </div>
    </section>
  );
}
