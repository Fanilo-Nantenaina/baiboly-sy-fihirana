# Application

Tauri 2 (Rust) + React/TypeScript. Le contenu est embarqué : aucune connexion n’est nécessaire.

## Architecture

- `crates/fihirana-core` — domaine, sans dépendance technique : livres et références, chants, calendrier
  liturgique, périkopa (`lectionary`), liturgie, requête unique (`query`), port `ContentRepository`.
- `crates/fihirana-store` — adaptateur SQLite du port, schéma du pack.
- `crates/fihirana-import` — assainissement des sources et génération de `content/fihirana.sqlite`.
- `src-tauri` — couche application (`Library`) et commandes Tauri ; le pack est intégré au binaire puis
  installé dans le dossier de données de l’app à chaque nouvelle version du contenu.
- `src` — interface : `domain` (types), `infrastructure` (appels Tauri), `application` (réglages,
  navigation, chargement), `ui` en atomic design (`atoms`, `molecules`, `organisms`, `templates`, `pages`).

## Construire

```
cargo run --release -p fihirana-import -- <dossier-sources> content
pnpm install
pnpm tauri dev
```

Android : SDK Android, NDK et cibles Rust Android installés, puis `pnpm tauri android init` et
`pnpm tauri android dev`.
