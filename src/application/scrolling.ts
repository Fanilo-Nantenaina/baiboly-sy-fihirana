/** Ce qui défile autour de cet élément, ou `null` quand tout tient à l’écran. */
export function scrollerOf(element: HTMLElement): HTMLElement | null {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent.scrollHeight > parent.clientHeight) {
      const { overflowY } = getComputedStyle(parent);
      if (overflowY === "auto" || overflowY === "scroll") return parent;
    }
  }
  return null;
}

/** La place où l’arrêter pour que cet élément arrive en haut, ou au milieu. */
export function placeOf(element: HTMLElement, box: HTMLElement, block: "start" | "center") {
  const own = element.getBoundingClientRect();
  const around = box.getBoundingClientRect();
  const start = box.scrollTop + own.top - around.top;
  const wanted = block === "start" ? start : start - (box.clientHeight - own.height) / 2;
  return Math.max(0, Math.min(wanted, box.scrollHeight - box.clientHeight));
}

/** `scrollIntoView` déplace aussi la page entière, et pousse la barre du haut sous l’heure du téléphone. */
export function bring(element: HTMLElement, block: "start" | "center") {
  const box = scrollerOf(element);
  box?.scrollTo({ top: placeOf(element, box, block) });
}
