import { useEffect, useState } from "react";
import { installation, type Installation } from "../infrastructure/installation";
import { useKept } from "./useKept";

/** L’invitation à poser l’app sur l’écran d’accueil, jusqu’à ce qu’on l’écarte. */
export function useInstallation() {
  const [way, setWay] = useState<Installation | null>(null);
  const [declined, setDeclined] = useKept("installation.declined", false);
  useEffect(() => installation.follow(setWay), []);
  return {
    way: declined ? null : way,
    install: installation.prompt,
    decline: () => setDeclined(true),
  };
}
