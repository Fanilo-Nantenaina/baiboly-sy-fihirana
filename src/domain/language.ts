/** Langues de l’interface, chacune sous son propre nom. */
export const LANGUAGES = [
  { id: "mg", name: "Malagasy" },
  { id: "fr", name: "Français" },
  { id: "en", name: "English" },
] as const;

export type Language = (typeof LANGUAGES)[number]["id"];

/** Où le choix est gardé ; la page de lancement le lit avant l’app. */
export const LANGUAGE_KEY = "baiboly.language";

/** Langue de la Bible, des chants et de la liturgie, quelle que soit celle de l’interface. */
export const CONTENT_LANGUAGE: Language = "mg";

export const languageOf = (kept: unknown): Language =>
  LANGUAGES.find(({ id }) => id === kept)?.id ?? "mg";
