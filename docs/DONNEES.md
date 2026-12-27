# Données : sources, assainissement, format canonique

## Lancer l’import

```
cargo run --release -p fihirana-import -- <dossier-sources> content
```

`<dossier-sources>` contient `MG-Bible-65/MG65.SQLite3`, `Fihirana-FFPM/*.json` et, facultatif,
`corrections/*.json` : chants saisis depuis le livre, au format de la source, qui remplacent ou
complètent ceux du même numéro : strophes manquantes ou soudées, et les chants 815 et 816, absents de la source,
qui y décalait les suivants jusqu’à 819. La sortie
`content/` (hors Git) contient le contenu canonique et `RAPPORT.md` : ce que l’outil a corrigé seul,
et ce qu’il faut relire à la main.

## Règles — Baiboly 1865

| Règle                                                                                                                                                                           | Pourquoi                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Retirer la copie du dernier verset à la fin de l’avant-dernier                                                                                                                  | Défaut du module source, présent dans **les 1 189 chapitres**                                                                                                                                                           |
| Séparer les balises `<n>[…]</n>`                                                                                                                                                | Elles mélangent intertitres, notes de traduction et gloses                                                                                                                                                              |
| Intertitre = en tête de verset, ou « Ny … » en fin de verset (il annonce alors le verset suivant)                                                                               | Position des sections dans la 1865                                                                                                                                                                                      |
| Note = « Na : », « Gr. », « Heb. », « Ampio hoe », glose en minuscule, « Nom = sens »                                                                                           | Notes et gloses de la 1865                                                                                                                                                                                              |
| Verset entièrement entre balises = texte, gardé entre crochets                                                                                                                  | Passages absents de certains manuscrits (Jao 8:1-11…)                                                                                                                                                                   |
| Balises imbriquées réunies en une note ; intertitre non fermé arrêté à la fin de sa phrase ; fermeture orpheline rendue à la référence (`(Sal. 95. 11).`) ou supprimée          | Saisie abîmée dans la source                                                                                                                                                                                            |
| Chiffre isolé dans le texte retiré (`an'1 Enoka` → `an’i Enoka`, `Hidina2` → `Hidina`), en-tête de page « Jos 14 : » compris                                                    | La 1865 écrit les nombres en lettres ; les références entre parenthèses et les notes gardent les leurs                                                                                                                  |
| Paragraphes et vers repris de l’édition imprimée de 1889 (`corrections/baiboly-mise-en-page.txt`) : rang du mot, puis `p` (paragraphe), `l` (vers) ou `s` (vers après un blanc) | La source ne garde aucun retour à la ligne ; seul l’emplacement est repris, jamais le texte                                                                                                                             |
| Titres perdus par la source repris de l’édition imprimée de 1889 (`corrections/baiboly-lohateny.txt`), orthographe alignée sur le texte (`amy ny` → `amin’ny`)                  | La source n’a aucun titre dans les quatre Évangiles ni dans Nehemia, et en place un au mauvais chapitre                                                                                                                 |
| Corrections ponctuelles, verset par verset, dans `bible/corrections_table.rs`                                                                                                   | Coquilles et fautes de reconnaissance de caractères certaines (« Harnatita » pour « Hamatita », mots coupés) ; noms propres et variantes d’époque intacts, les cas douteux sont tranchés par l’édition imprimée de 1889 |
| Ponctuation mal lue (`hariva. ary` → `hariva, ary`) dans `bible/punctuation_table.rs`                                                                                           | Seulement quand l’édition imprimée de 1889 montre l’autre signe                                                                                                                                                         |

## Règles — Fihirana

| Règle                                                                                                                                                  | Pourquoi                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Titres de partie lus dans `corrections/fizarana-<recueil>.txt` : chiffre romain pour une partie, `titre (premier-dernier)` pour une section            | Le livre les imprime au-dessus des chants ; la source n’en garde que quelques-uns, collés au chant précédent                                          |
| Refrain : bloc `fiverenany`, ou fin de la strophe 1 rappelée par « … ..sns. »                                                                          | Le livre imprime le refrain une fois, puis l’abrège                                                                                                   |
| `refrain_after` sur chaque strophe concernée                                                                                                           | L’app peut réafficher le refrain en entier                                                                                                            |
| Refrain imprimé comme strophe numérotée : la strophe garde son numéro et sert de refrain aux strophes qui la rappellent                                | Numérotation du livre conservée                                                                                                                       |
| Refrain dont les premiers mots ouvrent aussi la strophe 1 : il commence à la reprise de ces mots                                                       | « Hoderaiko lalandava… Hoderaiko, hoderaiko… »                                                                                                        |
| Rappel du début de la strophe elle-même : écrit en entier quand une strophe du chant l’imprime en entier                                               | Chant 813                                                                                                                                             |
| Strophe ou « Fiv : » collés dans la strophe précédente : séparés                                                                                       | Chants 366 et Fanampiny 16                                                                                                                            |
| Rappel que la source ne permet pas de compléter : laissé tel qu’imprimé, listé                                                                         | Aucun texte inventé                                                                                                                                   |
| Titre de section du livre (en capitales) ou filet « ----oOo---- » collé à la fin de la dernière strophe : retiré                                       | Mise en page, pas le chant ; un vers en capitales sans ligne vide avant lui est gardé                                                                 |
| Marque de reprise abîmée (`;,:`, `:,;`) rétablie en `:,:`                                                                                              | Une seule marque existe dans le livre                                                                                                                 |
| Espace avant une virgule ou un point retirée, espace manquante après une virgule ajoutée                                                               | « Kristy ,Tompo », « tsitoha,inty »                                                                                                                   |
| Fautes de reconnaissance de caractères corrigées strophe par strophe dans `hymns/corrections_table.rs`                                                 | Seulement les certaines, orthographe ancienne gardée ; les autres sont listées dans `corrections/fihirana-a-relire.txt`                               |
| Vers faux d’un mot, rétabli d’après les autres copies du recueil dans `hymns/verse_corrections_table.rs`                                               | Seulement avec une preuve : le nombre de syllabes des autres strophes, la grammaire ou le verset cité. « Ny soa arý ? » → « Ny soa be arý ? » (309:4) |
| Strophes remises dans l’ordre du livre : `hymns/stanza_order.rs`                                                                                       | Chants 230, 300 et 315, mêlés par la numérisation                                                                                                     |
| Une correction qui ne trouve plus son texte ou sa strophe est signalée dans `RAPPORT.md`                                                               | La source change ; une correction perdue ne se verrait pas                                                                                            |
| Ligne vide dans une strophe gardée comme séparation, ignorée par l’index de recherche                                                                  | Couplets longs du livre                                                                                                                               |
| Première strophe d’une seule ligne (« (Maintimolaly) », « (Hira Paska) ») : mention `subtitle` du chant ; les strophes sont renumérotées à partir de 1 | La source compte comme strophe la mention imprimée sous le numéro                                                                                     |
| « Fizarana II » ou « (Manaraka ny faharoa) » à la fin d’une strophe : intertitre `heading` de la strophe suivante                                      | Chants 282 et 819                                                                                                                                     |
| Strophes vides supprimées, numéros manquants ou en double listés                                                                                       | Contrôle de complétude                                                                                                                                |
| Vers coupé par la largeur de la page recollé (`hymns/wrap.rs`) : suite en minuscule, article ou élision en fin de ligne, nom propre seul sur sa ligne  | La source garde les retours à la ligne de la colonne imprimée                                                                                         |
| Vers coupé juste avant une majuscule : chant, strophe et endroit dans `hymns/cuts_table.rs`                                                            | Aucune règle ne le distingue d’un vrai vers ; chaque coupe est confirmée par une autre copie du recueil ou par les strophes sœurs                     |
| Le refrain commence là où la strophe 1 atteint la longueur des autres strophes                                                                         | Chant 693 : la strophe finit par les mots qui ouvrent le refrain                                                                                      |
| Auteur entre parenthèses à la fin du chant : `note` du chant (`hymns/credit.rs`)                                                                       | Fanampiny                                                                                                                                             |
| « (Vakiteny …) », « (Vakio …) » : intertitre `heading` de la strophe suivante                                                                          | Chants 103 et 772                                                                                                                                     |
| Strophe dont le nombre de vers s’écarte de celui des autres : listée dans `RAPPORT.md` (`hymns/checks.rs`)                                             | Une strophe trop longue en cache souvent deux                                                                                                         |

## Règles communes (texte)

Tirets conditionnels supprimés, apostrophes unifiées (’), espaces fusionnées. La ponctuation est française : une
seule règle, `fihirana-core/src/punctuation.rs`, sert à l’import comme aux périkopa lus en ligne. Elle met une espace
insécable avant `:` et une fine insécable avant `; ! ?`, rien avant `, . …`, une espace après ; `...` devient `…`, un trait
d’union entre deux espaces devient un tiret, et de deux signes qui se suivent (`, .`) il reste le plus fort. Sont
exclus les références (`3:16`) et les marques de reprise `:,:`. Guillemets droits rendus « français », avec une espace
insécable à l’intérieur. Une apostrophe d’élision touche le mot suivant (`an’ny`).

Les chants catholiques imitent au clavier les signes du livre (`hymns/katolika/marks.rs`) : une accolade, dont le site
fait un `)` au bout de chaque vers, réunit le groupe entre crochets, `[…] (indroa)` ; `>>` et `-"-`, qui reprennent la
ligne du dessus, s’écrivent `— ″ —`.

Toute référence biblique s’écrit de la même façon, d’où qu’elle vienne (`citation_style.rs`) :

| Imprimé                                           | Écrit                   |
| ------------------------------------------------- | ----------------------- |
| `Asa. 1, 13-14`, `Asa 1 : 13-14`, `Asa. 1. 13-14` | `Asa. 1:13-14`          |
| `Isa. 28. 11,12`                                  | `Isa. 28:11, 12`        |
| `Asa. 6.8-15,7.55-60`                             | `Asa. 6:8-15 ; 7:55-60` |
| `2 Sam. 7.14.`                                    | `II Sam. 7:14`          |
| `Lev. XXII. 28` (notes de la Baiboly)             | `Lev. 22:28`            |

Les noms de livres restent ceux de chaque Église (`Jao.` ou `Jn.`).

## Périkopa

`corrections/perikopa-flm.txt`, saisi depuis le livre :

```
== Alahady I amin’ny Advento
T.T. Jer. 33.14-18
I.   Rom. 13.11-14 ; 378 42 50 37 | Mat. 21.1-9 ; 44 38 39 173
I-III. <même lecture pour les trois séries>
       | <autre évangile pour la même série> ; 53-82 (Toriteny) 67
= <dimanche dont on reprend les lectures>
> note
```

L’app lit chaque évangile selon l’année : celui de la série en cours est le Toriteny, ceux des deux autres séries sont
proposés au choix comme Filazantsara. Quand le livre le dit lui-même,
`(Filazantsara)` ou `(Toriteny)`, sa mention l’emporte.

Tout élément suivi de `?` est écarté de la sortie et listé dans le rapport.
Une fête du calendrier absente du fichier est aussi signalée. Le livre ne dit rien du dimanche entre le Nouvel An et
l’Épiphanie : « Alahadin’ny Epifania » y reprend les lectures d’« Epifania », comme les FLM les publient.

`corrections/perikopa-katolika.txt`, une ligne par année ; trois colonnes quand la lecture II manque :

```
== Alahady II amin’ny Fiaviana
A. Iz. 11:1-10 | Sal. 72:1-2,7-8 | Rom. 15:4-9 | Mt. 3:1-12
```

Les psaumes y suivent la numérotation hébraïque : le titre y compte comme verset. `references.rs` les ramène à la
numérotation de la 1865. Un livre que la 1865 n’a pas (Fahendrena, Eklesiastika…) garde sa référence, marquée `absent`.

`Perikopa-FJKM/*.html` : pages publiées par la FJKM (fjkm.mg, fjkmbrest.fr). Pour un même jour, fjkm.mg prévaut.
Une fête publiée à une date qui n’est pas la sienne est remise à sa date (`feast_dates.rs`) : Pâques 2018, Ascension 2018.

## Hira katolika

`Fihirana-Katolika/hira.json` : `[{ id, title, books: [[livre, page]], categories, text }]`.

| Règle                                                                                                | Pourquoi                                                                                                   |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Un chant est repéré par sa page ; le deuxième d’une même page s’écrit « 123b »                       | Les livres catholiques n’ont pas de numéros                                                                |
| Le chant figure dans chacun de ses livres ; un seul exemplaire (`twin = 0`) compte dans la recherche | Un chant se trouve souvent dans plusieurs livres                                                           |
| Bloc en gras, ou annoncé par « Fiv : » : refrain ; placé avant la strophe 1, il ouvre le chant       | Mise en page des livres                                                                                    |
| Lettres mal reconnues par le site : règles et mots certains dans `hymns/katolika/misreadings.rs`     | « lzao » → « Izao », « lanao » → « Ianao » : aucun mot malgache ne commence par « l » suivi d’une consonne |
| Page inconnue : « Hira hafa », avec le numéro de la source                                           | Aucune page inventée                                                                                       |

## Litorjia

`corrections/litorjia-<église>.txt`, et `corrections/<cérémonie>-<église>.txt` pour une cérémonie à part du culte
(`fandevenana-fjkm.txt`), saisis depuis le livre :

```
=== NY FOMBAM-PIVAVAHANA ALAHADY MARAINA
== 4. FANKALAZANA (Gloria)
! rubrique
♪ Dô dia Ab 4/4
P♪: ligne chantée / ligne suivante
F: Amena.
```

Voix : `P` pastora ou pretra, `F` fiangonana ou vahoaka, `PF` ensemble, `K` mpitarika ou mpamaky teny, `V` prière que le livre n’attribue à personne, `♪:` chant ; `♪` après la
voix : chanté, avec la tonalité de la ligne `♪` qui précède. Une ligne `[ … ]` à l’intérieur d’une parole est un geste :
`P♪: dia nandray mofo, / [Dia raisin’ny pastora ny lovia.] / ary hoy Izy…`. Une ligne qui s’arrête sur « ny » ou « sy » est
signalée dans le rapport.

« Raha tsy misy Fandraisana dia hodinganina ny laharana faha-15-20 » dit quelles parties vont avec la Sainte-Cène ; celles
qui suivent terminent le culte où elle n’a pas lieu.

`@ hira` marque la place d’un chant du jour, `@ vakiteny: Testamenta Taloha, Epistily` celle des lectures de ces
natures, écrites comme dans le périkopa de la même Église. `@ hira: 242:4 ; 501:4, 5 ; 473` nomme les chants que le livre
propose, avec les strophes à chanter. Un chant ou un verset cité qui n’existe pas est signalé dans le rapport.

`hymn_places.rs` dit ce qui se chante à chaque `@ hira`, dans l’ordre du livre : les thèmes sont les sections du FFPM, et
les moments de la messe pour les recueils catholiques. Une place ajoutée sans thème est signalée dans le rapport.

## Vavaka

`corrections/vavaka-<église>.txt`, avec les signes de la litorjia :

```
=== Fanekem-pinoana
== apostolika | Fanekem-pinoana voalohany | Apostolika
V: Mino an’Andriamanitra Ray Tsitoha, / Mpanao ny lanitra sy ny tany aho,
```

`===` ouvre un groupe, `==` une prière : identifiant, titre, précision. Chaque `V:` est un paragraphe.

## Versets du jour

`corrections/andinin-teny.txt`, une référence par ligne :

```
== andavanandro
Jaona 3:16
== advent
Isaia 40:3
```

Les listes portent le nom d’un temps de l’Église (`advent`, `christmas`, `year_end`, `new_year`, `passion`,
`easter`, `ascension`, `pentecost`) ; `andavanandro` sert le reste de l’année. L’ordre du fichier est celui des
jours. Une référence absente de la 1865 est listée dans le rapport.

## Pack de l’application

`content/fihirana.sqlite` regroupe tout le contenu pour l’app, hors ligne : livres et versets, recueils et
chants, documents (`profiles`, `perikopa/<église>`, `litorjia/<église>`, `<cérémonie>/<église>`, `vavaka/<église>`, `andininy`) et un index plein texte FTS5 insensible aux accents.
Le schéma est dans `crates/fihirana-store/src/schema.rs`.

Essai en ligne de commande :

```
cargo run --release -p fihirana-store --example ask -- content/fihirana.sqlite "Jao 3:16-21; Sal 23"
```

Une seule saisie suffit : un numéro (`452`, `fan 12` ou `ff 12`, `a 3`) ouvre le chant, une ou plusieurs références
séparées par `;` ouvrent les passages ensemble, tout autre texte lance la recherche.

## Morceaux de l’app web

L’import écrit aussi `content/web` : le même contenu en une cinquantaine de fichiers compressés (PPMd), de 5 à 60 Ko, et
leur liste dans `parts.json`. Un chant repris d’un autre recueil renvoie à l’original au lieu d’être répété. Le nom de
chaque fichier porte l’empreinte de son contenu.

`cargo test --release -p fihirana-import --test parity -- --ignored` compare les deux formes : textes, renvois et
recherches doivent être identiques.

## Format canonique

- `baiboly/livres.json` : index (id OSIS, ordre, nom, titre 1865, abréviation, alias, nb de chapitres).
- `baiboly/<OSIS>.json` : `chapters[].verses[] = { n, text, heading?, notes? }`.
- `perikopa/flm.json` : `[{ name, old_testament?, same_as?, readings[] = { series, epistle, gospels[] }, notes? }]` ; une lecture : `{ reference, label?, hymns, hymn_ranges? }`.
- `perikopa/fjkm.json` : `[{ date, name, cause?, theme?, readings[] = { kind, reference } }]`.
- `perikopa/katolika.json` : `[{ name, years[3] = readings[] }]`, dans l’ordre A, B, C.
- `litorjia/<église>.json` : `[{ title, sections[] = { title, occasion?, steps[] = { voice, sung, key?, lines, gestures?, links? }, slots[]? } }]` ; `gestures` donne le rang des lignes de geste, `links` les passages cités, `slots` les places des chants et des lectures. `fandevenana/<église>.json` a la même forme.
- `fihirana/<recueil>.json` : `hymns[] = { number, first_line, stanzas[] = { n, lines, refrain_after }, refrain?, refrain_first }` ;
  `n = 0` pour une strophe sans numéro.

Les noms, titres, abréviations et alias des livres sont définis dans `bible/books.rs`.

Une correction ponctuelle dont le texte source n’est plus trouvé est signalée dans `RAPPORT.md`
(« correction sans objet »).

Le document `profiles` décrit les profils d’église : `[{ id, name, short, hymnals, lectionary = { cycle,
title, document }, liturgy ? = { document, pastor, assembly, leader }, moments }]`.
