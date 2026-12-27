import { readUsage } from "../../infrastructure/usage";
import { useAsync } from "../useAsync";

const times = (count: number) => `in-${count.toLocaleString("fr")}`;

/** Combien de fois l’app a servi, à tous ; rien sans réseau. */
export function useUsage(): string | undefined {
  const usage = useAsync(readUsage, []).data;
  return (
    usage &&
    `Nalaina ${times(usage.downloads)} ny app Android, notsidihina ${times(usage.visits)} ny tranonkala`
  );
}
