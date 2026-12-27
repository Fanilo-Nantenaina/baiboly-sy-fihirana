export const REPOSITORY = "Fanilo-Nantenaina/baiboly-sy-fihirana";

/** GitHub compte combien de fois chaque fichier est demandé : celui-ci l’est une fois par visite. */
export const VISITS = { tag: "web", file: "fitsidihana.txt" };

export interface Usage {
  downloads: number;
  visits: number;
}

export interface PublishedRelease {
  tag_name: string;
  assets: { name: string; download_count: number }[];
}

export function usageOf(releases: PublishedRelease[]): Usage {
  const files = releases.flatMap(({ tag_name, assets }) =>
    assets.map(({ name, download_count }) => ({ tag: tag_name, name, times: download_count })),
  );
  const total = (chosen: typeof files) => chosen.reduce((sum, { times }) => sum + times, 0);
  return {
    downloads: total(files.filter(({ name }) => name.endsWith(".apk"))),
    visits: total(files.filter(({ tag, name }) => tag === VISITS.tag && name === VISITS.file)),
  };
}
