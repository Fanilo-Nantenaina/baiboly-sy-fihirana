export const inMegabytes = (bytes: number) =>
  `${(bytes / 1_000_000).toLocaleString("fr", { maximumFractionDigits: 1 })} Mo`;
