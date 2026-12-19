"use client";

import { useEffect, useRef } from "react";
import { useLab } from "@/lib/lab";
import { mountSectionFx } from "./sections";

/* The paper part of the page, with the chosen scroll treatment for its card groups. */
export function Paper({ children }: { children: React.ReactNode }) {
  const { s } = useLab();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove(`fx-${s}`);
      return;
    }
    return mountSectionFx(root, s);
  }, [s]);
  return (
    <div ref={ref} className={`paper fx-${s}`}>
      {children}
    </div>
  );
}
