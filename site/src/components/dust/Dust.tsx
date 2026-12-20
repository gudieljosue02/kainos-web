"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { mountDust, type DustLayer } from "./dust";

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeMotion(fn: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
}
const reducedNow = () => window.matchMedia(REDUCE).matches;

/*
 * The river of dust behind the paper sections, which also makes every card
 * and block of copy appear (dust.js). With reduced motion nothing mounts:
 * the canvas stays hidden (dust.css) and every block stays as laid out.
 */
export function Dust() {
  const ref = useRef<HTMLCanvasElement>(null);
  const layer = useRef<DustLayer | null>(null);
  const { locale } = useLocale();
  const reduced = useSyncExternalStore(subscribeMotion, reducedNow, () => false);

  useEffect(() => {
    if (!ref.current || reduced) return;
    const d = mountDust(ref.current);
    layer.current = d;
    return () => {
      d.destroy();
      if (layer.current === d) layer.current = null;
    };
  }, [reduced]);

  /* new copy reflows the blocks */
  useEffect(() => {
    layer.current?.refresh();
  }, [locale]);

  return <canvas id="polvo" ref={ref} aria-hidden="true" />;
}
