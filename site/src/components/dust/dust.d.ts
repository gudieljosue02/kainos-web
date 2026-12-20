export interface DustLayer {
  /** Measure the page again, for example after the copy changed language. */
  refresh(): void;
  /** Stop, and hand every block back with no inline styles. */
  destroy(): void;
}
export function mountDust(canvas: HTMLCanvasElement): DustLayer;
