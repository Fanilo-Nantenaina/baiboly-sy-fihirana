/** Les deux plateformes offrent la même chose : la compilation échoue si l’une d’elles s’en écarte. */
import type * as Tauri from "./tauri";
import type * as Web from "./web";

type Same<Expected, Given extends Expected> = Given;

export type Platforms = [Same<typeof Tauri, typeof Web>, Same<typeof Web, typeof Tauri>];
