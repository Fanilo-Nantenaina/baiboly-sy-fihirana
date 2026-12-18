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

export function reveal(change: () => void, origin?: Origin) {
  if (prefersStillness() || typeof document.startViewTransition !== "function") {
    change();
    return;
  }
  const { x, y } = origin ?? { x: innerWidth / 2, y: 0 };
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const at = `at ${x}px ${y}px`;
  document.documentElement.dataset.transition = "reveal";
  const transition = document.startViewTransition(change);
  transition.ready
    .then(() =>
      document.documentElement.animate(
        { clipPath: [`circle(0px ${at})`, `circle(${radius}px ${at})`] },
        { duration: DURATION_MS, easing: EASING, pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {});
  transition.finished.finally(() => delete document.documentElement.dataset.transition);
}

export function crossfade(change: () => void) {
  if (prefersStillness() || typeof document.startViewTransition !== "function") {
    change();
    return;
  }
  document.documentElement.dataset.transition = "page";
  document
    .startViewTransition(() => flushSync(change))
    .finished.finally(() => delete document.documentElement.dataset.transition);
}

export function originOf(element: Element): Origin {
  const rect = element.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}
