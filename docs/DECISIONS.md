# Décisions validées

## 27 novembre 2026 (lot 1)

1. **Reprise après blessure** : quand le mode blessure se termine (ou change de zone), les familles qui étaient en pause repartent **un niveau plus bas**, réussites remises à zéro (`blessure.reculNiveauxALaReprise`).
2. **Paliers** : palier 1 = la cible du niveau ; palier 2 = +2 répétitions (ou +10 s, +1 min, +5 m) ; palier 3 = +4 répétitions (ou +20 s, +2 min, +10 m) ou un poids un peu plus lourd (`paliers`).
3. **Gêne du jour** : une réglette de gêne (0 à 10) dans la saisie de la séance dès le lot 1. Au-dessus de 3, les réussites ne comptent pas.
4. **Renfo la veille d'une course dure ou d'une sortie longue** : simple avertissement, jamais bloquant (`progression.durGroupe`).
5. **Suivi du prototype** sur les petits écarts : en zone rouge, toutes les séances sont allégées tant que la jauge reste rouge ; les séances hors programme ne comptent pas dans le plafond de séances dures.
6. **Valeurs du prototype rapatriées** dans `regles.json` sans changement : course dès le 4 janvier, remplacement en mode blessure, version facile au plafond, pénalités météo, portage lourd.
7. **Application web installable (PWA) plutôt qu'APK** : mises à jour automatiques, aucune clé de signature à conserver, données sur le téléphone.
