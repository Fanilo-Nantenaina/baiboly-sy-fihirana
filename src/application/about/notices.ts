export type NoticeId = "permissions" | "disclaimer" | "privacy" | "terms";

export interface NoticePart {
  title: string;
  text: string;
}

export interface Notice {
  title: string;
  summary: string;
  opening: string;
  parts: NoticePart[];
}

export interface Notices {
  /** Dans l’app Android. */
  app: Record<NoticeId, Notice>;
  /** Dans un navigateur, l’app ne demande aucune permission, et ce qu’elle garde peut s’y effacer. */
  browser: Partial<Record<NoticeId, Notice>>;
}
