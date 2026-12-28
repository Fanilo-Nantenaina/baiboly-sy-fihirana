import type { VersionNotes } from "../../domain/release";

/** Nouveautés de chaque version, la dernière d’abord. `scripts/release.ps1` les publie aussi sur GitHub. */
export const VERSIONS: VersionNotes[] = [
  {
    version: "0.8.1",
    notes: ["Momba ny app : notsorina, ary tsy mila aterineto intsony"],
  },
  {
    version: "0.8.0",
    notes: [
      "Fiangonana : safidiana amin’ny fisokafana voalohany ny FLM, ny FJKM na ny Katolika",
      "Izay novaina : aseho rehefa misokatra ny kinova vaovao, ary lazaina koa izay kinova azo alaina",
      "Haben’ny soratra : kely kokoa amin’ny finday ; ovaina amin’ny rantsantanana roa, na ao amin’ny Fikirana",
      "Litorjia : voamarika foana ny fizarana vakiana, hatramin’ny farany",
      "Tahiry : lazain’ny app raha tsy voatahiry ny ankafizina, ny lisitra na ny marika",
      "Olana voarakitra : hita ao amin’ny « Momba ny app », ary azo zaraina ; tsy misy alefa ho azy",
    ],
  },
  {
    version: "0.7.0",
    notes: [
      "Fisokafana vaovao : miposaka ny masoandro, misidina ny naoty, soratan-tanana ny anaran’ny app",
      "Hira isaky ny toerana : isaky ny « Hira » ao amin’ny litorjia, dia aroso ny hira mifanaraka",
      "Perikopa manontolo : ny vakiteny sy ny hira mandritra ny taona, ho an’ny fiangonana telo",
      "Vavaka sy fanekem-pinoana : azo tadiavina, tehirizina, zaraina ary aseho amin’ny efijery lehibe",
      "Momba ny app : ny loharano, ny alalana takina, ny tsiambaratelo ary ny fepetra",
      "Fihirana nohitsiana : ny filaharan’ny andininy, ary teny maro diso soratra na banga",
    ],
  },
  {
    version: "0.6.0",
    notes: [
      "Endrika vaovao : maivana, tsy misy sisiny manodidina, misy sary sy soratra vita tanana",
      "Rehetra : ny ankafiziko, ny lisitra, ny drafitra, ny marika ary ny fikirana, avy amin’ny pejy rehetra",
      "Toerana farany : miverina eo amin’ny toerana nilaozanao ny fizarana tsirairay",
      "Filazantsara sy Toriteny : samy manana ny andinin-teniny, ary safidina ny Filazantsara",
      "Efijery lehibe : miankavia ny soratra, mitovy habe ny andininy rehetra",
      "Fanavaozana : tsindry iray dia alaina, apetraka, ary misokatra indray ny app",
    ],
  },
];
