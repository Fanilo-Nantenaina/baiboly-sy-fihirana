/** Lancé par la page avant même que l’interface n’arrive : voir `src/web/boot`. */
export const worker = (globalThis as unknown as { engineWorker: Worker }).engineWorker;
