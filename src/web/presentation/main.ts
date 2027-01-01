/** La page de présentation : le bon bouton pour cet appareil, et le fichier de la dernière version. */
import { isApple } from "../shared/phone";
import "./presentation.css";
import { LATEST_ANSWER, publishedApp } from "./release";

const night = matchMedia("(prefers-color-scheme: dark)");
const shade = () => (document.documentElement.dataset.mode = night.matches ? "dark" : "light");
shade();
night.addEventListener("change", shade);

const device = () =>
  /Android/.test(navigator.userAgent) ? "android" : isApple() ? "apple" : "computer";

/** L’appareil du visiteur passe en tête, et le grand bouton y mène d’un seul geste. */
function suggest() {
  const card = document.getElementById(device());
  const link = card?.querySelector("a");
  const main = document.querySelector<HTMLAnchorElement>(".hero__go");
  if (!card || !link || !main) return;
  main.href = link.href;
  main.querySelector("span")!.textContent = card.dataset.go ?? "";
  main.querySelector("svg")!.replaceWith(link.querySelector("svg")!.cloneNode(true));
  card.parentElement?.prepend(card);
}

async function findLatest() {
  const response = await fetch(LATEST_ANSWER);
  const app = response.ok ? publishedApp(await response.json()) : null;
  const card = document.getElementById("android");
  if (!app || !card) return;
  card.querySelector("small")!.textContent = `v${app.version}`;
  card.querySelector("a")!.href = app.address;
  suggest();
}

document.addEventListener("DOMContentLoaded", () => {
  suggest();
  void findLatest().catch(() => {});
});
