"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";
import { LOCALES } from "@/lib/i18n/dictionaries";

export function Nav() {
  const { t, locale, setLocale } = useLocale();
  const n = t.nav;
  return (
    <>
      <a className="skip" href="#problema">
        {n.skip}
      </a>
      <nav className="nav" aria-label={n.label}>
        <a className="logo" href="#inicio">
          Kainos<span className="full"> Medical</span>
        </a>
        <a className="lk" href="#problema">
          {n.problem}
        </a>
        <a className="lk" href="#alethia">
          {n.alethia}
        </a>
        <a className="lk" href="#mercado">
          {n.market}
        </a>
        <div className="lang" role="group" aria-label={n.langLabel}>
          {LOCALES.map((l) => (
            <button key={l} type="button" lang={l} aria-pressed={locale === l} onClick={() => setLocale(l)}>
              {l.toUpperCase()}
            </button>
          ))}
        </div>
        <a className="btn blue" href="#contacto">
          {n.cta}
        </a>
      </nav>
    </>
  );
}
