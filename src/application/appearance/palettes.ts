import type { PaletteId } from "../settings/model";

/** Une couleur du jour et sa sœur de nuit. */
interface Ink {
  light: string;
  dark: string;
}

export interface Palette extends Ink {
  id: PaletteId;
  label: string;
  /** Teinte du papier, des fonds et des collines. */
  hue: number;
  /** Ornements : soleil, traits de pinceau, aplats des icônes. */
  warm: Ink;
  /** Seconde encre : mots manuscrits et références. */
  script: Ink;
}

export const PALETTES: Palette[] = [
  {
    id: "lova",
    hue: 14,
    label: "Lova",
    light: "#7a1f2b",
    dark: "#e8ad78",
    warm: { light: "#e08a34", dark: "#efae5e" },
    script: { light: "#1c7f78", dark: "#7fd0c4" },
  },
  {
    id: "ala",
    hue: 120,
    label: "Ala",
    light: "#2f5d3a",
    dark: "#8fcf9b",
    warm: { light: "#d99a35", dark: "#e8bd6c" },
    script: { light: "#a9502f", dark: "#eba283" },
  },
  {
    id: "ranomasina",
    hue: 210,
    label: "Ranomasina",
    light: "#1f4e79",
    dark: "#8cc2f0",
    warm: { light: "#e59138", dark: "#f2b767" },
    script: { light: "#14807c", dark: "#7dd0c8" },
  },
  {
    id: "volamena",
    hue: 40,
    label: "Volamena",
    light: "#7f5300",
    dark: "#f0c45a",
    warm: { light: "#e2a02c", dark: "#f3bb55" },
    script: { light: "#24766e", dark: "#80cbbe" },
  },
  {
    id: "volomparasy",
    hue: 275,
    label: "Volomparasy",
    light: "#5b2a86",
    dark: "#c9a6f0",
    warm: { light: "#e08f3c", dark: "#f2b872" },
    script: { light: "#a93270", dark: "#f2a3c6" },
  },
  {
    id: "vato",
    hue: 215,
    label: "Vato",
    light: "#3d4148",
    dark: "#c3c8d0",
    warm: { light: "#c98a46", dark: "#ddb27c" },
    script: { light: "#37767d", dark: "#95c6ca" },
  },
];

export function paletteOf(id: PaletteId): Palette {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];
}
