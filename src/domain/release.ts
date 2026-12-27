/** Version plus récente que celle-ci. */
export interface Release {
  version: string;
  notes: string;
  size: number;
  /** Octets déjà reçus. */
  received: number;
  /** Reçue en entier et vérifiée : il ne reste qu’à l’installer. */
  ready: boolean;
}

export const megabytes = (bytes: number) => Math.round(bytes / 1_000_000);

export const progressOf = ({ received, size }: Release) =>
  `${megabytes(received)} / ${megabytes(size)} Mo`;

/** Une nouveauté par ligne, sans le tiret qui la précède sur GitHub. */
export const noteLines = (notes: string) =>
  notes
    .split("\n")
    .map((line) => line.replace(/^\s*[-*]\s+/, "").trim())
    .filter(Boolean);
