import { DEVICE } from "../../deviceName";

/** L’appareil où l’app est ouverte, avec ce qui l’introduit. */
export const device = {
  phone: { one: "un téléphone", the: "le téléphone", this: "ce téléphone" },
  computer: { one: "un ordinateur", the: "l’ordinateur", this: "cet ordinateur" },
}[DEVICE];
