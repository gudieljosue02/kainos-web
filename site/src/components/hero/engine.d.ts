export type HeroNodes = {
  hero: HTMLElement;
  stage: HTMLElement;
  imgA: HTMLImageElement;
  /* optional: a pre-blurred "ayer" the room dissolves into as its lights go down */
  imgS?: HTMLImageElement | null;
  imgB: HTMLImageElement;
  fx: HTMLCanvasElement;
  copyA: HTMLElement;
  copyB: HTMLElement;
};
export function mountHero(el: HeroNodes, scene: unknown, style: number): () => void;
