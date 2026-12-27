export type ShareOutcome = "shared" | "copied";

export interface SystemBars {
  dark: boolean;
  followSystem: boolean;
  background: string;
}

/** Comment poser l’app sur l’écran d’accueil : sur demande, ou par le menu de partage de l’iPhone. */
export type Installation = "prompt" | "share-menu";
