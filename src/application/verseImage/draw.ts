import { fitText } from "./layout";
import type { ImageColors } from "./styles";

export const IMAGE_SIZE = { width: 1080, height: 1350 };

const MARGIN = 110;
const TOP = 250;
const BOTTOM = 330;
const LEADING = 1.38;
const TEXT_FONT = '"Baskervville", Georgia, serif';
const LABEL_FONT = '"Atkinson Hyperlegible", system-ui, sans-serif';

const italic = (size: number) => `italic 400 ${size}px ${TEXT_FONT}`;
const label = (size: number, weight = 700) => `${weight} ${size}px ${LABEL_FONT}`;

/** Une police hors d’atteinte laisse la place à celles du système. */
export const loadFonts = () =>
  Promise.allSettled(
    [italic(40), label(40), label(40, 400)].map((font) => document.fonts.load(font)),
  );

function cross(context: CanvasRenderingContext2D, x: number, y: number) {
  context.fillRect(x - 5, y - 44, 10, 104);
  context.fillRect(x - 32, y - 16, 64, 10);
}

/** Dessine le verset ; `false` s’il est trop long pour être lu sur une image. */
export function drawVerse(
  canvas: HTMLCanvasElement,
  verse: { lines: string[]; reference: string; signature: string },
  colors: ImageColors,
): boolean {
  const { width, height } = IMAGE_SIZE;
  const context = canvas.getContext("2d");
  if (!context) return false;
  const measure = (text: string, size: number) => {
    context.font = italic(size);
    return context.measureText(text).width;
  };
  const frame = {
    width: width - 2 * MARGIN,
    height: height - TOP - BOTTOM,
    largest: 84,
    smallest: 34,
    leading: LEADING,
  };
  const layout = fitText(verse.lines, frame, measure);
  if (!layout) return false;

  const ground = context.createLinearGradient(0, 0, width * 0.35, height);
  ground.addColorStop(0, colors.ground[0]);
  ground.addColorStop(1, colors.ground[1]);
  context.fillStyle = ground;
  context.fillRect(0, 0, width, height);

  context.fillStyle = colors.accent;
  cross(context, width / 2, 140);
  context.textAlign = "center";
  context.textBaseline = "middle";

  const step = layout.size * LEADING;
  const first = TOP + (frame.height - layout.lines.length * step) / 2 + step / 2;
  context.fillStyle = colors.text;
  context.font = italic(layout.size);
  layout.lines.forEach((line, row) => context.fillText(line, width / 2, first + row * step));

  context.fillStyle = colors.accent;
  context.fillRect(width / 2 - 45, height - 262, 90, 4);
  context.font = label(44);
  context.fillText(verse.reference, width / 2, height - 200, frame.width);
  context.globalAlpha = 0.75;
  context.fillStyle = colors.text;
  context.font = label(27, 400);
  context.fillText(verse.signature, width / 2, height - 82);
  context.globalAlpha = 1;
  return true;
}
