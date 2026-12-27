import type { EntryKind } from "../../domain/entryKind";
import type { IconName } from "./glyphs";

export const KIND_ICONS: Record<EntryKind, IconName> = {
  hymn: "music",
  prayer: "prayer",
  passage: "book",
};
