interface Glyph {
  line: string;
  wash?: string;
  solid?: boolean;
}

const HEART =
  "M12 20C6.5 16 3.5 12.8 3.5 9a4.5 4.5 0 0 1 8.5-2 4.5 4.5 0 0 1 8.5 2c0 3.8-3 7-8.5 11Z";
const FRAME =
  "M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5ZM4 9.5h16M8 3v3.5M16 3v3.5";

const DRAWN = {
  search: {
    line: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15.3 15.3 20.5 20.5",
    wash: "M8.5 12a5.5 5.5 0 1 1 11 0 5.5 5.5 0 1 1-11 0Z",
  },
  book: {
    line: "M12 6.5C9.8 5 6.8 4.6 3.5 5v13c3.3-.4 6.3 0 8.5 1.5 2.2-1.5 5.2-1.9 8.5-1.5V5c-3.3-.4-6.3 0-8.5 1.5ZM12 6.5v13",
    wash: "M7 8.5h9.5a3 3 0 0 1 3 3v9.5H10a3 3 0 0 1-3-3Z",
  },
  music: {
    line: "M9 17.5V6l10-2v11.5M9 17.5a2.8 2.4 0 1 1-5.6 0 2.8 2.4 0 0 1 5.6 0ZM19 15.5a2.8 2.4 0 1 1-5.6 0 2.8 2.4 0 0 1 5.6 0ZM9 9.5l10-2",
    wash: "M11.5 17a4 3.4 0 1 1 8 0 4 3.4 0 1 1-8 0Z",
  },
  calendar: { line: FRAME, wash: "M8 9h12.5v12H8Z" },
  plan: { line: `${FRAME}M8.5 14.5l2.5 2.3 4.5-4.6`, wash: "M8 9h12.5v12H8Z" },
  sunday: {
    line: "M16.2 14.5a4.2 4.2 0 1 0-8.4 0M3 17.5h18M6 20.5h12M12 4v3M4.8 8.3l1.9 1.9M19.2 8.3l-1.9 1.9M2.5 14.2h2M19.5 14.2h2",
    wash: "M10.5 13.5a4.5 4.5 0 1 1 9 0 4.5 4.5 0 1 1-9 0Z",
  },
  church: {
    line: "M12 2v5M10 3.9h4M12 7 6.5 12v8.5h11V12ZM6.5 14 3 16.5v4h3.5M17.5 14l3.5 2.5v4h-3.5M10.2 20.5v-3.2a1.8 1.8 0 0 1 3.6 0v3.2",
    wash: "M8 13.5h12.5V21H8Z",
  },
  liturgy: {
    line: "M5 3.5h11.5a1.5 1.5 0 0 1 1.5 1.5v15.5H6.5A1.5 1.5 0 0 1 5 19ZM11.5 7v7M8.8 9.3h5.4M5 17.5h13",
    wash: "M8 6.5h12v15H8Z",
  },
  cross: { line: "M12 3.5v17M6.5 9h11" },
  settings: {
    line: "M4 7h8M17 7h3M4 17h2.5M11.5 17H20M17 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM11.5 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z",
    wash: "M12.5 5h8v4.5h-8ZM5 14.5h8V19H5Z",
  },
  all: {
    line: "M5.5 4h3A1.5 1.5 0 0 1 10 5.5v3A1.5 1.5 0 0 1 8.5 10h-3A1.5 1.5 0 0 1 4 8.5v-3A1.5 1.5 0 0 1 5.5 4ZM15.5 4h3A1.5 1.5 0 0 1 20 5.5v3a1.5 1.5 0 0 1-1.5 1.5h-3A1.5 1.5 0 0 1 14 8.5v-3A1.5 1.5 0 0 1 15.5 4ZM5.5 14h3a1.5 1.5 0 0 1 1.5 1.5v3A1.5 1.5 0 0 1 8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3A1.5 1.5 0 0 1 5.5 14ZM17 14v6M14 17h6",
  },
  candle: {
    line: "M12 2.5c1.9 2 2.6 3.3 2.6 4.5a2.6 2.6 0 0 1-5.2 0c0-1.2.7-2.5 2.6-4.5ZM12 9.6V12M8.8 12h6.4v8.5H8.8ZM5.5 20.5h13",
    wash: "M10.5 12h6.5v9h-6.5Z",
  },
  update: {
    line: "M12 4v10.5M7.5 10.5 12 15l4.5-4.5M5 19.5h14",
    wash: "M7 14h13v7H7Z",
  },
  back: { line: "M14.5 5.5 8 12l6.5 6.5" },
  forward: { line: "M9.5 5.5 16 12l-6.5 6.5" },
  up: { line: "M5.5 15 12 8.5l6.5 6.5" },
  down: { line: "M5.5 9 12 15.5 18.5 9" },
  heart: {
    line: HEART,
    wash: "M13.5 21C9 17.5 7.5 15 7.5 12.2A3.8 3.8 0 0 1 14 9.8a3.8 3.8 0 0 1 7 2.4c0 2.8-3 5.3-7.5 8.8Z",
  },
  heartFilled: { line: HEART, solid: true },
  share: { line: "M12 14.5V3.5M8 7.5l4-4 4 4M7 11.5H5.5v9h13v-9H17" },
  copy: { line: "M9 8.5h10.5v12H9ZM15 5.5v-2H4.5v12H6" },
  more: {
    line: "M12 4.7a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6ZM12 11.2a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6ZM12 17.7a.8.8 0 1 1 0 1.6.8.8 0 0 1 0-1.6Z",
    solid: true,
  },
  check: { line: "M5 12.5l4.8 4.7L19.5 7" },
  close: { line: "M6 6l12 12M18 6 6 18" },
  history: {
    line: "M4.5 12a7.7 7.7 0 1 0 2.6-5.8L4.5 8.5M4.5 4.5v4h4M12 8v4.3l3 1.9",
    wash: "M8 11.5a6.5 6.5 0 1 1 13 0 6.5 6.5 0 1 1-13 0Z",
  },
  textSize: { line: "M3 19 8.5 5.5 14 19M5 14.5h7M15 19l3.2-8 3.3 8M16.2 16.2h4.2" },
  backspace: {
    line: "M8.5 5.5h11A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5h-11L3 12ZM11.5 9.5l5 5M16.5 9.5l-5 5",
  },
  trash: { line: "M5 7h14M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.3 11v5.5M13.7 11v5.5" },
  add: { line: "M12 5v14M5 12h14" },
  list: {
    line: "M8.5 6.5h11M8.5 12h11M8.5 17.5h7M4.3 6.5h.01M4.3 12h.01M4.3 17.5h.01",
    wash: "M9 8.5h12v12H9Z",
  },
  marker: {
    line: "M14.5 4 20 9.5l-9 8H6.5V13ZM12.3 6.2l5.5 5.5M3.5 20.5h17",
    wash: "M4 17h16v4H4Z",
  },
  note: { line: "M5 4h14v10.5L13.5 20H5ZM19 14.5h-5.5V20M8.5 8.5h7M8.5 12h4" },
  screen: { line: "M3.5 5h17v11.5h-17ZM9 20.5h6M12 16.5v4" },
  alignStart: { line: "M4 6h16M4 12h10M4 18h13" },
  alignJustify: { line: "M4 6h16M4 12h16M4 18h16" },
  communion: { line: "M7 3.5h10V8A5 5 0 0 1 7 8ZM12 13v7M8 20h8M7 7.5h10" },
  save: { line: "M5 4h11l4 4v12H5ZM8.5 4v5h6V4M8.5 20v-6h7v6" },
} satisfies Record<string, Glyph>;

export type IconName = keyof typeof DRAWN;

export const GLYPHS: Record<IconName, Glyph> = DRAWN;
