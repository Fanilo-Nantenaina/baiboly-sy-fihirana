import { paletteOf } from "../appearance/palettes";
import { styleSystemBars } from "../../infrastructure/device";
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
  const mode = resolveMode(appearance.mode);
  root.dataset.mode = mode;
  const palette = paletteOf(appearance.palette);
  root.style.setProperty("--hue", String(palette.hue));
  const inks = { accent: palette, warm: palette.warm, script: palette.script };
  for (const [name, { light, dark }] of Object.entries(inks)) {
    root.style.setProperty(`--${name}-light`, light);
    root.style.setProperty(`--${name}-dark`, dark);
  }
  root.dataset.contrast = appearance.highContrast ? "high" : "normal";
  root.dataset.black = String(appearance.trueBlack);
  root.dataset.font = text.family;
  root.dataset.motion = settings.reducedMotion ? "reduced" : "full";
  root.style.setProperty("--font-scale", String(text.scale));
  root.style.setProperty("--line-height", String(text.lineHeight));
  root.style.setProperty("--text-align", text.align);
  styleSystemBars({
    dark: mode === "dark",
    followSystem: appearance.mode === "system",
    background: getComputedStyle(root).backgroundColor,
  });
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
