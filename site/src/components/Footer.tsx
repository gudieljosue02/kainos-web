"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { BrandMark } from "./BrandMark";

export function Footer() {
  const { t } = useLocale();
  const f = t.footer;
  return (
    <footer className="foot">
      <div className="shell">
        <div className="foot-top">
          <a className="brand" href="#inicio" aria-label={t.nav.home}>
            <BrandMark />
            <b>
              Kainos <span>Medical</span>
            </b>
          </a>
          <a className="tlink" href="#contacto">
            {f.cta}
          </a>
        </div>
        <p className="tagline">{f.tagline}</p>
        <p className="disclaimer">{f.disclaimer}</p>
        <div className="foot-bottom">
          <span>&copy; 2026 {f.rights}</span>
          <span>{f.madeIn}</span>
        </div>
      </div>
    </footer>
  );
}
