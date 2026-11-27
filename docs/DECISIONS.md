# Décisions validées

## 27 novembre 2026 (lot 1)

1. **Reprise après blessure** : quand le mode blessure se termine (ou change de zone), les familles qui étaient en pause repartent **un niveau plus bas**, réussites remises à zéro (`blessure.reculNiveauxALaReprise`).
2. **Paliers** : palier 1 = la cible du niveau ; palier 2 = +2 répétitions (ou +10 s, +1 min, +5 m) ; palier 3 = +4 répétitions (ou +20 s, +2 min, +10 m) ou un poids un peu plus lourd (`paliers`).
3. **Gêne du jour** : une réglette de gêne (0 à 10) dans la saisie de la séance dès le lot 1. Au-dessus de 3, les réussites ne comptent pas.
4. **Renfo la veille d'une course dure ou d'une sortie longue** : simple avertissement, jamais bloquant (`progression.durGroupe`).
5. **Suivi du prototype** sur les petits écarts : en zone rouge, toutes les séances sont allégées tant que la jauge reste rouge ; les séances hors programme ne comptent pas dans le plafond de séances dures.
6. **Valeurs du prototype rapatriées** dans `regles.json` sans changement : course dès le 4 janvier, remplacement en mode blessure, version facile au plafond, pénalités météo, portage lourd.
7. **Application web installable (PWA) plutôt qu'APK** : mises à jour automatiques, aucune clé de signature à conserver, données sur le téléphone.

## 28 novembre 2026 (lot 2)

1. **Photos débloquées retirées** : chaque étape atteinte est simplement annoncée.
2. ~~Récompenses saisies dans l'appli~~ : retirées le 29 nov. 2026 (voir lot 3).
3. **Cols, vérifications automatiques** : le test de Besham n'est accepté que si le niveau 2 est atteint dans toutes les familles au moment de la validation ; le Sommet n'est valable que si tous les tests frais le sont encore (`cols.liste[].niveauMinimumToutesFamilles`, `exigeTestsFraisValides`). Une fois franchi, un col ne se referme jamais (même après une reprise de blessure).
4. **Réglages** accessibles par l'icône ⚙ en haut de l'écran ; la barre du bas a 5 onglets.

## 29 novembre 2026 (lot 3)

1. **Plus de récompenses matérielles** : ni soirées pour les boss, ni achats de matériel en fin de chapitre. Un boss vaincu rapporte ses points, le carnet garde ses pages.
2. **Départ avancé au samedi 28 novembre 2026** (`premiereSeance`) : la première séance est la sortie portage de ce samedi, puis la mobilité longue du dimanche, et le programme continue normalement lundi 30. Les semaines (semaine au camp, boss, modificateurs) restent calées sur les lundis à partir du 30 novembre ; ce premier week-end compte sur la carte au prorata de ses deux jours.
