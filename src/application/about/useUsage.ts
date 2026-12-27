import { readUsage } from "../../infrastructure/usage";
import { capitalized } from "../../domain/text";
import { useAsync } from "../useAsync";

const times = (count: number) => `in-${count.toLocaleString("fr")}`;

/** Combien de fois l’app a servi, à tous ; rien sans réseau. */
export function useUsage(): string | undefined {
  const { downloads = 0, visits = 0 } = useAsync(readUsage, []).data ?? {};
  const parts = [
    downloads > 0 && `nalaina ${times(downloads)} ny app Android`,
    visits > 0 && `notsidihina ${times(visits)} ny tranonkala`,
  ].filter((part) => part !== false);
  return parts.length > 0 ? capitalized(parts.join(", ")) : undefined;
}
