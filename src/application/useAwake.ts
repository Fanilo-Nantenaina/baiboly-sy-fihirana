import { useEffect } from "react";
import { keepAwake } from "../infrastructure/device";

/** L’écran ne s’éteint pas pendant qu’on lit. */
export function useAwake(awake: boolean) {
  useEffect(() => keepAwake(awake), [awake]);
}
