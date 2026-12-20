export interface SectionFx {
  /** Measure again, for example after the copy changed language. */
  refresh(): void;
  /** Stop the treatment and hand every element back with no inline styles. */
  destroy(): void;
}
export function mountSectionFx(root: HTMLElement, mode: number): SectionFx;
