import { device } from "./device";

export const app = {
  overture: "Fanilon’ny tongotro ny teninao",
  arrivals: {
    coming: "Alaina ny soratra…",
    offline: "Tsy misy aterineto. Ho avy ny soratra rehefa miverina.",
  },
  install: {
    title: `Azo apetraka eo amin’ny ${device}`,
    /** De part et d’autre de l’icône de partage. */
    steps: ["Tsindriana ny", "Partager, avy eo « Sur l’écran d’accueil »."],
    promise: "Hisokatra toy ny app rehetra izy, na tsy misy aterineto aza.",
    moving:
      "Tsy manaraka ho azy izay notehirizinao eto : ny tahiry ao amin’ny Fikirana no mitondra azy any.",
    accept: "Apetraka",
    understood: "Azoko",
  },
  start: {
    label: "Fisokafana",
    welcome: "Tonga soa",
    welcomeBack: "Tonga soa indray",
    page: (page: number, total: number) => `Pejy ${page} amin’ny ${total}`,
    tour: "Izay azo atao",
    ways: {
      ask: "Laharan-kira (452), andinin-teny (Jao 3:16) na teny (fitiavana), ao anaty bara iray.",
      sunday: "Ny vakiteny, ny hira ary ny filaharan’ny fotoam-pivavahana amin’ny andro iray.",
      all: "Vavaka, drafitra famakiana, ankafiziko, lisitra ary fikirana.",
    },
    begin: "Hanomboka",
    goOn: "Hanohy",
    later: "Rehefa avy eo",
    news: (version: string) => `Vaovao ao amin’ny ${version}`,
    update: (version: string) => `Misy kinova vaovao : ${version}`,
  },
  updates: {
    version: (version: string) => `Kinova ${version}`,
    available: "Misy kinova vaovao",
    newVersion: "Kinova vaovao",
    yours: (version: string) => `Ny anao izao : ${version}`,
    current: "Kinova ampiasaina",
    seeNews: "Hijery izay novaina",
    news: "Inona no vaovao",
    update: "Havaozina",
    resume: (progress: string) => `Tohizana ny fanavaozana (${progress})`,
    updating: "Fanavaozana ny app",
    installing: "Apetraka, dia misokatra indray ny app…",
    stop: "Ajanona",
    reopens:
      "Misokatra ho azy eo amin’ny pejy nilaozanao ny app rehefa vita. Voatahiry avokoa ny ankafiziko, ny lisitra, ny marika ary ny fikirana.",
    check: "Hijery raha misy vaovao",
    checking: "Mijery…",
    checksItself:
      "Jeren’ny app ho azy isaky ny misokatra izy, raha misy aterineto. Tsy misy alaina raha tsy ekenao.",
    upToDate: "Efa ny kinova farany no ampiasainao.",
    unreachable: "Tsy azo ny GitHub. Mila jerena ny aterineto.",
    interrupted: "Tapaka ny fakana. Tohizana rehefa misy aterineto.",
    notInstalled: "Tsy tafapetraka ny kinova vaovao.",
  },
  journal: {
    title: "Olana voarakitra",
    note: `Ato amin’ity ${device} ity ihany izy ireo, ary tsy alefa ho azy. Azonao zaraina amin’ny mpanao ny app mba hanamboarana azy.`,
    show: (count: number) => `Hijery ny voarakitra (${count})`,
  },
  about: {
    author: "Nataon’i Fanilo Nantenaina",
    words: `Ny Baiboly, ny fihirana, ny litorjia ary ny vavaka ao anaty ${device} iray : vakiana na aiza na aiza, na tsy misy aterineto aza.`,
    sources: "Loharano",
    sourceList: [
      {
        title: "Baiboly Malagasy 1865",
        detail: "MG-Bible-65, nampitahaina tamin’ny fanontana 1889",
      },
      { title: "Fihirana FFPM, Fanampiny ary Antema", detail: "Fihirana-FFPM, fihirana.org" },
      { title: "Hira sy lamesa katolika", detail: "katolika.org" },
      {
        title: "Perikopa sy mofon’aina",
        detail: "Perikopa FLM, fjkm.mg, fjkmbrest.fr, katolika.org",
      },
      { title: "Litorjia sy vavaka", detail: "Ny bokin’ny fiangonana avy" },
      {
        title: "Piano",
        detail:
          "« Salamander Grand Piano » nataon’i Alexander Holm (CC BY 3.0) : naoty iray isaky ny telo, nohafohezina sy nokelezina",
      },
    ],
    rights:
      "© 2026 Fanilo Nantenaina ny app. An’ny tompony avy kosa ny Baiboly, ny hira, ny litorjia, ny perikopa ary ny vavaka ao anatiny.",
  },
};
