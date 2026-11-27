# Expédition Spantik

Application d'entraînement gamifiée et personnelle : 18 mois de préparation vers un marathon (septembre 2027) puis l'ascension du Spantik (juin 2028), racontés comme une expédition.

## À lire avant tout travail

- `docs/SPEC.md` : le cahier des charges, c'est-à-dire ce que fait le jeu et pourquoi
- `config/regles.json` : toutes les valeurs de réglage (familles, niveaux, MET, seuils, points, semaines types)
- `reference/prototype.html` : un prototype complet en un fichier, dont la logique a été testée par simulation sur 82 semaines. En cas de doute sur une règle, c'est lui qui fait foi, puis `SPEC.md`. Exception : les cols de la carte (tests de capacité obligatoires) n'existent que dans `SPEC.md`.

## L'utilisateur

- Il n'est pas développeur. Explique en français simple ce que tu fais et pourquoi, sans jargon. Montre-lui toujours comment voir le résultat.
- Il teste sur son téléphone Android. À chaque fin d'étape, dis-lui exactement quoi ouvrir et quoi essayer.
- Avant un choix difficile à défaire (structure des données, hébergement, suppression), pose la question.
- Ne change jamais une règle du jeu de ta propre initiative. Si une règle te paraît mauvaise, propose et attends son accord.
- Pas de suivi du pouls, pas de séries quotidiennes punitives, pas de ton moralisateur : ces choix ont été faits volontairement.

## Choix techniques

- Vite + React + TypeScript, en PWA installable et hors ligne (`vite-plugin-pwa`)
- Données sur l'appareil dans IndexedDB (par exemple avec Dexie). **Règle absolue : aucune mise à jour ne doit faire perdre l'avancement de l'utilisateur.** Schéma versionné, migration testée pour chaque changement de structure, sauvegarde automatique avant migration et restauration en cas d'échec, adresse web inchangée (voir « Mises à jour sans perte » dans `SPEC.md`)
- Export et import de sauvegarde en JSON
- Polices embarquées (Archivo et Inter via `@fontsource`), aucune ressource en ligne nécessaire à l'usage
- Images d'exercices de Free Exercise DB (domaine public) copiées dans le projet, pas chargées depuis Internet
- Hébergement gratuit sur GitHub Pages pour que le téléphone puisse installer l'appli (adresse HTTPS)
- Style visuel du prototype : glacier clair, encre ardoise, bande bleu profond, orange pour l'action ; thème sombre compris

## Architecture

- `src/engine/` : toute la logique du jeu en fonctions pures, sans interface (planification, calcul des MET et de la charge, jauge, maîtrise des niveaux, points, avancée sur la carte, boss, modes blessure et voyage, plafond d'intensité, repos déplaçable)
- `src/config/regles.json` : chargé par le moteur ; aucune valeur de réglage écrite en dur dans le code
- `src/ui/` : les écrans
- `src/data/` : la persistance, avec les migrations de schéma (`src/data/migrations/`) et leurs jeux de données de test

## Tests

- Vitest sur `src/engine/`. Reprends les simulations du prototype (semaine parfaite, moyenne, en surcharge) comme tests, avec au minimum :
  - Une semaine en surcharge après 4 semaines régulières fait passer la jauge en orange ou en rouge
  - Une troisième séance dure dans la semaine est proposée en version facile
  - En mode blessure genou, aucune séance de course ni famille sollicitant le genou n'est proposée
  - Une semaine manquée ne fait pas reculer sur la carte
  - Un niveau n'est maîtrisé qu'après 9 réussites, et une réussite avec une gêne au-dessus de 3/10 ne compte pas
  - Une version adaptée à la météo compte comme une séance complète sur la carte
  - Le volume seul ne franchit jamais un col non validé ; un col validé fait avancer jusqu'à son étape même avec du retard de volume
  - Un test de fraîcheur daté de plus de 10 semaines avant le départ n'est plus compté comme valide
  - Les données d'une version précédente sont reprises intactes après migration (test sur un jeu de données de l'ancienne version)
- Lance les tests et le build avant de dire qu'une étape est terminée.

## Méthode

Avance lot par lot (voir la section 9 de `SPEC.md`). Pour chaque lot : un court plan, l'implémentation, les tests, le déploiement, puis un message à l'utilisateur avec ce qui a changé et ce qu'il doit essayer.
