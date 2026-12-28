import type { mg } from "../mg";
import { app } from "./app";
import { general } from "./general";
import { news } from "./news";
import { notices } from "./notices";
import { reading } from "./reading";
import { settings } from "./settings";
import { shelf } from "./shelf";
import { solfa } from "./solfa";
import { worship } from "./worship";

export const en: typeof mg = {
  ...general,
  ...reading,
  ...worship,
  ...shelf,
  ...settings,
  ...app,
  solfa,
  notices,
  news,
};
