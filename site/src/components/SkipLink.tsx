"use client";

import { useLocale } from "@/lib/i18n/LocaleProvider";

export function SkipLink() {
  const { t } = useLocale();
  return (
    <a className="skip" href="#problema">
      {t.meta.skip}
    </a>
  );
}
