import { settled } from "../loading";
import { prefersStillness } from "./reveal";

const PATIENCE_MS = 900;

const running = (prefix: string) =>
  document
    .getAnimations()
    .filter((it) => it instanceof CSSAnimation && it.animationName.startsWith(prefix));

const ends = (animations: Animation[]) =>
  Promise.allSettled(animations.map(({ finished }) => finished));

let entrance: Promise<void> | undefined;

/** L’icône de lancement laisse la place au premier écran, une fois celui-ci rempli. */
export const enter = () => (entrance ??= open());

async function open() {
  const { dataset } = document.documentElement;
  const splash = document.querySelector(".splash");
  if (!splash || dataset.entrance !== "waiting") return;
  dataset.entrance = "opening";
  await Promise.all([settled(PATIENCE_MS), document.fonts.ready, ends(running("leaf-turn"))]);
  if (!prefersStillness()) {
    dataset.entrance = "playing";
    await ends(running("entrance-"));
  }
  splash.remove();
  delete dataset.entrance;
}
