"use client";

import { Fragment } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";

/* One phrase, a span per word: the engine lights them up with the scroll. */
export function Statement() {
  const { t } = useLocale();
  return (
    <section className="sec state">
      <div className="in">
        <p className="big" id="big">
          {t.statement.split(" ").map((w, i) => (
            <Fragment key={i}>
              <span>{w}</span>{" "}
            </Fragment>
          ))}
        </p>
      </div>
    </section>
  );
}
