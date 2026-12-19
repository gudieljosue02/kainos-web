export type HeroNodes = {
  hero: HTMLElement;
  stage: HTMLElement;
  imgA: HTMLImageElement;
  imgBb: HTMLImageElement;
  imgB: HTMLImageElement;
  sweep: HTMLElement;
  fx: HTMLCanvasElement;
  copyA: HTMLElement;
  copyB: HTMLElement;
};
export function mountHero(el: HeroNodes, scene: unknown): () => void;
