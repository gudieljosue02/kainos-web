"use client";

import { useEffect, useState } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { LOCALES } from "@/lib/i18n/dictionaries";
import { BrandMark } from "./BrandMark";

export function Nav() {
  const { t, locale, setLocale } = useLocale();
  const [onDark, setOnDark] = useState(true);

  useEffect(() => {
    const hero = document.getElementById("inicio");
    const nav = document.querySelector<HTMLElement>(".nav");
    if (!hero) return;
    let raf = 0;
    /* dark while any of the hero is still under the nav */
    const update = () => {
      raf = 0;
      setOnDark(hero.getBoundingClientRect().bottom > (nav ? nav.offsetHeight : 58) + 1);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <header className={onDark ? "nav on-dark" : "nav"}>
      <a className="brand" href="#inicio" aria-label={t.nav.home}>
        <BrandMark />
        <span className="brand-name">
          Kainos <span>Medical</span>
        </span>
      </a>
      <nav className="nav-links" aria-label="Kainos Medical">
        <a href="#problema">{t.nav.problem}</a>
        <a href="#alethia">{t.nav.alethia}</a>
        <a href="#capacidades">{t.nav.capabilities}</a>
        <a href="#mercado">{t.nav.market}</a>
        <a href="#contacto">{t.nav.contact}</a>
      </nav>
      <div className="lang" role="group" aria-label={t.nav.langLabel}>
        {LOCALES.map((l) => (
          <button key={l} type="button" aria-pressed={locale === l} lang={l} onClick={() => setLocale(l)}>
            <span>{l.toUpperCase()}</span>
          </button>
        ))}
      </div>
      <a className="nav-cta" href="#contacto">
        {t.nav.cta}
      </a>
    </header>
  );
}
