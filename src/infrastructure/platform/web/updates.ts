import type { Release } from "../../../domain/release";

/** Le navigateur renouvelle la page de lui-même : voir `src/web/worker/service.ts`. */
export const HAS_UPDATES: boolean = false;

export const updates = {
  check: (): Promise<Release | null> => Promise.resolve(null),
  download: (_: (received: number) => void) => Promise.resolve(false),
  stop: () => Promise.resolve(),
  install: () => Promise.resolve(false),
  confirm: () => Promise.resolve(),
  restart: () => Promise.resolve(),
};
