const roman = (series: number) => "I".repeat(series);

/** « Andiany I », « Andiany I sy II », « Andiany I, II ary III ». */
export function seriesLabel(group: number[]): string {
  const names = group.map(roman);
  const last = names.pop();
  if (names.length === 0) return `Andiany ${last}`;
  return `Andiany ${names.join(", ")} ${names.length > 1 ? "ary" : "sy"} ${last}`;
}
