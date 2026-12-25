import { flushSync } from "react-dom";

export interface Origin {
  x: number;
  y: number;
}

const DURATION_MS = 720;
const EASING = "cubic-bezier(0.65, 0, 0.35, 1)";

export function prefersStillness(): boolean {
  return (
    document.documentElement.dataset.motion === "reduced" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function begin(kind: "reveal" | "page" | "list", change: () => void): ViewTransition {
  const { dataset } = document.documentElement;
  dataset.transition = kind;
  const transition = document.startViewTransition(change);
  transition.ready.catch(() => {});
  transition.finished.catch(() => {}).finally(() => delete dataset.transition);
  return transition;
}

export function reveal(change: () => void, origin?: Origin) {
  if (prefersStillness() || typeof document.startViewTransition !== "function") {
    change();
    return;
  }
  const { x, y } = origin ?? { x: innerWidth / 2, y: 0 };
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const at = `at ${x}px ${y}px`;
  begin("reveal", change)
    .ready.then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px ${at})`, `circle(${radius}px ${at})`] },
        { duration: DURATION_MS, easing: EASING, pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {});
}

const SHARED = "title-mark";

/** Le prochain changement de page fait glisser `element` jusqu’au numéro de l’étiquette. */
export function morphFrom(element: HTMLElement) {
  if (prefersStillness()) return;
  element.style.viewTransitionName = SHARED;
  setTimeout(() => (element.style.viewTransitionName = ""), DURATION_MS);
}

function animate(kind: "page" | "list", change: () => void) {
  if (
    prefersStillness() ||
    document.documentElement.dataset.entrance ||
    typeof document.startViewTransition !== "function"
  ) {
    change();
    return;
  }
  begin(kind, () => flushSync(change));
}

export const crossfade = (change: () => void) => animate("page", change);

/** Les lignes d’une liste glissent vers leur nouvelle place. */
export const glide = (change: () => void) => animate("list", change);

export function originOf(element: Element): Origin {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}
