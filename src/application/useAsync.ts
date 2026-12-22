import { useEffect, useState } from "react";
import { track } from "./loading";

export interface AsyncState<T> {
  data: T | undefined;
  error: string | undefined;
  loading: boolean;
}

export function useAsync<T>(load: () => Promise<T>, deps: unknown[]): AsyncState<T> {
  const [state, setState] = useState<AsyncState<T>>({
    data: undefined,
    error: undefined,
    loading: true,
  });
  useEffect(() => {
    let active = true;
    setState((previous) => ({ ...previous, loading: true }));
    track(load()).then(
      (data) => active && setState({ data, error: undefined, loading: false }),
      (error: unknown) =>
        active && setState({ data: undefined, error: String(error), loading: false }),
    );
    return () => {
      active = false;
    };
  }, deps);
  return state;
}
