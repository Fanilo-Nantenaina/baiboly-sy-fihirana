import { paletteOf } from "../appearance/palettes";
import type { ColorMode, Settings } from "./model";

const DARK = "(prefers-color-scheme: dark)";

export function resolveMode(mode: ColorMode): "light" | "dark" {
  if (mode !== "system") return mode;
  return matchMedia(DARK).matches ? "dark" : "light";
}

export function followSystem(onChange: () => void): () => void {
  const media = matchMedia(DARK);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

export function applyToDocument(settings: Settings) {
  const root = document.documentElement;
  const { appearance, text } = settings;
  root.dataset.mode = resolveMode(appearance.mode);
  const palette = paletteOf(appearance.palette);
  root.style.setProperty("--hue", String(palette.hue));
  root.style.setProperty("--accent-light", palette.light);
  root.style.setProperty("--accent-dark", palette.dark);
  root.dataset.contrast = appearance.highContrast ? "high" : "normal";
  root.dataset.black = String(appearance.trueBlack);
  root.dataset.font = text.family;
  root.dataset.motion = settings.reducedMotion ? "reduced" : "full";
  root.style.setProperty("--font-scale", String(text.scale));
  root.style.setProperty("--line-height", String(text.lineHeight));
  root.style.setProperty("--text-align", text.align);
}

export function looksDifferent(current: Settings, next: Settings): boolean {
  const a = current.appearance;
  const b = next.appearance;
  return (
    resolveMode(a.mode) !== resolveMode(b.mode) ||
    a.palette !== b.palette ||
    a.highContrast !== b.highContrast ||
    a.trueBlack !== b.trueBlack
  );
}
