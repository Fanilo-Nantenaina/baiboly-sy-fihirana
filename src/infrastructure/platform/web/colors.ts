/** Safari 15 ne sait pas mélanger deux couleurs : les mélanges de `tokens.css` sont calculés ici. */

const MIX = /color-mix\(in srgb,\s*(.+?)\s+([\d.]+)%,\s*(.+)\)$/;
export const MIXED = [
  "--tint-soft",
  "--tint-warm",
  "--tint-script",
  "--bg-clear",
  "--switch-off",
  "--accent-veil",
  "--warm-glow",
  "--ray",
  "--dawn-near",
  "--dawn-mid",
  "--dawn-far",
  "--script",
];

type Color = [red: number, green: number, blue: number, alpha: number];

function read(color: string, probe: HTMLElement): Color {
  probe.style.color = color;
  const [red, green, blue, alpha = 1] = getComputedStyle(probe)
    .color.match(/[\d.]+/g)!
    .map(Number);
  return [red, green, blue, alpha];
}

export function mix(a: Color, share: number, b: Color): string {
  const alpha = a[3] * share + b[3] * (1 - share);
  const channel = (i: 0 | 1 | 2) =>
    Math.round((a[i] * a[3] * share + b[i] * b[3] * (1 - share)) / (alpha || 1));
  return `rgba(${channel(0)}, ${channel(1)}, ${channel(2)}, ${Number(alpha.toFixed(3))})`;
}

export function mixColors() {
  if (CSS.supports("color", "color-mix(in srgb, red, blue)")) return;
  const { style } = document.documentElement;
  for (const name of MIXED) style.removeProperty(name);
  const probe = document.body.appendChild(document.createElement("i"));
  const computed = getComputedStyle(document.documentElement);
  const mixes = MIXED.map((name) => [name, MIX.exec(computed.getPropertyValue(name))] as const);
  for (const [name, found] of mixes) {
    if (!found) continue;
    const [, first, share, second] = found;
    style.setProperty(name, mix(read(first, probe), Number(share) / 100, read(second, probe)));
  }
  probe.remove();
}
