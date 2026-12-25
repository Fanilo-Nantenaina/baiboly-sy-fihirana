import { PALETTES, paletteOf } from "../appearance/palettes";
import type { PaletteId } from "../settings/model";

export type ImageStyle = "color" | "light" | "dark";

export interface ImageColors {
  /** Dégradé du fond, du haut vers le bas. */
  ground: [string, string];
  text: string;
  accent: string;
}

export const IMAGE_STYLES: { value: ImageStyle; label: string }[] = [
  { value: "color", label: "Miloko" },
  { value: "light", label: "Mazava" },
  { value: "dark", label: "Maizina" },
];

const [HERITAGE] = PALETTES;

export function imageColors(palette: PaletteId, style: ImageStyle): ImageColors {
  const { hue, light, dark } = paletteOf(palette);
  switch (style) {
    case "color":
      return {
        ground: [light, `color-mix(in srgb, ${light} 72%, black)`],
        text: "#ffffff",
        accent: palette === HERITAGE.id ? dark : `color-mix(in srgb, ${dark} 70%, white)`,
      };
    case "light":
      return {
        ground: [`hsl(${hue} 40% 98%)`, `hsl(${hue} 32% 91%)`],
        text: `hsl(${hue} 20% 11%)`,
        accent: light,
      };
    case "dark":
      return {
        ground: [`hsl(${hue} 14% 13%)`, `hsl(${hue} 16% 6%)`],
        text: `hsl(${hue} 20% 94%)`,
        accent: dark,
      };
  }
}
