import { useState } from "react";
import { written } from "../domain/journal";
import { forget, traces } from "./journal";
import { useSharing } from "./useSharing";

export function useJournal() {
  const [kept, setKept] = useState(traces);
  const { copy, share } = useSharing();
  const text = written(kept);
  const content = { title: "Baiboly sy Fihirana", text };
  return {
    count: kept.length,
    text,
    copy: () => copy(Promise.resolve(content)),
    share: () => share(Promise.resolve(content)),
    clear: () => {
      forget();
      setKept([]);
    },
  };
}
