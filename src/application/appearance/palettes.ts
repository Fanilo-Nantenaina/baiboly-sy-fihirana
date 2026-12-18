import type { PaletteId } from "../settings/model";

export interface Palette {
  id: PaletteId;
  label: string;
  hue: number;
  light: string;
  dark: string;
}

export const PALETTES: Palette[] = [
  { id: "lova", hue: 350, label: "Lova", light: "#7a1f2b", dark: "#e0a46b" },
  { id: "ala", hue: 135, label: "Ala", light: "#2f5d3a", dark: "#8fcf9b" },
  { id: "ranomasina", hue: 210, label: "Ranomasina", light: "#1f4e79", dark: "#8cc2f0" },
  { id: "volamena", hue: 40, label: "Volamena", light: "#8a5a00", dark: "#f0c45a" },
  { id: "volomparasy", hue: 275, label: "Volomparasy", light: "#5b2a86", dark: "#c9a6f0" },
  { id: "vato", hue: 215, label: "Vato", light: "#3d4148", dark: "#c3c8d0" },
];

export function paletteOf(id: PaletteId): Palette {
  return PALETTES.find((palette) => palette.id === id) ?? PALETTES[0];
}
