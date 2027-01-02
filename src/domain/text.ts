export const capitalized = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Sans accents ni capitales, pour comparer. */
export const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
