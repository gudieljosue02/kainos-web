"use client";

import { useEffect, useRef } from "react";

/* Scrolls to the linked section now, and once more after the web font has
   settled the copy, unless the reader has started to move on their own. */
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

/*
 * The paper part of the page. A link to one of its sections (#mercado)
 * lands the section right under the nav once the page has mounted and its
 * font has settled; #problema lands with its top under the nav, so the
 * hero is gone and the nav is light (globals.css sets the margins).
 */
export function Paper({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1));
    const target = id ? document.getElementById(id) : null;
    if (!target || !ref.current?.contains(target)) return;
    return followLink(target);
  }, []);

  return (
    <div ref={ref} className="paper">
      {children}
    </div>
  );
}
