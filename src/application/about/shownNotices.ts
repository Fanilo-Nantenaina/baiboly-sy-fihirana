import { HAS_ARRIVALS } from "../../infrastructure/arrivals";
import type { Notice, NoticeId, Notices } from "./notices";

const HIDDEN_IN_BROWSER: NoticeId[] = ["permissions"];

export const noticeOf = (id: NoticeId, { app, browser }: Notices): Notice =>
  (HAS_ARRIVALS && browser[id]) || app[id];

export const isShown = (id: NoticeId) => !HAS_ARRIVALS || !HIDDEN_IN_BROWSER.includes(id);
