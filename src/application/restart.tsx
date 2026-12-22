import { createContext, Fragment, useCallback, useContext, useState, type ReactNode } from "react";
import { crossfade } from "./appearance/reveal";

const RestartContext = createContext<() => void>(() => {});

/** Relit toutes les données enregistrées en remontant l’interface, après une restauration. */
export function RestartProvider({ children }: { children: ReactNode }) {
  const [generation, setGeneration] = useState(0);
  const restart = useCallback(() => crossfade(() => setGeneration((n) => n + 1)), []);
  return (
    <RestartContext.Provider value={restart}>
      <Fragment key={generation}>{children}</Fragment>
    </RestartContext.Provider>
  );
}

export function useRestart(): () => void {
  return useContext(RestartContext);
}
