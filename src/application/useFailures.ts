import { useEffect } from "react";
import { Failure } from "../domain/failure";
import { wordsFor } from "./failures";
import { report, reportLastCrash } from "./journal";
import { useToast } from "./toast";

/** Dernier filet : ce que personne n’a rattrapé se dit et laisse une trace. */
export function useFailures() {
  const notify = useToast();
  useEffect(() => {
    const onRejection = ({ reason }: PromiseRejectionEvent) => {
      report(reason);
      notify(wordsFor(reason));
    };
    const onError = ({ error, message }: ErrorEvent) => {
      report(error ?? message);
      if (error instanceof Failure) notify(wordsFor(error));
    };
    addEventListener("unhandledrejection", onRejection);
    addEventListener("error", onError);
    reportLastCrash().catch(report);
    return () => {
      removeEventListener("unhandledrejection", onRejection);
      removeEventListener("error", onError);
    };
  }, [notify]);
}
