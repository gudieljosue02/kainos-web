"use client";

import { useEffect, useRef } from "react";
import { mountField } from "./field";

/* The halftone dot ribbon behind the paper sections, plus their reveals and drift. */
export function PointField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    return mountField(ref.current);
  }, []);
  return <canvas id="campo" ref={ref} aria-hidden="true" />;
}
