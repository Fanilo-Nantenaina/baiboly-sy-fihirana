import type { Notice, NoticeId, Notices } from "../../about/notices";

const app: Record<NoticeId, Notice> = {
  permissions: {
    title: "Alalana takin’ny app",
    summary: "Inona avy, ary ho an’ny inona",
    opening:
      "Ny fampandrenesana sy ny fametrahana kinova vaovao ihany no angatahina aminao. Azo lavina izy roa, ary mandeha ihany ny app.",
    parts: [
      {
        title: "Aterineto",
        text: "Hijerena raha misy kinova vaovao, sy hakana ny perikopa FJKM vaovao. Ny Baiboly, ny hira, ny litorjia ary ny vavaka dia efa ao anatin’ny app, ka vakina na tsy misy aterineto aza.",
      },
      {
        title: "Fampandrenesana",
        text: "Ho an’ny fampahatsiahivana alefanao ao amin’ny Fikirana : ny andinin-teny isan’andro, sy ny vakiteny ho an’ny ampitso.",
      },
      {
        title: "Fanairana amin’ny ora voafaritra",
        text: "Hahatongavan’ireo fampahatsiahivana ireo amin’ny ora nofidinao.",
      },
      {
        title: "Fandrehetana ny finday",
        text: "Hamerenana ny fampahatsiahivana rehefa avy novonoina ny finday.",
      },
      {
        title: "Fametrahana app",
        text: "Hametrahana ny kinova vaovao rehefa ekenao.",
      },
      {
        title: "Izay tsy angatahina",
        text: "Tsy mila ny toerana misy anao ny app, na ny fifandraisanao, ny fakan-tsary, ny mikrô, na ny rakitrao.",
      },
    ],
  },
  disclaimer: {
    title: "Fampitandremana",
    summary: "Izay azo antenaina amin’ny app",
    opening:
      "Asan’olon-tokana ity app ity. Tsy avy amin’ny FLM, ny FJKM na ny Eglizy Katolika izy, ary tsy misolo tena azy ireo.",
    parts: [
      {
        title: "Ny soratra",
        text: "Nadika avy amin’ny boky sy tranonkala azo vakina ny soratra, dia nohamarinina sy nahitsina. Mety mbola hisy diso tavela : ny boky vita pirinty no arahina raha misy tsy mitovy.",
      },
      {
        title: "Ny fandaharana",
        text: "Mety hiova ny perikopa sy ny fandaharam-pivavahana. Ny fiangonanao no manapaka izay vakina sy atao.",
      },
      {
        title: "Ny tahirinao",
        text: "Ao amin’ny findainao ihany no misy ny ankafizinao, ny lisitrao ary ny marikao. Ny Fikirana no manao tahiry azo averina raha very na nosoloina ny finday.",
      },
    ],
  },
  privacy: {
    title: "Tsiambaratelo",
    summary: "Tsy misy angonina momba anao",
    opening:
      "Tsy misy kaonty, tsy misy dokambarotra, ary tsy misy fanaraha-maso ny fampiasanao ny app. Tsy fantatry ny mpanao azy hoe iza no mampiasa azy na izay vakina ao.",
    parts: [
      {
        title: "Izay voatahiry",
        text: "Ny ankafizinao, ny lisitrao, ny marikao, ny naotinao, ny drafitra famakiana ary ny fikirana dia ao amin’ny findainao. Raha alefanao ny tahirin’i Android, dia raisiny ho ao amin’ny kaontinao manokana koa izany. Voarakitra ao koa ny olana sendra ny app : tsy misy mandray izany raha tsy zarainao.",
      },
      {
        title: "Izay alaina amin’ny aterineto",
        text: "Ny kinova vaovao avy amin’ny github.com, ary ny perikopa avy amin’ny fjkm.mg raha FJKM no fiangonana voafidy. Toy ny amin’ny tranonkala rehetra, dia hitan’ireo ny adiresy IP ampiasainao, fa tsy misy zavatra hafa alefa.",
      },
      {
        title: "Izay zarainao",
        text: "Rehefa mizara hira, andinin-teny na sary ianao, dia ny app nofidinao no mandray azy.",
      },
      {
        title: "Ny famafana",
        text: "Miaraka esorina amin’ny app izay rehetra notahiriziny tao amin’ny finday.",
      },
    ],
  },
  terms: {
    title: "Fepetra fampiasana",
    summary: "Maimaimpoana, ary misokatra ny kaody",
    opening: "Maimaimpoana ny app, ho an’izay rehetra te hamaky, hihira sy hivavaka.",
    parts: [
      {
        title: "Ny kaody",
        text: "Azo jerena, ampiasaina sy ovaina araka ny lisansa MIT ny kaody. Ao amin’ny github.com/Fanilo-Nantenaina/baiboly-sy-fihirana izy.",
      },
      {
        title: "Ny zon’ny mpamorona",
        text: "An’ny mpamorona sy ny fiangonana avy ny hira, ny litorjia ary ny vavaka. Aseho eto ho an’ny fivavahana izy ireo : mila alalana avy amin’ny tompony ny fanontana na ny fivarotana azy.",
      },
      {
        title: "Tsy misy antoka",
        text: "Omena toy izao misy azy izao ny app. Tsy tompon’andraikitra amin’izay mety ho fahadisoana na fahaverezan’ny tahiry ny mpanao azy.",
      },
    ],
  },
};

const browser: Partial<Record<NoticeId, Notice>> = {
  disclaimer: {
    ...app.disclaimer,
    parts: [
      ...app.disclaimer.parts.slice(0, 2),
      {
        title: "Ny tahirinao",
        text: "Ao amin’ity navigateur ity ihany no misy ny ankafizinao, ny lisitrao ary ny marikao. Mety hamafa azy ny iPhone raha tsy apetraka eo amin’ny efijery fandraisana ny app ka tsy nosokafana herinandro. Ny Fikirana no manao tahiry azo averina.",
      },
    ],
  },
  privacy: {
    ...app.privacy,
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
        text: "Indray mandeha isan’andro, dia mangataka rakitra kely iray amin’ny github.com ny app, ary ny isan’ny fangatahana no manisa ny fitsidihana. Hitan’ny github.com ny adiresy IP ampiasainao, fa tsy misy anarana, marika na pejy novakina alefa miaraka aminy.",
      },
      app.privacy.parts[2],
      {
        title: "Ny famafana",
        text: "Voafafa izay rehetra notahiriziny rehefa fafana ny angon’ity tranonkala ity ao amin’ny navigateur, na rehefa esorina ny app.",
      },
    ],
  },
};

export const notices: Notices = { app, browser };
