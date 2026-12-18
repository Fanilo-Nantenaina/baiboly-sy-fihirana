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

## Format canonique

- `baiboly/livres.json` : index (id OSIS, ordre, nom, titre 1865, abréviation, alias, nb de chapitres).
- `baiboly/<OSIS>.json` : `chapters[].verses[] = { n, text, heading?, notes? }`.
- `fihirana/<recueil>.json` : `hymns[] = { number, first_line, stanzas[] = { n, lines, refrain_after }, refrain? }`.

Les noms, titres, abréviations et alias des livres sont définis dans `bible/books.rs`.
