# Application

Tauri 2 (Rust) + React/TypeScript. Le contenu est embarqué ; seul le périkopa de la FJKM, publié au fil
des mois, se met à jour en ligne.

## Architecture

- `crates/fihirana-core` — domaine, sans dépendance technique : livres et références, chants, calendrier
  liturgique, périkopa (`lectionary`), liturgie, profil d’église (`profile`), requête unique (`query`,
  avec l’entrée précédente et suivante), tableau des chants d’un culte (`board`), renvois du livre
  (`citations`), chants d’un passage (`related`), citation de versets (`quote`), plan de lecture
  (`plan`) : étapes équilibrées en nombre de versets, étape du jour = première non lue, date de fin
  recalculée ; ports `ContentRepository`, `ShelfRepository` (favoris, historique, listes),
  `PlanRepository` et `AnnotationRepository` (couleur et note de chaque verset).
- `crates/fihirana-store` — adaptateurs SQLite des ports : le pack en lecture seule, et `user.sqlite`
  pour les données de l’utilisateur.
- `crates/tauri-plugin-device` — partage Android, écran maintenu allumé, choix de documents et widget du
  dimanche à venir (il lit `agenda.json`, écrit par l’app à chaque ouverture).
- `crates/fihirana-sources` — lecture des références telles que les Églises les écrivent (abréviations,
  numérotation hébraïque des psaumes) et des pages où la FJKM publie son périkopa ; sert à l’import comme à l’app.
- `crates/fihirana-import` — assainissement des sources et génération de `content/fihirana.sqlite`.
- `src-tauri` — couche application (`Library`) et commandes Tauri ; le pack est intégré au binaire puis
  installé dans le dossier de données de l’app à chaque nouvelle version du contenu.
- `src` — interface : `domain` (types), `infrastructure` (appels Tauri), `application` (réglages,
  navigation, étagère, annotations, gestes), `ui` en atomic design (`atoms`, `molecules`, `organisms`, `templates`, `pages`).

## Navigation

Tout ce qui s’ouvre est une `Entry` dont `query` est une saisie valide de la barre unique : favoris,
historique, listes et résultats se rouvrent donc par le même chemin (`ReaderPage`). Chaque page est une
`Location` empilée dans l’historique du navigateur, que le bouton retour d’Android dépile ; une surcouche
ouverte (feuille, sélection, projection) se ferme avant.

Dans les onglets Baiboly et Fihirana, `ask` reçoit la portée de l’onglet (`bible`, `hymns`) : la même barre
n’y répond qu’avec leur contenu. Baiboly descend du livre au chapitre, puis au verset ou à l’intervalle ; le
chapitre entier reste à un appui, et s’ouvre au verset déjà lu.

## Églises

Le document `profiles` du pack décrit chaque Église : ses recueils (le premier répond à un numéro seul), ses
lectures, sa liturgie, ses chants du moment. `Church` ouvre celle que les réglages ont choisie, et le pack ne
montre plus que ses recueils (`show_only`). Aucun nom d’Église n’est écrit dans le cœur.

Trois façons de fixer les lectures, derrière le même port `Lectionary` :

- `SeriesLectionary` (FLM) : trois séries, une par an. Le profil donne la série d’une année connue (III en
  2026-2027), les autres s’en déduisent ; le lecteur peut en choisir une autre ;
- `RomanLectionary` (Katolika) : années A, B, C, dates calculées par `calendar/roman.rs` ;
- `DatedLectionary` (FJKM) : jours publiés un à un. L’app lit les pages publiées une fois par semaine, et chaque
  jour quand il lui reste moins de deux mois de lectures ; sans réseau, elle garde ce qu’elle a. L’Église abrège
  ses titres de mille façons : `fihirana-sources/src/fjkm/title.rs` les écrit en entier, et garde le rang publié.

## Litorjia

La page demande d’abord si la Sainte-Cène a lieu, puis ne montre que les parties de ce culte ; le choix reste
modifiable en tête de page. L’import lit la règle dans le livre : la Sainte-Cène s’ouvre à son titre, et la fin
du culte ordinaire commence à la rubrique « Raha tsy misy fandraisana… » (`occasion` de chaque partie).

Une Église dont la liturgie n’est pas dans le pack n’a pas d’onglet Litorjia.

## Rapprochements

L’import compare une fois pour toutes les textes entre eux (`fihirana-import/src/kinship.rs` : mots rares et
suites de deux mots) et range le résultat dans le pack ; l’app ne fait que le lire, hors ligne.

- **Versets entre eux** : un verset seul doit être presque identique, une suite de versets se confirme
  elle-même, les formules répétées sont écartées. Les renvois imprimés comptent dans les deux sens.
- **Chants et versets** : une strophe qui reprend un verset, ou la référence donnée par le recueil.
- **Chants entre eux** : même partie du recueil, paroles proches, ou chantés ensemble dans le périkopa. Les
  chants d’une Église ne renvoient qu’à ses recueils.
- **Passages et fêtes** : prochaines dates où le périkopa les fait lire, selon l’andiany s’il y en a ; quand les
  lectures sont publiées au fil des mois, les jours passés complètent.
- **Accueil** : chants du temps de l’Église et de l’heure (`moments`), renouvelés chaque jour. Les plages de
  numéros viennent du profil d’église. La date et l’heure sont relues à chaque retour à l’écran (`useNow`).

## Ouverture

L’icône apparaît dès l’appui, dans la fenêtre Android (`splash_window`, `splash_icon`), avec la couleur de
fond de l’apparence choisie. La page la reprend au même endroit et à la même taille (`.splash` dans
`index.html`), tourne deux pages du livre, puis la laisse monter en s’effaçant pendant que le premier écran
prend sa place, rang par rang (`entrance.css`).

`enter()` attend la première réponse du cœur, les polices et la fin des pages, 0,9 s au plus pour les données.
Le premier écran est dessiné d’avance, presque transparent, et ne fait que glisser. La fenêtre garde l’icône
jusqu’à la première image de la page. Avec le mouvement réduit, l’icône cède la place sans animation.

## Présentation

Un seul vocabulaire, quel que soit le contenu :

- `TitleBadge` : l’étiquette de ce qui se lit (passage, chant, dimanche, office) ;
- `ContentCard` : le texte, avec son étiquette posée sur le bord (strophe, voix, nature de la lecture) ;
- `.summary` : les résumés du livre et les titres, en italique (`--display` : Bell MT si l’appareil l’a,
  sinon Baskervville, sous licence OFL, embarquée) ;
- `.list`, `LinkCard`, `Pager` : ce qui s’ouvre.

Les livres numérotés s’écrivent en chiffres romains ; la saisie accepte les deux écritures.

## Sauvegarde

« Tahiry » copie `user.sqlite` entier (`VACUUM INTO`) avec la table `backup_meta` : format, date, réglages.
Toute nouvelle table est donc sauvegardée sans code. La restauration vérifie le fichier, remplace en une
transaction les tables communes, puis les relit ; une table absente de la sauvegarde garde ses données.

## Construire

```
cargo run --release -p fihirana-import -- <dossier-sources> content
pnpm install
pnpm tauri dev
```

Android : SDK Android, NDK et cibles Rust Android installés, puis `pnpm tauri android init` et
`pnpm tauri android dev`.
