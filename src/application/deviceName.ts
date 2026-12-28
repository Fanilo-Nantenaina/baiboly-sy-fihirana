import { ON_PHONE } from "../infrastructure/device";

/** L’appareil, que chaque langue nomme à sa façon. */
export const DEVICE: "phone" | "computer" = ON_PHONE ? "phone" : "computer";
