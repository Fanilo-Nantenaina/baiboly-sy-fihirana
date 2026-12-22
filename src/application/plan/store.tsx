import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { PlanProgress, PlanSpec } from "../../domain/types";
import { api } from "../../infrastructure/api";
import { today } from "../calendar";
import { track } from "../loading";

interface PlanStore {
  plan: PlanProgress | null;
  start: (spec: PlanSpec) => Promise<void>;
  mark: (step: number, done: boolean) => Promise<void>;
  stop: () => Promise<void>;
}

const PlanContext = createContext<PlanStore | null>(null);

export function PlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlan] = useState<PlanProgress | null>(null);
  const refresh = useCallback(() => track(api.plan(today())).then(setPlan), []);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh().catch(console.error);
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  const store = useMemo<PlanStore>(
    () => ({
      plan,
      start: (spec) => api.startPlan(spec, today()).then(refresh),
      mark: (step, done) => api.markPlanStep(step, done ? today() : null).then(refresh),
      stop: () => api.stopPlan().then(refresh),
    }),
    [plan, refresh],
  );

  return <PlanContext.Provider value={store}>{children}</PlanContext.Provider>;
}

export function usePlan(): PlanStore {
  const store = useContext(PlanContext);
  if (!store) throw new Error("PlanProvider missing");
  return store;
}
