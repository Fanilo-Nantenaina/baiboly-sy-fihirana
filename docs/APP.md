# Application

Tauri 2 (Rust) + React/TypeScript. Le contenu est embarqué : aucune connexion n’est nécessaire.

## Architecture

- `crates/fihirana-core` — domaine, sans dépendance technique : livres et références, chants, calendrier
  liturgique, périkopa (`lectionary`), liturgie, profil d’église (`profile`), requête unique (`query`,
  avec l’entrée précédente et suivante), citation de versets (`quote`), ports `ContentRepository` et
  `ShelfRepository` (favoris, historique, listes), plan de lecture (`plan`) : étapes équilibrées en
  nombre de versets, étape du jour = première non lue, date de fin recalculée.
- `crates/fihirana-store` — adaptateurs SQLite des ports : le pack en lecture seule, et `user.sqlite`
  pour les données de l’utilisateur.
- `crates/tauri-plugin-device` — partage Android et écran maintenu allumé.
- `crates/fihirana-import` — assainissement des sources et génération de `content/fihirana.sqlite`.
- `src-tauri` — couche application (`Library`) et commandes Tauri ; le pack est intégré au binaire puis
  installé dans le dossier de données de l’app à chaque nouvelle version du contenu.
- `src` — interface : `domain` (types), `infrastructure` (appels Tauri), `application` (réglages,
  navigation, étagère, gestes), `ui` en atomic design (`atoms`, `molecules`, `organisms`, `templates`, `pages`).

## Navigation

Tout ce qui s’ouvre est une `Entry` dont `query` est une saisie valide de la barre unique : favoris,
historique, listes et résultats se rouvrent donc par le même chemin (`ReaderPage`). Chaque page est une
`Location` empilée dans l’historique du navigateur, que le bouton retour d’Android dépile ; une surcouche
ouverte (feuille, sélection, projection) se ferme avant.

## Construire

```
cargo run --release -p fihirana-import -- <dossier-sources> content
pnpm install
pnpm tauri dev
```

Android : SDK Android, NDK et cibles Rust Android installés, puis `pnpm tauri android init` et
`pnpm tauri android dev`.
