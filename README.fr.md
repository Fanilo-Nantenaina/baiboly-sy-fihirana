# Baiboly sy Fihirana

[Malagasy](README.md) · **Français**

Application Android pour lire la Baiboly et chanter le Fihirana, **sans aucune connexion Internet**.

## Pourquoi

Les applications existantes ne conviennent pas : interface pénible, lecture peu accessible,
impossible d'afficher plusieurs passages à la fois, orientées vers une seule Église, pas de
Perikopa, contenus qui exigent Internet, trop lentes quand on est pressé à l'église.

L'objectif est la simplicité et la rapidité :

- **Une seule barre de saisie** : `452` ouvre le cantique, `Jao 3:16` ouvre le verset, `fitiavana`
  lance la recherche.
- **Plusieurs passages à la suite** : `Jao 3:16-21; Sal 23; 1 Kor 13:4-7` se lit d'un seul tenant.
- **Lisible** : texte agrandissable, contrastes nets, thème clair ou sombre.
- **Perikopa** : les lectures du dimanche, ouvertes en un geste.

## La FLM d'abord

L'application est conçue d'abord pour la **FLM (Fiangonana Loterana Malagasy)** : la Baiboly, le
Fihirana FFPM et le Fihirana Fanampiny, les Antema et le Perikopa FLM. Les autres Églises viendront
ensuite, sans toucher au cœur de l'application.

## Fidèle aux textes anciens

L'auteur de ce dépôt a fait le choix de **conserver les traductions et les usages anciens**, qu'il
juge les plus exacts et qui n'ont pas besoin des « améliorations » d'aujourd'hui :

- La **Baiboly Malagasy 1865**.
- Les **paroles du Fihirana** telles qu'imprimées dans le recueil, sans modification.
- Le traitement des textes se limite à un **nettoyage**, jamais à une réécriture : versets saisis en
  double, notes mêlées au texte, refrains abrégés en « sns ».

## Contenu du dépôt

- `crates/fihirana-import` : outil qui nettoie les sources et produit les textes propres, avec un
  rapport (ce qui a été corrigé, ce qui doit être relu).
- `docs/DONNEES.md` : les règles de nettoyage.

```
cargo run --release -p fihirana-import -- <dossier-sources> content
```

## Les textes

Les textes de la Baiboly et du Fihirana **ne sont pas dans ce dépôt** : seul le code y figure.
Sources utilisées, avec nos remerciements à leurs auteurs :

- [MG-Bible-65](https://github.com/Rohan29-AN/MG-Bible-65) : Baiboly Malagasy 1865.
- [Fihirana-FFPM](https://github.com/Rohan29-AN/Fihirana-FFPM) : Fihirana FFPM, Fanampiny, Antema.

## Licence

[MIT](LICENSE), pour le code uniquement.
