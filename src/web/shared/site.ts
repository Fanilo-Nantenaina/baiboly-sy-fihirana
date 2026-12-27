import type { File } from "./download";

/** Écrit par la construction du site : chemins à partir de sa racine. */
export interface Site {
  /** Tout ce qu’il faut pour ouvrir l’app, en un seul fichier compressé. */
  pack: File;
  style: string;
  script: string;
  worker: string;
  engine: string;
  base: string;
}

/** Interface, moteur, polices et icônes, gardés pour ouvrir l’app sans réseau. */
export const SHELL_CACHE = "app";
