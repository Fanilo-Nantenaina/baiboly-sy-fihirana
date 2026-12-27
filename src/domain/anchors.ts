/** Ligne de lecture, dans le haut de l’écran. */
const READING_LINE = 0.4;

export interface Placed {
  id: number;
  /** Distance au haut de l’écran. */
  top: number;
}

/** Partie que l’on lit : la dernière à avoir passé la ligne de lecture, sinon la première en vue. */
export function sectionRead(placed: Placed[], height: number, atBottom: boolean): number | null {
  const inView = placed.filter(({ top }) => top < height).sort((a, b) => a.top - b.top);
  /* En bas de page, la dernière partie ne peut plus monter jusqu’à la ligne. */
  const line = atBottom ? height : height * READING_LINE;
  const passed = inView.filter(({ top }) => top <= line);
  return (passed.at(-1) ?? inView[0])?.id ?? null;
}
