# Expédition Spantik

Application d'entraînement gamifiée : 18 mois de préparation vers un marathon (septembre 2027) puis le Spantik (juin 2028).

## Contenu

- `CLAUDE.md` : les consignes permanentes pour Claude Code
- `docs/SPEC.md` : le cahier des charges du jeu
- `docs/DECISIONS.md` : les choix de règles validés en cours de route
- `src/config/regles.json` : toutes les règles chiffrées, modifiables sans toucher au code
- `src/config/fiches.json` : le texte des fiches d'exercice
- `reference/prototype.html` : le prototype de référence

## Commandes (pour Claude Code)

- `npm run dev` : lance l'appli sur l'ordinateur
- `npm test` : lance les tests du moteur et des sauvegardes
- `npm run build` : prépare la version publiée

- `npm run publier` : teste, construit et publie l'appli sur https://pirvallet.github.io/expedition-spantik/ (branche `gh-pages`). Rien n'est publié si un test échoue. Cette adresse ne doit jamais changer.
