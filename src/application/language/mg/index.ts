import { app } from "./app";
import { general } from "./general";
import { news } from "./news";
import { notices } from "./notices";
import { reading } from "./reading";
import { settings } from "./settings";
import { shelf } from "./shelf";
import { worship } from "./worship";

export const mg = {
  ...general,
  ...reading,
  ...worship,
  ...shelf,
  ...settings,
  ...app,
  notices,
  news,
};
