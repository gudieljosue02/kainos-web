"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { BrandMark } from "./BrandMark";

export function Footer() {
  const { t } = useLocale();
  const f = t.footer;
  const n = t.nav;
  return (
    <footer className="foot">
      <div className="shell">
        <div className="foot-top">
          <div className="foot-id">
            <a className="brand" href="#inicio" aria-label={n.home}>
              <BrandMark />
              <span className="brand-name">
                Kainos <span>Medical</span>
              </span>
            </a>
            <p className="tagline" data-dust="text">
              {f.tagline}
            </p>
          </div>
          <a className="btn btn-solid" href="#contacto">
            {f.cta}{" "}
            <span className="arr" aria-hidden="true">
              &#8594;
            </span>
          </a>
        </div>
        <div className="foot-links">
          <a href="#problema">{n.problem}</a>
          <a href="#alethia">{n.alethia}</a>
          <a href="#capacidades">{n.capabilities}</a>
          <a href="#mercado">{n.market}</a>
          <a href="#contacto">{n.contact}</a>
        </div>
        <p className="disclaimer">{f.disclaimer}</p>
        <div className="foot-bottom">
          <span>&copy; 2026 {f.rights}</span>
          <span>{f.madeIn}</span>
        </div>
      </div>
    </footer>
  );
}
