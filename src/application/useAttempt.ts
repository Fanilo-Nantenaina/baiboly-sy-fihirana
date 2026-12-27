import { useCallback } from "react";
import { wordsFor } from "./failures";
import { report } from "./journal";
import { useToast } from "./toast";

type Outcome = string | null | void;

/** Mène une action à son terme et en dit l’issue : le texte qu’elle rend, ou la raison de l’échec. */
export function useAttempt() {
  const notify = useToast();
  return useCallback(
    (action: Promise<Outcome>, failed?: string): Promise<void> =>
      action.then(
        (message) => {
          if (message) notify(message);
        },
        (error: unknown) => {
          report(error);
          notify(failed ?? wordsFor(error));
        },
      ),
    [notify],
  );
}
