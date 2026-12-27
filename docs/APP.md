# Application

Tauri 2 (Rust) + React/TypeScript sur Android, et la même app dans un navigateur ([App web](#app-web)). Le contenu est embarqué ; seuls le périkopa de la FJKM, publié au fil
des mois, et l’app elle-même se mettent à jour en ligne. Le pourquoi des grands choix est dans
[DECISIONS.md](DECISIONS.md).

## Architecture

- `crates/fihirana-core` — domaine, sans dépendance technique : livres et références, chants, calendrier
  liturgique, périkopa (`lectionary`), liturgie, profil d’église (`profile`), requête unique (`query`,
  avec l’entrée précédente et suivante), tableau des chants d’un culte (`board`), renvois du livre
  (`citations`), chants d’un passage (`related`), citation de versets (`quote`), verset du jour (`daily`), fêtes
  d’un mois (`month`), chants proposés pour un jour (`proposals`), plan de lecture
  (`plan`) : étapes équilibrées en nombre de versets, étape du jour = première non lue, date de fin
  recalculée ; ports `ContentRepository`, `ShelfRepository` (favoris, historique, listes),
  `PlanRepository` et `AnnotationRepository` (couleur et note de chaque verset).
- `crates/fihirana-store` — adaptateurs SQLite des ports : le pack en lecture seule, et `user.sqlite`
  pour les données de l’utilisateur.
- `crates/tauri-plugin-device` — partage d’un texte ou d’une image, écran maintenu allumé, choix de documents,
  widgets et rappels. Ces derniers lisent `agenda.json` et `verses.json`, écrits par l’app à chaque ouverture.
- `crates/fihirana-sources` — lecture des références telles que les Églises les écrivent (abréviations,
  numérotation hébraïque des psaumes) et des pages où la FJKM publie son périkopa ; sert à l’import comme à l’app.
- `crates/fihirana-import` — assainissement des sources et génération de `content/fihirana.sqlite`.
- `crates/fihirana-library` — couche application (`Library`) commune aux deux apps : église choisie, culte, périkopa publié.
- `crates/fihirana-parts` — le même contenu en petits morceaux compressés, lu en mémoire, pour l’app web.
- `crates/fihirana-web` — le moteur en WebAssembly : mêmes commandes que Tauri, données de l’utilisateur en mémoire.
- `crates/fihirana-contract` — les mêmes tests pour chaque adaptateur d’un port, SQLite et navigateur.
- `src-tauri` — commandes Tauri ; le pack est intégré au binaire puis installé dans le dossier de données de l’app à
  chaque nouvelle version du contenu.
- `src-tauri/src/updates` — nouvelles versions de l’app : lecture de la dernière release, téléchargement, vérification.
- `src` — interface : `domain` (types), `infrastructure` (`platform/tauri` ou `platform/web`, que `contract.ts` tient
  semblables), `application` (réglages, navigation, étagère, annotations, gestes), `ui` en atomic design (`atoms`,
  `molecules`, `organisms`, `templates`, `pages`).
- `src/web` — ce qui n’existe que dans le navigateur : lancement, téléchargements, travailleurs.

## Navigation

Tout ce qui s’ouvre est une `Entry` dont `query` est une saisie valide de la barre unique : favoris,
historique, listes et résultats se rouvrent donc par le même chemin (`ReaderPage`). Chaque page est une
`Location` empilée dans l’historique du navigateur, que le bouton retour d’Android dépile ; une surcouche
ouverte (feuille, sélection, projection) se ferme avant.

Dans les onglets Baiboly et Fihirana, `ask` reçoit la portée de l’onglet (`bible`, `hymns`) : la même barre
n’y répond qu’avec leur contenu. Baiboly descend du livre au chapitre, puis au verset ou à l’intervalle ; le
chapitre entier reste à un appui, et s’ouvre au verset déjà lu.

La barre du bas (`Dock`) reste visible sur chaque page ; pendant une lecture, elle se réduit à ses icônes dès que
l’on avance, et revient quand on remonte (`useQuietChrome`). Son dernier bouton, Rehetra, ouvre par-dessus la page
un panneau (`MenuPanel`) qui réunit tout ce qui n’a pas d’onglet : culte à suivre, périkopa entier, prières,
cérémonies de l’Église, plan de lecture, lectures récentes, favoris, listes, marques, réglages, à propos de l’app. Une lecture ouverte depuis une page la recouvre sans
la fermer (`covered` de `Screen`).

### Dernière position

`application/navigation/session.ts` garde la page de chaque onglet, et `scroll.ts` la hauteur de défilement de chaque
page. Revenir sur un onglet y ramène donc exactement, même après un passage par les autres. Rouverte moins de deux
heures après, l’app reprend la page quittée ; plus tard, elle s’ouvre sur l’onglet choisi, ou sur le dernier si
« Toerana farany » est coché dans Fikirana, les autres gardant leur place. Un culte dont la date est passée est oublié.

Le jour montré par Alahady, le recueil et le testament affichés sont gardés aussi (`shownDay.ts`, `useKept`).

## Églises

Le document `profiles` du pack décrit chaque Église : ses recueils (le premier répond à un numéro seul), ses
lectures, sa liturgie, ses chants du moment. `Church` ouvre celle que les réglages ont choisie, et le pack ne
montre plus que ses recueils (`show_only`). Aucun nom d’Église n’est écrit dans le cœur.

Trois façons de fixer les lectures, derrière le même port `Lectionary` :

- `SeriesLectionary` (FLM) : trois séries, une par an. Le profil donne la série d’une année connue (III en
  2026-2027), les autres s’en déduisent ; le lecteur peut en choisir une autre. L’évangile de la série en cours est le
  Toriteny ; le Filazantsara se choisit entre ceux des deux autres séries (`alternative`) ;
- `RomanLectionary` (Katolika) : années A, B, C, dates calculées par `calendar/roman.rs` ;
- `DatedLectionary` (FJKM) : jours publiés un à un. L’app lit les pages publiées une fois par semaine, et chaque
  jour quand il lui reste moins de deux mois de lectures ; sans réseau, elle garde ce qu’elle a. L’Église abrège
  ses titres de mille façons : `fihirana-sources/src/fjkm/title.rs` les écrit en entier, et garde le rang publié.

« Perikopa manontolo » (`LectionaryPage`) montre une année liturgique entière, d’un Avent à l’autre : lectures et
chants de chaque jour, qui s’ouvre d’un appui. `Lectionary::years` donne les années à proposer : celle en cours et les
suivantes quand le cycle les fixe, toutes celles publiées pour la FJKM, la plus récente d’abord.

## Litorjia

La page demande d’abord si la Sainte-Cène a lieu, puis ne montre que les parties de ce culte ; le choix reste
modifiable en tête de page. L’import lit la règle dans le livre : la Sainte-Cène s’ouvre à son titre, et la fin
du culte ordinaire commence à la rubrique « Raha tsy misy fandraisana… » (`occasion` de chaque partie).

Une Église dont la liturgie n’est pas dans le pack n’a pas d’onglet Litorjia.

Une cérémonie à part du culte, comme l’enterrement (Fandevenana), est un `rite` du profil : elle a sa tuile dans
Rehetra et la même présentation que la liturgie (`BookletPage`).

Les passages cités par le livre s’ouvrent en aperçu (`links` de chaque parole, posés à l’import par
`liturgy_sources.rs`).

Dans le fichier d’une liturgie, une ligne `@` marque ce que le jour y apporte (`slots`) : `@ hira` pour un
chant, `@ vakiteny: Testamenta Taloha, Epistily` pour les lectures de ces natures. `@ hira: 242:4 ; 473` donne en
plus les chants que le livre propose, et la strophe à chanter : seule celle-ci s’affiche, le chant entier reste à
un appui.

## Suivre un culte

« Hanaraka ny fotoam-pivavahana », sur la page d’un jour, réunit tout le culte sur une seule page (`WorshipPage`) :
les paroles de la liturgie, les lectures en entier et les chants, chacun à sa place. Un chant se choisit parmi
ceux du jour ou au pavé ; plusieurs numéros saisis d’affilée, comme au tableau, remplissent les places suivantes
dans l’ordre. Le choix est gardé par date et par Église (`application/worship`). Sans liturgie dans le pack, la
page présente les chants puis les lectures (`plainOrder`).

### Chants proposés à chaque place

Chaque `@ hira` porte des thèmes (`Slot.themes`), le plus juste en premier : l’ouverture propose « Fanombohana sy
fiantsoana », la fin du culte « Firavana » puis les chants de bénédiction et du ciel. `core/themes.rs` les remplit
pour le jour : `word` devient les chants qui suivent les lectures, `season` ceux du temps de l’Église. `HymnOffer`
en montre dix, `ThemeSheet` tous ; dans un culte, un appui place le chant, ailleurs il l’ouvre.

## Vavaka sy fanekem-pinoana

Le livre de prières de chaque Église (`vavaka/<église>`) : prières, confessions de foi, professions et vœux. Une prière
est une `Entry` comme un chant : `fjkm apostolika` l’ouvre, elle se cherche, se garde, se partage et se projette.
La recherche répond avec les prières de l’Église choisie, et avec celles des autres si elle n’en a aucune.

## Verset du jour

La liste est écrite à la main dans les sources (`corrections/andinin-teny.txt`) : une référence par ligne, sous
`== andavanandro` ou sous un temps de l’Église (`== advent`, `== passion`…), qui prend alors sa place. L’import
signale toute référence absente de cette Baiboly et repère le titre imprimé dans le premier verset d’un psaume.
`daily::verse` choisit d’après la date seule : accueil, widget et rappel montrent le même verset, hors ligne.

Un verset se partage en texte ou en image (`application/verseImage`) : dessin sur un canevas aux couleurs de
l’apparence, dans la plus grande écriture qui tienne.

## Rappels

La veille d’un dimanche ou d’une fête, et chaque jour pour le verset, à l’heure choisie dans Fikirana. `Reminders`
programme une alarme exacte par rappel, la reprogramme après chaque sonnerie, au redémarrage du téléphone et après
une mise à jour de l’app. Les rappels forment un groupe qui ouvre la page du dernier : celui qu’Android crée de
lui-même ouvrirait l’app sans page.

## Rapprochements

L’import compare une fois pour toutes les textes entre eux (`fihirana-import/src/kinship.rs` : mots rares et
suites de deux mots) et range le résultat dans le pack ; l’app ne fait que le lire, hors ligne.

- **Versets entre eux** : un verset seul doit être presque identique, une suite de versets se confirme
  elle-même, les formules répétées sont écartées. Les renvois imprimés comptent dans les deux sens.
- **Chants et versets** : une strophe qui reprend un verset, ou la référence donnée par le recueil.
- **Chants entre eux** : même partie du recueil, paroles proches, ou chantés ensemble dans le périkopa. Les
  chants d’une Église ne renvoient qu’à ses recueils.
- **Passages et fêtes** : prochaines dates où le périkopa les fait lire, selon l’andiany s’il y en a ; quand les
  lectures sont publiées au fil des mois, les jours passés complètent.
- **Chants proposés** : quand l’Église ne donne pas de chants, ceux qui reprennent les lectures, puis ceux qu’une
  Église au même recueil leur associe (`Pairings::borrowing`) ; ils sont annoncés comme « Hira mifanaraka ».
- **Accueil** : chants du temps de l’Église et de l’heure (`moments`), renouvelés chaque jour. Les plages de
  numéros viennent du profil d’église. La date et l’heure sont relues à chaque retour à l’écran (`useNow`).

## Ouverture

L’icône apparaît dès l’appui, dans la fenêtre Android (`splash_window`, `splash_icon`), avec la couleur de
fond de l’apparence choisie. La page la reprend au même endroit et à la même taille (`.splash` dans
`index.html`) et tourne deux pages du livre. Puis le jour se lève (`Overture`) : le soleil sort derrière les collines,
des notes s’envolent du livre, le nom de l’app s’écrit à la main.

`entrance.ts` conduit la suite par `data-entrance` : `waiting`, `opening` (première réponse du cœur, polices et fin des
pages, 0,9 s au plus pour les données), `dawning` (le lever du jour, qu’un appui abrège), `playing`. À la fin, le paysage
de l’ouverture descend se poser exactement sur celui de l’accueil ; sur une autre page, il s’enfonce. Le premier écran
est dessiné d’avance, presque transparent, et ne fait que glisser. Avec le mouvement réduit, l’icône cède la place sans
animation.

## Présentation

Des surfaces teintées, sans bordure ; seuls la barre du bas et les panneaux portent une ombre, légère. Les couleurs,
rayons et espaces viennent de `tokens.css`, les encres de `appearance/palettes.ts` : chaque palette a son accent, une
encre chaude pour les ornements et une encre d’écriture.

Deux polices embarquées sous licence OFL : Bricolage Grotesque pour les titres et les commandes, Allison pour les mots
manuscrits. Le texte lu garde la police choisie par le lecteur.

Les dessins sont en SVG dans `ui/art` : paysage des Hautes Terres (`Landscape`, jour ou nuit), ravinala, rosace, traits
de pinceau (`Stroke`). Les icônes forment une seule famille au trait (`glyphs.ts`), avec une tache de couleur (`inked`).

Un seul vocabulaire, quel que soit le contenu :

- `TitleBadge` : ce qui se lit (passage, chant, dimanche, office), souligné d’un coup de pinceau ;
- `StanzaBlock`, `LiturgyStepBlock` : strophe numérotée dans la marge, refrain et réponses de l’assemblée sur fond
  teinté ;
- `ContentCard` : un texte et son étiquette ;
- `EmptyState` : le paysage, quand une liste est vide ;
- `.summary` : les résumés du livre, en italique (`--display` : Bell MT si l’appareil l’a, sinon Baskervville, sous
  licence OFL, embarquée).

Les textes affichés emploient le verbe (« sokafana », « vakiana », « hanaraka »), jamais l’impératif, et la ponctuation
française : `ui/wording.test.ts` y veille.

### Grand écran

`Projection` aligne le texte à gauche, première ligne toujours au même endroit, avec le numéro de la strophe ou du
verset dans la marge. `useProjectionSize` mesure les diapositives et retient un corps commun ; un texte isolé, bien plus
long que les autres, est seul à se réduire (`commonSize`).

Les livres numérotés s’écrivent en chiffres romains ; la saisie accepte les deux écritures.

## Pannes

Chaque erreur du moteur est une `Failure` : un code stable et un détail technique. `application/failures.ts` donne la
phrase de chaque code, seule montrée à l’écran. `useAttempt` la dit quand une action échoue, `useAsync` quand une page ne
se charge pas, `useFailures` rattrape ce qui reste, et `Boundary` remplace une page qui ne s’affiche plus sans emporter
les autres.

Chaque panne laisse une trace dans le journal de l’appareil, visible sous « Momba ny app » dès qu’il y en a une. Un arrêt
brutal du moteur s’écrit dans `crash.txt` (`src-tauri/src/crash.rs`) et rejoint le journal à l’ouverture suivante. Dans le
navigateur, un changement qui ne s’enregistre pas est annulé à l’écran : l’app ne montre que ce qui est gardé.

## Sauvegarde

`user.sqlite` porte le numéro de sa dernière migration (`fihirana-store/src/user.rs`). Une nouvelle table ou une nouvelle
colonne s’ajoute à la fin de `MIGRATIONS`, sans rien enlever : la version précédente de l’app doit pouvoir rouvrir la base.

« Tahiry » copie `user.sqlite` entier (`VACUUM INTO`) avec la table `backup_meta` : format, date, réglages.
Toute nouvelle table est donc sauvegardée sans code. La restauration vérifie le fichier, remplace en une
transaction les tables communes, puis les relit ; une table absente de la sauvegarde garde ses données.

## Mise à jour

À chaque ouverture, puis chaque jour au retour à l’écran, l’app lit la dernière release du dépôt GitHub. Une
version plus récente, avec un APK pour ce processeur, s’annonce en tête de l’accueil et par un point sur Rehetra ; sans
réseau, rien ne se dit. Rehetra › Fanavaozana permet aussi de vérifier à la main. Rien ne se télécharge sans un appui.

« Havaozina » fait tout d’un appui, avec une seule barre : téléchargement, installation, réouverture de l’app sur la
page quittée. Le téléchargement reprend là où une coupure l’a laissé, même après une fermeture (`updates/download.rs`),
et le fichier doit avoir la taille et l’empreinte SHA-256 données par GitHub.

L’interface, les règles et les textes tiennent dans une seule bibliothèque du paquet, `libbaiboly_app.so`. À partir
d’Android 10, l’app la sort du paquet reçu, la range dans ses données et la charge à la place de la sienne (`Engine.kt`,
`ShellFactory`) ; `RestartActivity` relance ensuite l’app dans un processus neuf. `Shell.kt` vérifie deux conditions :

- le paquet reçu porte la même signature que l’app installée, contrôlée par Android ;
- il ne change rien d’autre : code Kotlin, ressources, permissions et composants sont identiques.

Quand le code Android change aussi, ou avant Android 10, `Installer.kt` confie le paquet à l’installateur du système, qui
demande l’accord de l’utilisateur. Les données restent dans tous les cas.

Une version posée qui ne parvient pas à s’afficher deux fois de suite est abandonnée pour celle du paquet. Installer un
paquet efface la version posée. Android affiche le numéro du paquet installé, l’app celui de la version chargée.

Publier une version : l’augmenter dans `package.json` et `Cargo.toml`, envoyer le commit, puis

```
pwsh -Command "& ./scripts/release.ps1 -Notes <nouveautés.txt>"
```

Le nom de chaque APK finit par son architecture (`-arm64.apk`) : l’app choisit le sien d’après cette fin. Une copie du
projet suit ses propres releases avec `BAIBOLY_RELEASES`, l’adresse `releases/latest` de son API, définie à la compilation.

## Construire

```
cargo run --release -p fihirana-import -- <dossier-sources> content
pnpm install
pnpm tauri dev
```

### Contrôles

À chaque envoi, `check.yml` vérifie le code, les tests, les dépendances et le site construit, sur un contenu inventé :

- `src/architecture.test.ts` : chaque couche ne connaît que celles qu’elle a le droit de connaître ;
- `src/infrastructure/contract.test.ts` : mêmes commandes, mêmes arguments et mêmes codes d’erreur des trois côtés ;
- `fihirana-web/examples/answers.rs` : les types de l’interface face à de vraies réponses du moteur ;
- `e2e` : les parcours essentiels dans Chromium et WebKit.

```
cargo run -p fihirana-import --example sample -- content    # le contenu inventé, si `content` n’existe pas
pnpm check
pnpm web && pnpm e2e
```

`release.ps1` et `web:publish` refusent un commit dont ce contrôle n’est pas réussi.

### Android

Android : SDK Android, NDK et cibles Rust Android installés, puis `pnpm tauri android init` et
`pnpm tauri android dev`.

## App web

La même interface dans un navigateur, à l’adresse <https://fanilo-nantenaina.github.io/baiboly-sy-fihirana/>, et sur
l’écran d’accueil d’un iPhone (Safari 15 ou plus récent). Elle est faite pour les connexions lentes ou qui tombent :

- **Peu à télécharger.** La page tient en 5 Ko. Elle va chercher un seul fichier de 233 Ko qui contient l’interface, les
  scripts, le moteur et le catalogue, compressés ensemble (LZMA). Preact y remplace React. Les textes suivent un à un,
  ceux que la page attend d’abord, puis ceux de l’Église choisie ; moins de 2 Mo en tout.
- **Rien ne se perd.** Un téléchargement coupé reprend où il en était ; celui de l’app, même après avoir fermé la page.
  Chaque fichier porte l’empreinte de son contenu et se vérifie à l’arrivée.
- **Les textes avant les polices** quand la première ouverture traîne (`SLOW_MS`).
- **Hors ligne ensuite.** Un service worker sert l’app sans réseau. À chaque ouverture, il cherche une version plus récente
  et n’en télécharge que les fichiers changés ; elle s’affiche à l’ouverture suivante.
- **Économie de données.** Si le navigateur la demande, seuls les textes ouverts se téléchargent ; Fikirana › Tsy misy
  aterineto propose le reste.

Un morceau manquant arrête la question en cours : le moteur dit lesquels il lui faut (`needed`, sans quoi rien ne s’affiche ;
`useful`, dont il peut se passer), le travailleur les apporte et la repose. Une recherche faite avant l’arrivée de tous
les textes le dit, puis se complète.

Favoris, listes, marques et plan restent dans le navigateur (IndexedDB). Le navigateur n’offre ni widget ni rappel, et les
sauvegardes des deux apps ne sont pas interchangeables. Le périkopa de la FJKM se met à jour avec le site.

Safari 15 ne connaît pas `color-mix` : tous les mélanges sont dans `tokens.css`, et `platform/web/colors.ts` les y calcule.

```
pnpm web            # construit le site dans dist-web, à partir de content/web
pnpm web:serve --rate 8 --latency 600 --drop 40    # le sert comme une mauvaise connexion
pnpm web:publish    # le construit et le met en ligne, une fois le commit envoyé
```

Les textes ne sont pas dans Git : `web:publish` dépose le site dans la préversion « web », que le workflow
`site.yml` met en ligne.
