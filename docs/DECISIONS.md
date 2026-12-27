# Décisions

Les choix qui engagent la suite, et ce qui a été écarté. Une décision qui change garde sa place : on y écrit la
nouvelle, et pourquoi l’ancienne ne tenait plus.

## Les textes restent hors de Git

Le dépôt ne contient que le code. Les textes viennent de sources tierces, citées dans le README ; l’import les assainit
et les range dans `content/`.

- Écarté : les verser dans le dépôt, qui les publierait sous une licence qui n’est pas la leur.
- Écarté : les télécharger à la première ouverture de l’app Android, qui doit servir sans réseau dès l’installation.
- Conséquence : l’APK et le site se construisent sur le poste qui a importé les textes. Les contrôles de GitHub
  tournent sur un contenu inventé, de même forme (`fihirana-import/examples/sample`).

## Le contenu et les données de l’utilisateur dans deux bases

Le pack SQLite est en lecture seule et se remplace en entier à chaque nouvelle version du contenu. Favoris, listes,
notes et plan vivent dans `user.sqlite`.

- Écarté : une seule base. Chaque mise à jour du contenu toucherait aux données de l’utilisateur.

## Un seul moteur pour les deux apps

Les règles sont écrites une fois, en Rust. Tauri les appelle sur Android, WebAssembly dans le navigateur, avec les mêmes
commandes.

- Écarté : récrire les règles en TypeScript pour le web. Calendrier, références et recherche finiraient par répondre
  autrement d’une app à l’autre.

## `#platform` sépare Android du navigateur

Ce qui dépend de l’appareil a deux versions, `platform/tauri` et `platform/web`, choisies à la construction et tenues au
même contrat par `contract.ts`.

- Écarté : tester la plateforme dans l’interface. Chaque page connaîtrait les deux mondes, et le code de l’un partirait
  dans l’autre.

## Preact dans le navigateur, React sur Android

Preact pèse trois fois moins à télécharger, ce qui compte sur une connexion lente.

- Écarté : React partout, pour ce poids.
- Écarté : Preact partout. Sur Android, l’interface est dans le paquet : le gain serait nul.
- Conséquence : les parcours essentiels sont contrôlés sur le site construit, donc avec Preact.

## Mise à jour d’un seul appui

À partir d’Android 10, l’app remplace elle-même sa bibliothèque quand le paquet reçu est signé de la même clé et ne
change rien d’autre.

- Écarté : passer toujours par l’installateur du système, qui redemande l’accord à chaque version.
- Conséquence : une version qui touche au Kotlin, aux ressources ou aux permissions passe par l’installateur.

## Les migrations sont numérotées et ne font qu’ajouter

`user.sqlite` porte sa version (`PRAGMA user_version`), les données du navigateur aussi (`version`). Une migration
s’applique en entier ou pas du tout, et n’enlève ni ne renomme rien.

- Écarté : comparer le schéma à chaque ouverture et ajouter ce qui manque. Rien ne dit alors par où une base est passée.
- Écarté : refuser une base plus récente que l’app. Une version posée qui ne s’affiche pas est abandonnée pour la
  précédente, qui doit rouvrir les données telles quelles.

## Une erreur porte un code

`Failure` associe un code stable et un détail technique. L’écran dit la phrase du code, en malgache ; le détail va au
journal.

- Écarté : montrer le message d’origine, en anglais et sans suite possible pour le lecteur.
- Écarté : continuer en silence. Un favori qui ne s’enregistre pas doit se voir, et l’app revient à ce qui est enregistré.

## Le journal reste sur l’appareil

Les pannes se gardent dans l’app, sous « Momba ny app ». Le lecteur les lit, les partage ou les efface.

- Écarté : un service de suivi des pannes. Rien ne quitte l’appareil sans un geste du lecteur.

## Les contrats sont vérifiés, pas générés

Les types de l’interface sont écrits à la main. Un test compare les commandes et leurs arguments des trois côtés, et la
compilation confronte les types à de vraies réponses du moteur.

- Écarté : générer les types depuis Rust. Il faudrait annoter tout le domaine pour un outil, et perdre des types plus
  précis que ceux qu’il écrirait.

## Les règles de sécurité sont dans la page

La page n’exécute que ses propres scripts et ne parle qu’à son site (`scripts/web/page.mjs`).

- Écarté : les en-têtes HTTP, que GitHub Pages ne laisse pas choisir.
- Conséquence : `unsafe-eval` reste permis, sans quoi Safari 15 refuse WebAssembly. Le code de l’app ne s’en sert pas.

## Rien ne se publie sans contrôle

`release.ps1` et `web:publish` refusent un commit dont le contrôle GitHub n’est pas réussi, puis vérifient ici les
textes réels, absents de GitHub (`scripts/checked.mjs`).

- Écarté : construire et publier depuis GitHub, où les textes manquent.
- Écarté : s’en remettre à la mémoire de celui qui publie.
