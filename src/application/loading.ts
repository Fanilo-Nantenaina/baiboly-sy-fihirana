const loads = new Set<Promise<unknown>>();

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Compte un chargement parmi ceux que l’écran d’ouverture attend. */
export function track<T>(load: Promise<T>): Promise<T> {
  const done = () => loads.delete(load);
  loads.add(load);
  load.then(done, done);
  return load;
}

async function quiet(pause: () => Promise<unknown>) {
  do {
    await pause();
    await Promise.allSettled([...loads]);
    await pause();
  } while (loads.size > 0);
}

/** Un chargement en entraîne parfois d’autres : l’attente finit quand plus rien ne part, ou à `limit`. */
export function settled(limit: number, pause: () => Promise<unknown> = frame): Promise<unknown> {
  const patience = new Promise((resolve) => setTimeout(resolve, limit));
  return Promise.race([quiet(pause), patience]);
}
