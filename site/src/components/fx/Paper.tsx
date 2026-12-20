"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLab, restoreLabAnchor } from "@/lib/lab";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { mountSectionFx, type SectionFx } from "./sections";

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeMotion(fn: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
}
const reducedNow = () => window.matchMedia(REDUCE).matches;

/*
 * The paper part of the page with the chosen scroll treatment. With reduced
 * motion the class is left off and nothing mounts: the sections stay a plain,
 * static layout (fx.css also guards every treatment behind the same query).
 */
export function Paper({ children }: { children: React.ReactNode }) {
  const { s } = useLab();
  const { locale } = useLocale();
  const reduced = useSyncExternalStore(subscribeMotion, reducedNow, () => false);
  const ref = useRef<HTMLDivElement>(null);
  const fx = useRef<SectionFx | null>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    const c = mountSectionFx(root, s);
    fx.current = c;
    restoreLabAnchor();
    return () => {
      c.destroy();
      if (fx.current === c) fx.current = null;
    };
  }, [s, reduced]);

  /* new copy changes card heights and track widths */
  useEffect(() => {
    fx.current?.refresh();
  }, [locale]);

  return (
    <div ref={ref} className={reduced ? "paper" : `paper fx-${s}`}>
      {children}
    </div>
  );
}
