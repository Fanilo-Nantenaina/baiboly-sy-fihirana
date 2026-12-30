import type { Installation } from "../types";

/** L’app est déjà installée. */
export const installation = {
  isFragile: () => false,
  follow:
    (_: (way: Installation | null) => void): (() => void) =>
    () => {},
  prompt: () => {},
};
