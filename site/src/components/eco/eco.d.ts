export type EcoLabels = { sim: string; freq: string; gain: string; depth: string; frozen: string; fluid: string; liver: string };
export function mountEco(eco: HTMLElement, labels: EcoLabels): () => void;
