"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { mountOnda } from "./engine";

const REDUCE = "(prefers-reduced-motion: reduce)";
function subscribeMotion(fn: () => void) {
  const mq = window.matchMedia(REDUCE);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
}
const reducedNow = () => window.matchMedia(REDUCE).matches;

/*
 * The particle wave that forms every block of the page (engine.js). With
 * reduced motion it never starts and the page is laid out whole. It starts
 * again when the language changes, because the copy it measures is new.
 */
export function Onda() {
  const wave = useRef<HTMLCanvasElement>(null);
  const dust = useRef<HTMLCanvasElement>(null);
  const opened = useRef<number | null>(null);
  const { locale } = useLocale();
  const reduced = useSyncExternalStore(subscribeMotion, reducedNow, () => false);

  useEffect(() => {
    document.documentElement.classList.toggle("js", !reduced);
    if (reduced || !wave.current || !dust.current) {
      /* the engine leaves this height behind so a language change does not move the page */
      document.getElementById("wrap")?.removeAttribute("style");
      return;
    }
    const stop = mountOnda(wave.current, dust.current);
    /* the pinned scenes and the detected language change the height of the page: land on the linked section again */
    opened.current ??= performance.now();
    if (window.location.hash && performance.now() - opened.current < 1500) {
      document.getElementById(decodeURIComponent(window.location.hash.slice(1)))?.scrollIntoView({ behavior: "instant" });
    }
    return stop;
  }, [reduced, locale]);

  return (
    <>
      <canvas id="gl" ref={wave} aria-hidden="true" />
      <canvas id="fx" ref={dust} aria-hidden="true" />
    </>
  );
}
