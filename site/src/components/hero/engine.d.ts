export type HeroNodes = {
  hero: HTMLElement;
  stage: HTMLElement;
  imgA: HTMLImageElement;
  imgB: HTMLImageElement;
  fx: HTMLCanvasElement;
  copyA: HTMLElement;
  copyB: HTMLElement;
};
export function mountHero(el: HeroNodes, scene: unknown, style: number): () => void;
