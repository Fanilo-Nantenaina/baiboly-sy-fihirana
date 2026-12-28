import type { Notice, NoticeId, Notices } from "../../about/notices";

const app: Record<NoticeId, Notice> = {
  permissions: {
    title: "Autorisations de l’app",
    summary: "Lesquelles, et pour quoi faire",
    opening:
      "Seules les notifications et l’installation d’une nouvelle version vous sont demandées. Les deux peuvent être refusées : l’app fonctionne quand même.",
    parts: [
      {
        title: "Internet",
        text: "Pour chercher une nouvelle version et recevoir les lectures récentes de la FJKM. La Bible, les cantiques, la liturgie et les prières sont déjà dans l’app et se lisent même sans réseau.",
      },
      {
        title: "Notifications",
        text: "Pour les rappels activés dans les Réglages : le verset du jour et les lectures du lendemain.",
      },
      {
        title: "Alarmes à heure précise",
        text: "Pour que ces rappels arrivent à l’heure choisie.",
      },
      {
        title: "Démarrage du téléphone",
        text: "Pour remettre les rappels en place quand le téléphone a été éteint.",
      },
      {
        title: "Installation d’app",
        text: "Pour installer une nouvelle version, avec votre accord.",
      },
      {
        title: "Ce qui n’est pas demandé",
        text: "L’app n’a besoin ni de votre position, ni de vos contacts, ni de l’appareil photo, ni du micro, ni de vos fichiers.",
      },
    ],
  },
  disclaimer: {
    title: "Avertissement",
    summary: "Ce que l’on peut attendre de l’app",
    opening:
      "Cette app est un travail personnel. Elle ne vient ni de la FLM, ni de la FJKM, ni de l’Église catholique, et ne les représente pas.",
    parts: [
      {
        title: "Les textes",
        text: "Les textes viennent de livres et de sites en accès libre, puis ont été vérifiés et corrigés. Des erreurs peuvent rester : en cas de différence, le livre imprimé fait foi.",
      },
      {
        title: "Le déroulement",
        text: "Les lectures et l’ordre du culte peuvent changer. Votre Église décide de ce qui est lu et fait.",
      },
      {
        title: "Vos données",
        text: "Vos favoris, vos listes et vos surlignages n’existent que sur votre téléphone. Les Réglages permettent une sauvegarde, à restaurer si le téléphone est perdu ou remplacé.",
      },
    ],
  },
  privacy: {
    title: "Confidentialité",
    summary: "Rien n’est collecté sur vous",
    opening:
      "Pas de compte, pas de publicité, pas de suivi de votre usage. L’auteur ne sait ni qui utilise l’app, ni ce qui y est lu.",
    parts: [
      {
        title: "Ce qui est enregistré",
        text: "Vos favoris, vos listes, vos surlignages, vos notes, le plan de lecture et les réglages restent sur votre téléphone. Si la sauvegarde d’Android est activée, elle les copie aussi dans votre compte personnel. Les problèmes rencontrés par l’app y sont également notés : personne ne les reçoit tant que vous ne les partagez pas.",
      },
      {
        title: "Ce qui vient d’Internet",
        text: "Les nouvelles versions viennent de github.com, et les lectures de fjkm.mg si l’Église choisie est la FJKM. Comme tout site, ils voient votre adresse IP ; rien d’autre n’est envoyé.",
      },
      {
        title: "Ce que vous partagez",
        text: "Un cantique, un verset ou une image partagés sont reçus par l’app que vous avez choisie.",
      },
      {
        title: "L’effacement",
        text: "Tout ce que l’app a enregistré sur le téléphone disparaît avec elle quand elle est désinstallée.",
      },
    ],
  },
  terms: {
    title: "Conditions d’utilisation",
    summary: "Gratuite, et au code ouvert",
    opening: "L’app est gratuite, pour toutes celles et ceux qui veulent lire, chanter et prier.",
    parts: [
      {
        title: "Le code",
        text: "Le code peut être lu, utilisé et modifié selon la licence MIT. Il se trouve sur github.com/Fanilo-Nantenaina/baiboly-sy-fihirana.",
      },
      {
        title: "Les droits d’auteur",
        text: "Les cantiques, les liturgies et les prières appartiennent à leurs auteurs et à chaque Église. Ils sont présentés ici pour la prière : les imprimer ou les vendre demande l’accord de leurs propriétaires.",
      },
      {
        title: "Aucune garantie",
        text: "L’app est fournie telle quelle. Son auteur n’est pas responsable des erreurs ou des pertes de données éventuelles.",
      },
    ],
  },
};

const browser: Partial<Record<NoticeId, Notice>> = {
  disclaimer: {
    ...app.disclaimer,
    parts: [
      ...app.disclaimer.parts.slice(0, 2),
      {
        title: "Vos données",
        text: "Vos favoris, vos listes et vos surlignages n’existent que dans ce navigateur. Un iPhone peut les effacer si l’app n’est pas sur l’écran d’accueil et reste une semaine sans être ouverte. Les Réglages permettent une sauvegarde à restaurer.",
      },
    ],
  },
  privacy: {
    ...app.privacy,
    parts: [
      {
        title: "Ce qui est enregistré",
        text: "Vos favoris, vos listes, vos surlignages, vos notes, le plan de lecture et les réglages restent dans ce navigateur. Ils ne sont envoyés nulle part. Les problèmes rencontrés par l’app y sont également notés : personne ne les reçoit tant que vous ne les partagez pas.",
      },
      {
        title: "Ce qui vient d’Internet",
        text: "L’app et les textes viennent de github.io. Comme tout site, il voit votre adresse IP et les fichiers demandés. Une fois tous les textes arrivés, seules les nouvelles versions sont encore téléchargées.",
      },
      {
        title: "Le compte des visites",
        text: "Une fois par jour, l’app demande un petit fichier à github.com, et le nombre de demandes compte les visites. github.com voit votre adresse IP, mais aucun nom, aucune marque ni aucune page lue ne l’accompagne.",
      },
      app.privacy.parts[2],
      {
        title: "L’effacement",
        text: "Tout ce que l’app a enregistré disparaît quand les données de ce site sont effacées dans le navigateur, ou quand l’app est désinstallée.",
      },
    ],
  },
};

export const notices: Notices = { app, browser };
