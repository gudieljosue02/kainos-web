"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function Footer() {
  const { t } = useLocale();
  const c = t.footer.credits;
  return (
    <footer>
      <div className="in">
        <p>
          <b>Kainos Medical</b>
          {t.footer.tagline}
          <br />
          2026
        </p>
        <p>{t.footer.disclaimer}</p>
        <p className="cr">
          {c.photos} <a href="https://commons.wikimedia.org/wiki/File:GE_Voluson_730_Expert_BT08_(15983501985).jpg">Voluson 730</a> {c.voluson}{" "}
          <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>
          {c.edited} <a href="https://commons.wikimedia.org/wiki/File:MorisonNoText.png">{c.abdominal}</a> {c.and}{" "}
          <a href="https://commons.wikimedia.org/wiki/File:Morison003.jpg">{c.emergency}</a> {c.author}{" "}
          <a href="https://creativecommons.org/licenses/by-sa/3.0/">CC BY-SA 3.0</a>
          {c.marks}
        </p>
      </div>
    </footer>
  );
}
