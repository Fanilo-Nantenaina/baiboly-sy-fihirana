interface Started {
  worker: Worker;
  dead: Promise<never>;
}

/** Lancé par la page avant même que l’interface n’arrive : voir `src/web/boot`. */
export const { worker, dead } = (globalThis as unknown as { engine: Started }).engine;
