# Baiboly sy Fihirana

[Malagasy](README.md) · **Français**

Application Android et web pour lire la Baiboly et chanter le Fihirana, **sans connexion Internet**.

## L’essayer

- **Android** : l’APK de la [dernière version](https://github.com/Fanilo-Nantenaina/baiboly-sy-fihirana/releases/latest).
- **iPhone, ordinateur, ou sans rien installer** : <https://fanilo-nantenaina.github.io/baiboly-sy-fihirana/>. La
  première ouverture télécharge environ 0,5 Mo, puis les textes arrivent (moins de 2 Mo en tout) et l’app s’ouvre sans
  réseau. Sur iPhone, Partager › Sur l’écran d’accueil l’installe.

## Pourquoi

Les applications existantes ne conviennent pas : interface pénible, lecture peu accessible,
impossible d’afficher plusieurs passages à la fois, orientées vers une seule Église, pas de
Perikopa, contenus qui exigent Internet, trop lentes quand on est pressé à l’église.

L’objectif est la simplicité et la rapidité :

- **Une seule barre de saisie** : `452` ouvre le cantique, `Jao 3:16` ouvre le verset, `fitiavana`
  lance la recherche.
- **Plusieurs passages à la suite** : `Jao 3:16-21; Sal 23; 1 Kor 13:4-7` se lit d’un seul tenant.
- **Balayage** : un geste passe au chapitre ou au chant voisin.
- **Versets choisis** : toucher des versets, puis les copier, les partager ou les garder.
- **Listes** : les chants d’un culte, préparés à l’avance et parcourus dans l’ordre.
- **Trois langues** : l’interface en malgache, en français ou en anglais ; les textes restent en malgache.
- **Lisible** : texte agrandissable, contrastes nets, thème clair ou sombre, compatible TalkBack.
- **Perikopa et Litorjia** : les lectures et les chants du dimanche, et l’ordre du culte.
- **Rehetra** : favoris, listes, plan de lecture, marques et réglages, à un appui depuis chaque page.
- **Dernière position** : chaque onglet se retrouve là où on l’a laissé, même après avoir fermé l’app.
- **Mise à jour intégrée** : l’app signale une nouvelle version à l’ouverture, la télécharge, l’installe et se rouvre.
- **Suivre un culte** : la liturgie, les lectures et les chants du jour sur une seule page, chacun à sa place.
- **Le solfa de la liturgie FLM** : chaque partie chantée avec ses notes et ses paroles, à écouter voix par voix, avec
  transposition, tempo et métronome.
- **Un chant à chaque place** : à chaque « Hira » de la liturgie, les chants qui conviennent, jusqu’à la sortie du culte.
- **Perikopa entier** : toutes les lectures et tous les chants de l’année, d’un Avent à l’autre.
- **Prières et confessions de foi** : celles de chaque Église, à lire, à garder ou à projeter.
- **Verset du jour** : à l’accueil, en widget ou en rappel, à envoyer en texte ou en image.
- **Grand écran** : chants et versets affichés en plein écran, strophe par strophe.

## Trois Églises

L’Église se choisit dans les réglages ; les recueils, les lectures et la liturgie suivent :

- **FLM** : Fihirana FFPM, Fanampiny, Antema, Perikopa et Litorjia FLM, sacrements et cérémonies.
- **FJKM** : Fihirana FFPM, Fanampiny, Antema, Perikopa et Litorjia FJKM, mofon’aina du jour. Le Perikopa et le
  mofon’aina sont les seuls contenus reçus en ligne, car la FJKM les publie au fil du temps.
- **Katolika** : lectures des dimanches et des fêtes (années A, B, C), la messe, et les chants repérés par leur
  page dans les livres.

## Fidèle aux textes anciens

L’auteur de ce dépôt a fait le choix de **conserver les traductions et les usages anciens**, qu’il
juge les plus exacts et qui n’ont pas besoin des « améliorations » d’aujourd’hui :

- La **Baiboly Malagasy 1865**.
- Les **paroles du Fihirana** telles qu’imprimées dans le recueil, sans modification.
- Le traitement des textes se limite à un **nettoyage**, jamais à une réécriture : versets saisis en
  double, notes mêlées au texte, refrains abrégés en « sns ».

## Contenu du dépôt

- `crates/fihirana-import` : outil qui nettoie les sources et produit les textes propres, avec un
  rapport (ce qui a été corrigé, ce qui doit être relu).
- `crates`, `src-tauri`, `src` : l’application, sur Android et dans un navigateur.

```
cargo run --release -p fihirana-import -- <dossier-sources> content
```

## Les textes

Les textes de la Baiboly et du Fihirana **ne sont pas dans ce dépôt** : seul le code y figure.
Sources utilisées, avec nos remerciements à leurs auteurs :

- [MG-Bible-65](https://github.com/Rohan29-AN/MG-Bible-65) : Baiboly Malagasy 1865.
- [Fihirana-FFPM](https://github.com/Rohan29-AN/Fihirana-FFPM) : Fihirana FFPM, Fanampiny, Antema.
- [fjkm.mg](https://www.fjkm.mg/perikopa/), [fjkmbrest.fr](https://fjkmbrest.fr/perikopa/) : Perikopa FJKM.
- [katolika.org](https://katolika.org) : chants, lectures, messe.

## Licence

[MIT](LICENSE), pour le code uniquement.
