export interface UnitNames {
  /** Pour la virgule des nombres. */
  locale: string;
  /** Ce qui suit le nombre, son espace compris. */
  percent: string;
  megabytes: string;
}

const MEGABYTE = 1_000_000;

/** Les grandeurs écrites dans une langue. */
export function unitsIn({ locale, percent, megabytes }: UnitNames) {
  const decimal = (value: number, digits: Intl.NumberFormatOptions) =>
    value.toLocaleString(locale, digits);
  const whole = (bytes: number) => Math.round(bytes / MEGABYTE);
  return {
    percent: (share: number) => `${Math.round(share * 100)}${percent}`,
    /** « 1,6 Mo » */
    size: (bytes: number) => decimal(bytes / MEGABYTE, { maximumFractionDigits: 1 }) + megabytes,
    /** « 1,60 », l’interligne. */
    ratio: (value: number) =>
      decimal(value, { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    /** « 49 Mo » */
    roundSize: (bytes: number) => whole(bytes) + megabytes,
    /** « 12 / 49 Mo » */
    progress: (received: number, size: number) => `${whole(received)} / ${whole(size)}${megabytes}`,
  };
}
