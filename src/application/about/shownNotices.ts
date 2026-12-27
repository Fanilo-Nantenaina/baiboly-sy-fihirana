import { HAS_ARRIVALS } from "../../infrastructure/arrivals";
import type { Notice, NoticeId } from "./notices";
import { NOTICES } from "./notices";

/** Dans un navigateur, l’app ne demande aucune permission, et ce qu’elle garde peut s’y effacer. */
const IN_BROWSER: Partial<Record<NoticeId, Notice>> = {
  disclaimer: {
    ...NOTICES.disclaimer,
    parts: [
      ...NOTICES.disclaimer.parts.slice(0, 2),
      {
        title: "Ny tahirinao",
        text: "Ao amin’ity navigateur ity ihany no misy ny ankafizinao, ny lisitrao ary ny marikao. Mety hamafa azy ny iPhone raha tsy apetraka eo amin’ny efijery fandraisana ny app ka tsy nosokafana herinandro. Ny Fikirana no manao tahiry azo averina.",
      },
    ],
  },
  privacy: {
    ...NOTICES.privacy,
    parts: [
      {
        title: "Izay voatahiry",
        text: "Ny ankafizinao, ny lisitrao, ny marikao, ny naotinao, ny drafitra famakiana ary ny fikirana dia ao amin’ity navigateur ity ihany. Tsy alefa na aiza na aiza izy ireo. Voarakitra ao koa ny olana sendra ny app : tsy misy mandray izany raha tsy zarainao.",
      },
      {
        title: "Izay alaina amin’ny aterineto",
        text: "Avy amin’ny github.io ny app sy ny soratra. Toy ny amin’ny tranonkala rehetra, dia hitany ny adiresy IP ampiasainao sy ny rakitra alaina. Rehefa tonga avokoa ny soratra, dia tsy misy alaina intsony afa-tsy ny kinova vaovao.",
      },
      {
        title: "Ny fanisana ny fitsidihana",
        text: "Indray mandeha isan’andro, dia mangataka rakitra kely iray amin’ny github.com ny app, ary ny isan’ny fangatahana no manisa ny fitsidihana. Alaina avy ao koa ny isan’ny nampiasa ny app rehefa sokafana ny « Momba ny app ». Hitan’ny github.com ny adiresy IP ampiasainao, fa tsy misy anarana, marika na pejy novakina alefa miaraka aminy.",
      },
      NOTICES.privacy.parts[2],
      {
        title: "Ny famafana",
        text: "Voafafa izay rehetra notahiriziny rehefa fafana ny angon’ity tranonkala ity ao amin’ny navigateur, na rehefa esorina ny app.",
      },
    ],
  },
};

const HIDDEN_IN_BROWSER: NoticeId[] = ["permissions"];

export const noticeOf = (id: NoticeId): Notice => (HAS_ARRIVALS && IN_BROWSER[id]) || NOTICES[id];

export const isShown = (id: NoticeId) => !HAS_ARRIVALS || !HIDDEN_IN_BROWSER.includes(id);
