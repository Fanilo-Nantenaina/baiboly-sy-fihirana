import { kindOf } from "../../domain/entryKind";
import { hymnRefOf } from "../../domain/hymnEntry";
import type { Entry } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { KIND_ICONS } from "../atoms/kindIcons";
import type { LinkCardProps } from "./LinkCard";

/** Un chant montre son numéro et son premier vers ; un passage, sa référence et son texte. */
export function entryCard(
  { query, label, detail = "" }: Entry,
  onSelect: () => void,
): LinkCardProps & { id: string } {
  const ref = hymnRefOf({ query, label });
  const text = ref
    ? { mark: ref.mark, title: detail }
    : { mark: <Icon name={KIND_ICONS[kindOf({ query, label })]} inked />, title: label, detail };
  return { id: query, ...text, onSelect };
}
