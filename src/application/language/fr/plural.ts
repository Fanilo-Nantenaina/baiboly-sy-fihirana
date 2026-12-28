/** « 1 verset », « 3 versets ». */
export const counted = (count: number, noun: string) => `${count} ${noun}${count > 1 ? "s" : ""}`;
