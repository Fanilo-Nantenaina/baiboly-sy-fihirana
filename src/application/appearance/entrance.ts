import { settled } from "../loading";
import { prefersStillness } from "./reveal";

const PATIENCE_MS = 900;
/** Une barre de défilement rétrécit la page d’autant. */
const SCROLLBAR_PX = 20;
const GLIDE: KeyframeAnimationOptions = {
  duration: 760,
  easing: "cubic-bezier(0.6, 0, 0.2, 1)",
  fill: "forwards",
};
const FADE: KeyframeAnimationOptions = { duration: 340, easing: "ease-in", fill: "forwards" };

const running = (prefix: string) =>
  document
    .getAnimations()
    .filter((it) => it instanceof CSSAnimation && it.animationName.startsWith(prefix));

const ends = (animations: Animation[]) =>
  Promise.allSettled(animations.map(({ finished }) => finished));

const touched = () =>
  new Promise((resolve) => addEventListener("pointerdown", resolve, { once: true }));

/** Les polices, si elles ne se font pas attendre : celles du système dépannent. */
const letters = () =>
  Promise.race([document.fonts.ready, new Promise((resolve) => setTimeout(resolve, PATIENCE_MS))]);

let entrance: Promise<void> | undefined;

/** L’icône de lancement s’anime, puis laisse la place au premier écran, déjà rempli. */
export const enter = () => (entrance ??= open());

async function open() {
  const { dataset } = document.documentElement;
  const splash = document.querySelector(".splash");
  if (!splash || dataset.entrance !== "waiting") return;
  dataset.entrance = "opening";
  await Promise.all([settled(PATIENCE_MS), letters(), ends(running("leaf-turn"))]);
  if (!prefersStillness()) {
    dataset.entrance = "dawning";
    await Promise.race([ends(running("overture-")), touched()]);
    dataset.entrance = "playing";
    await ends([...leave(), ...running("entrance-")]);
  }
  splash.remove();
  delete dataset.entrance;
}

const all = (selector: string) => [...document.querySelectorAll(selector)];

/** Le paysage de l’ouverture va se poser sur celui de l’accueil ; ailleurs, il s’enfonce. */
function leave(): Animation[] {
  const [hero] = all(".app__page:not([hidden]) .hero .scene");
  hero?.getAnimations({ subtree: true }).forEach((animation) => animation.finish());
  return [
    ...all(".overture .scene").map((it) => it.animate({ transform: landing(hero) }, GLIDE)),
    ...all(".overture__earth").map((it) => it.animate({ transform: "translateY(100%)" }, FADE)),
    ...all(".overture > :not(.scene, .overture__earth), .splash").map((it) =>
      it.animate({ opacity: 0 }, FADE),
    ),
  ];
}

function landing(hero?: Element): string {
  const sky = document.querySelector(".overture")!.getBoundingClientRect();
  const place = hero?.getBoundingClientRect();
  const fits = place && sky.width - place.width < SCROLLBAR_PX && place.bottom > 0;
  return fits
    ? `translateY(${place.bottom - sky.bottom}px) scale(1)`
    : "translateY(150%) scale(1.3)";
}
