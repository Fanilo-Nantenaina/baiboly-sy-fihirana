import { defaultsFor } from "./model";

/** Plus petit côté d’un téléphone, en pixels CSS ; une tablette ou un écran tactile en a davantage. */
const PHONE_SIDE = 600;

const isPhone = () =>
  matchMedia("(any-pointer: coarse)").matches && Math.min(screen.width, screen.height) < PHONE_SIDE;

export const defaultSettings = () => defaultsFor(isPhone());
