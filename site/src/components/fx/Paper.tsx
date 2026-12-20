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
/* scrolls to the linked section now, and once more after the web font has
   settled the copy (and the treatment has remeasured), unless the reader has
   started to move on their own */
function followLink(target: HTMLElement) {
  let moved = false;
  const stop = () => {
    moved = true;
  };
  const opts = { passive: true, once: true } as const;
  window.addEventListener("wheel", stop, opts);
  window.addEventListener("touchstart", stop, opts);
  window.addEventListener("keydown", stop, opts);
  const go = () => {
    if (!moved) target.scrollIntoView({ behavior: "instant", block: "start" });
  };
  go();
  let raf = 0;
  const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  fonts.then(() => {
    raf = requestAnimationFrame(() => {
      raf = requestAnimationFrame(go);
    });
  });
  return () => {
    moved = true;
    cancelAnimationFrame(raf);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("keydown", stop);
  };
}
const urlTreatment = () => {
  const n = Number(new URLSearchParams(window.location.search).get("s"));
  return n === 2 || n === 3 ? n : 1;
};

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
  const linked = useRef(false);

  useEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    const c = mountSectionFx(root, s);
    fx.current = c;
    const restored = restoreLabAnchor();
    /* The page is served with the first treatment and hydrates with it
       before switching to the one in the URL, so a link to a section
       (?s=3#mercado) was scrolled on the wrong layout. Once the treatment in
       the URL has measured itself, the section is scrolled to again. */
    let unlink = () => {};
    if (!linked.current && s === urlTreatment()) {
      linked.current = true;
      const id = decodeURIComponent(window.location.hash.slice(1));
      const target = !restored && id ? document.getElementById(id) : null;
      if (target && root.contains(target)) unlink = followLink(target);
    }
    return () => {
      unlink();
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
