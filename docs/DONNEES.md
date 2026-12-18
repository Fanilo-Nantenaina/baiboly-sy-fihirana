# Données : sources, assainissement, format canonique

## Lancer l'import

```
cargo run --release -p fihirana-import -- <dossier-sources> content
```

`<dossier-sources>` contient `MG-Bible-65/MG65.SQLite3`, `Fihirana-FFPM/*.json` et, facultatif,
`corrections/*.json` : chants saisis depuis le livre, au format de la source, qui remplacent ou
complètent ceux du même numéro. La sortie
`content/` (hors Git) contient le contenu canonique et `RAPPORT.md` : ce que l'outil a corrigé seul,
et ce qu'il faut relire à la main.

## Règles — Baiboly 1865

| Règle | Pourquoi |
|---|---|
| Retirer la copie du dernier verset à la fin de l'avant-dernier | Défaut du module source, présent dans **les 1 189 chapitres** |
| Séparer les balises `<n>[…]</n>` | Elles mélangent intertitres, notes de traduction et gloses |
| Intertitre = en tête de verset, ou « Ny … » en fin de verset (il annonce alors le verset suivant) | Position des sections dans la 1865 |
| Note = « Na: », « Gr. », « Heb. », « Ampio hoe », glose en minuscule, « Nom = sens » | Notes et gloses de la 1865 |
| Verset entièrement entre balises = texte, gardé entre crochets | Passages absents de certains manuscrits (Jao 8:1-11…) |
| Balises imbriquées, non fermées, orphelines : réparées et listées | Saisie abîmée dans la source |

## Règles — Fihirana

| Règle | Pourquoi |
|---|---|
| Refrain : bloc `fiverenany`, ou fin de la strophe 1 rappelée par « … ..sns. » | Le livre imprime le refrain une fois, puis l'abrège |
| `refrain_after` sur chaque strophe concernée | L'app peut réafficher le refrain en entier |
| Refrain qui est une strophe numérotée entière : non touché, listé | Seul le livre papier peut trancher |
| Strophes vides supprimées, numéros manquants ou en double listés | Contrôle de complétude |

## Règles communes (texte)

Tirets conditionnels supprimés, apostrophes unifiées (’), espaces fusionnées. Ponctuation à la
française : espace insécable avant `:` et espace fine insécable avant `; ! ?`, espace après. Sont
exclus les références (`3:16`) et les marques de reprise `:,:`.

## Périkopa

`corrections/perikopa-flm.txt`, saisi depuis le livre :

```
== Alahady I amin’ny Advento
T.T. Jer. 33.14-18
I.   Rom. 13.11-14 ; 378 42 50 37 | Mat. 21.1-9 ; 44 38 39 173
I-III. <même lecture pour les trois séries>
       | <autre évangile pour la même série> ; 53-82 (Toriteny) 67
= <dimanche dont on reprend les lectures>
> note
```

Tout élément suivi de `?` est écarté de la sortie et listé dans le rapport.

## Litorjia

`corrections/litorjia-flm.txt`, saisi depuis le livre :

```
=== FANAO AMIN’NY ALAHADY MARAINA
== 4. FANKALAZANA (Gloria)
! rubrique
♪ Dô dia Ab. 4/4
P♪: ligne chantée / ligne suivante
F: Amena.
```

Voix : `P` pastora, `F` fiangonana, `PF` ensemble, `K` katekista ou loholona, `♪:` chant ; `♪` après la
voix : chanté, avec la tonalité de la ligne `♪` qui précède.

## Pack de l’application

`content/fihirana.sqlite` regroupe tout le contenu pour l’app, hors ligne : livres et versets, recueils et
chants, documents (`perikopa/flm`, `litorjia/flm`) et un index plein texte FTS5 insensible aux accents.
Le schéma est dans `crates/fihirana-store/src/schema.rs`.

Essai en ligne de commande :

```
cargo run --release -p fihirana-store --example ask -- content/fihirana.sqlite "Jao 3:16-21; Sal 23"
```

Une seule saisie suffit : un numéro (`452`, `fan 12`, `a 3`) ouvre le chant, une ou plusieurs références
séparées par `;` ouvrent les passages ensemble, tout autre texte lance la recherche.

## Format canonique

- `baiboly/livres.json` : index (id OSIS, ordre, nom, titre 1865, abréviation, alias, nb de chapitres).
- `baiboly/<OSIS>.json` : `chapters[].verses[] = { n, text, heading?, notes? }`.
- `perikopa/flm.json` : `[{ name, old_testament?, same_as?, readings[] = { series, epistle, gospels[] }, notes? }]` ; une lecture : `{ reference, label?, hymns, hymn_ranges? }`.
- `litorjia/flm.json` : `[{ title, sections[] = { title, steps[] = { voice, sung, key?, lines } } }]`.
- `fihirana/<recueil>.json` : `hymns[] = { number, first_line, stanzas[] = { n, lines, refrain_after }, refrain? }`.

Les noms, titres, abréviations et alias des livres sont définis dans `bible/books.rs`.
