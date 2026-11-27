# Expédition Spantik — cahier des charges

Version du 27 novembre 2026. Ce document décrit le jeu. Les valeurs chiffrées font foi dans `config/regles.json`, et la logique de référence, déjà testée, est dans `reference/prototype.html`.

## 1. L'histoire

Un seul récit relie trois objectifs : une expédition de 18 mois vers le sommet du Spantik (7 027 m, Pakistan), avec un marathon en septembre 2027 comme grand col à mi-parcours. Le but n'est pas la performance, c'est de profiter de chaque épreuve, ce qui exige un corps solide et un mental affûté.

- **Marathon, septembre 2027** : le courir en le savourant, sans objectif de temps, avec un dos et des genoux qui suivent
- **Spantik, juin 2028** : être assez fort et endurant pour profiter de l'ascension
- **Se sentir bien dans son corps** : un entraînement profond et durable, qui protège plutôt qu'il n'use

L'utilisateur s'ennuie vite et s'entraîne seul en région parisienne. Ses genoux sont sensibles, à cause d'une douleur lombaire. Il ne court pas encore, fait du vélo (vélo-taf et dynamo cycling) et reprend le renfo à la maison.

### Les cinq règles qui fondent le jeu

1. La progression est la récompense : rien ne reste maîtrisé longtemps.
2. Le défi se joue contre soi-même : records, tests réguliers, anciennes performances à battre.
3. Le corps fixe le rythme : montée très progressive, liberté d'en faire un peu plus, jamais de punition pour le repos.
4. La nouveauté est garantie : au moins un exercice, un lieu ou un format inédit chaque semaine.
5. La saisie prend 30 secondes.

### Ce qu'on ne fait pas

- Pas de séries quotidiennes qui se remettent à zéro
- Pas de suivi du pouls ni de saisie médicale lourde : l'utilisateur l'a refusé, car ça le stresserait
- Pas de malus moral (l'alcool se traduit en « mauvais temps », pas en punition)
- Pas de contrôle médical obligatoire : l'utilisateur connaît bien son corps

## 2. La carte : cinq chapitres

| Chapitre | Dates | Entraînement | Sur la carte |
| --- | --- | --- | --- |
| 1 · Fondations | déc. 2026 → fév. 2027 | Renfo maison, vélo, portage ; marche-course dès janvier | Islamabad |
| 2 · Le col | mars → sept. 2027 | Construire la course jusqu'au marathon | Karakoram Highway jusqu'à Skardu |
| 3 · Le bivouac | oct. 2027 | Récupérer, faire le bilan | Skardu, Shigar |
| 4 · La montagne | nov. 2027 → mars 2028 | Force en charge, dénivelé, ski de rando, hivernal | Arandu, glacier de Chogo Lungma |
| 5 · L'approche | avr. → juin 2028 | Spécifique, affûtage, départ | Camp de base, camps 1 à 3, sommet |

Boss majeurs : le marathon (septembre 2027) et le sommet (juin 2028). Boss intermédiaires : un semi-marathon en solo vers juin 2027, une sortie en ski de rando ou une course alpine hivernale au chapitre 4.

**Avancée sur la carte** : chaque semaine, la charge réalisée divisée par la charge prévue (plafonnée à 1,2) × 7 jours. Une semaine réalisée comme prévu = une semaine d'avancée. Une semaine manquée ne fait jamais reculer. Les séances hors programme comptent, et une version adaptée à la météo compte comme une séance complète.

### Les cols : des tests de capacité obligatoires

La carte mesure la préparation, pas seulement l'assiduité. Le volume fait marcher, les tests font franchir les cols.

- **Passage obligé** : certaines étapes sont des cols. Le volume amène au pied du col, mais seul le test associé permet de le franchir. Tant qu'il n'est pas validé, la position reste bloquée au pied, et l'appli l'affiche clairement (« Au pied du col : test à valider »)
- **Rattrapage** : un test validé fait avancer immédiatement jusqu'à son étape, même si le volume est en retard. Position = le plus loin entre l'avancée par le volume (bornée par le premier col non franchi) et le dernier col validé
- **Validation** : déclarée par l'utilisateur, avec la date et les valeurs réalisées (distance, dénivelé, poids du sac, durée). Un test peut être retenté autant de fois que nécessaire, sans pénalité
- **Fraîcheur** : les derniers tests doivent dater de moins de 10 semaines avant le départ (fin mai 2028 au plus tôt). Un test périmé doit être revalidé
- **Prêt pour le Spantik** : un indicateur affiche la part des tests validés et encore frais

| Col (étape) | Test à valider |
| --- | --- |
| Karakoram Highway (fin des Fondations) | 45 min de marche-course sans douleur ; 1 h 30 de portage à 10 kg avec escaliers ; niveau 2 atteint dans toutes les familles de renfo |
| Chilas | 10 km en continu, à allure facile |
| Skardu | Semi-marathon en solo, puis sortie longue d'environ 30 km en restant à l'aise ; le marathon lui-même est le boss du col |
| Arandu | 1 000 m de dénivelé avec 15 kg en 3 h environ, en montagne ou en escaliers |
| Glacier de Chogo Lungma | Deux grosses journées de montagne d'affilée avec sac |
| Camp de base | Course alpine sur glacier, avec crampons et corde |
| Camp 1 (frais) | Sortie au-dessus de 4 000 m, moins de 10 semaines avant le départ |
| Sommet (frais) | Très longue journée d'effort continu simulant le jour du sommet, et tous les tests frais encore valides |

Ces seuils sont des ordres de grandeur courants pour préparer un 7 000 m. Ils sont réglables dans `config/regles.json` et seront confirmés avec l'agence de l'expédition.

Le prototype de référence n'implémente pas encore les cols : sur ce point, c'est ce cahier des charges qui fait foi.

## 3. Le programme

### Semaines types (lundi → dimanche)

| Chapitre | Lun | Mar | Mer | Jeu | Ven | Sam | Dim |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Renfo 1 | Vélo facile | Mobilité (course facile dès le 4 janv.) | Renfo 2 | Repos | Portage | Mobilité longue |
| 2 | Course facile | Course dure | Renfo 1 | Repos | Mobilité | Sortie longue | Renfo 2 |
| 3 | Mobilité | Vélo | Renfo 1 | Repos | Escalade | Portage | Repos |
| 4 et 5 | Course facile | Course dure | Renfo 1 | Repos | Escalade | Portage lourd | Renfo 2 |

- **Renfo corps entier 1 et 2** : 45 min, toutes les familles de renfo à chaque séance, 2 séries par exercice
- **Escalade à Arkose** : peut remplacer le renfo 2 d'un appui
- **Repos complet** : un jour par semaine, déplaçable d'un appui (« Prendre mon repos aujourd'hui » échange avec le repos de la semaine)
- **Semaine au camp** : toutes les 4 semaines, volume réduit de 30 %
- **Mode voyage** (par exemple 5 semaines au Kenya vers mars 2027) : chaque exercice passe à sa variante au poids du corps ou à l'élastique ; la course et la marche continuent

### L'intensité

Chaque séance porte une étiquette : facile (on peut tenir une conversation), modérée ou dure (on ne peut dire que quelques mots). Environ 80 % du volume reste facile.

- **Plafond** : deux séances dures par semaine au maximum ; au-delà, la séance passe en version facile
- **Le dur groupé** : jamais de renfo la veille d'une course dure ou d'une sortie longue
- **Course dure** : 10 min d'échauffement, puis 4 à 6 × 3 min soutenues avec 2 min de récupération, ou 20 min en tempo
- **Portage lourd** (chapitres 4 et 5) : compte comme séance dure

### Sorties en montagne

- **Été 2027** : au moins un trek, et une course d'alpinisme si possible, assez loin du marathon
- **Hiver 2027-2028** : ski de randonnée dès que possible
- **Printemps 2028** : une course d'alpinisme sur glacier, idéalement au-dessus de 4 000 m

## 4. Les arbres de compétences

Dix familles, cinq niveaux chacune (la liste complète est dans `config/regles.json`) : squat, charnière de hanche, genou et tendons, pieds et chevilles, gainage, tirer, pousser, épaules et haut du dos, mobilité du dos et des hanches, équilibre.

**Règle de maîtrise** : chaque niveau compte trois paliers (un peu plus de répétitions ou de charge à chaque palier). Trois séances réussies franchissent un palier, neuf maîtrisent le niveau. Une réussite ne compte que si la gêne du jour est de 3 sur 10 au plus. Le niveau suivant s'ouvre alors, et l'ancien ne rapporte plus de points.

**Grades** : Randonneur, Trekkeur (10 niveaux maîtrisés), Alpiniste (22), Himalayiste (36). Ils ne montent que par la maîtrise.

**Échelles d'endurance** : course (marche-course 1/1, puis 2/1, 4/1, jusqu'à 30 min continues, puis la sortie longue grandit), portage (5, puis 10, puis 15 kg, à plat puis en escaliers), grimpe (niveau suivant après 3 blocs ou voies réussis).

### Fiches d'exercice

Chaque variante a sa fiche, consultable d'un appui depuis la séance :

- **Images** : positions de départ et d'arrivée tirées de Free Exercise DB (https://github.com/yuhonas/free-exercise-db, domaine public), embarquées dans l'appli pour fonctionner hors ligne
- **Schémas de secours** : pour les exercices absents de la base (Spanish squat, Nordic curl assisté…), une silhouette SVG simple, avec départ, arrivée et flèche, dans un style cohérent
- **Consignes** : trois points clés et l'erreur la plus fréquente, avec une attention particulière au dos et aux genoux
- **Cible et palier** : la cible du palier en cours, et la variante suivante
- Pas de photos de l'utilisateur

## 5. Charge et jauge de forme

**Charge d'une séance** = MET × minutes × ressenti. Le MET est calculé automatiquement, sans échelle d'effort à évaluer :

- **Valeurs fixes** (Compendium of Physical Activities 2024) : vélo-taf 6,8, sortie vélo 7,0, vélo rapide 10,0, dynamo cycling 9,0, renfo 5,0, mobilité 2,3, escalade en salle 4,5 (environ la moitié de la séance passée à grimper)
- **Course et marche** : à partir de la distance, du dénivelé et du poids du sac s'ils sont renseignés (équations ACSM, voir `config/regles.json`) ; sinon, une valeur par défaut
- **Ressenti facultatif** : Facile ×0,9, Normal ×1 (par défaut), Dur ×1,15
- **Kcal** : MET × 75 kg × heures, affichées en information seulement

**Jauge** : charge moyenne des 7 derniers jours ÷ moyenne des 28 derniers. Calibrage pendant les 21 premiers jours. Zones : sous-charge (moins de 0,8), verte (0,8 à 1,3), orange (1,3 à 1,5, signalée sans bloquer), rouge (« mal aigu des montagnes », au-dessus de 1,5 : séance suivante allégée de 30 %).

**En faire plus** : le surplus rapporte jusqu'à +20 % de la charge prévue, puis plus rien.

**Mode blessure** : on déclare une zone (genou, dos, épaule). Les familles qui la sollicitent sont mises en pause sans perdre leur niveau, les séances qui la sollicitent sont remplacées par du vélo facile, et la reprise repart un ou deux niveaux plus bas.

## 6. Météo, modificateurs et boss

**Météo du jour** : check-in facultatif de 10 secondes (sommeil, énergie, gêne, soirée la veille). Il donne grand beau, variable, mauvais temps ou tempête. Par mauvais temps, une version adaptée est proposée, et la choisir rapporte +15 (« décision d'alpiniste »).

**Modificateurs** : 1 ou 2 tirés au sort chaque lundi (tempête, portage, nuit polaire, terrain inconnu, silence radio, expédition légère), +20 chacun s'il est relevé.

**Boss** : toutes les 6 semaines, cinq tests chiffrés (endurance, portage, force, gainage, mobilité). Le premier sert de référence. Le boss est vaincu si au moins 3 tests progressent : +200 points et une soirée débloquée.

## 7. Points et récompenses

| Action | Points |
| --- | --- |
| Séance | Charge retenue ÷ 10 |
| Nouveauté (exercice, activité) | +10 |
| Palier franchi | +20 |
| Niveau maîtrisé | +50 |
| Modificateur relevé | +20 |
| Décision d'alpiniste | +15 |
| Boss vaincu | +200 |

**Récompenses** : chaque étape atteinte sur la carte est annoncée (les photos de voyage débloquées ont été retirées le 28 nov. 2026). Chaque boss vaincu débloque une soirée définie à l'avance (bonne table, concert, comedy club). Chaque fin de chapitre ajoute une page de carnet d'expédition rédigée à partir des chiffres, et débloque un achat réel de matériel défini à l'avance. Les achats et les soirées sont saisis par l'utilisateur dans l'appli.

## 8. Saisie

- **Séance du jour** préremplie : « Fait », durée, distance et dénivelé si utile, exercices cochés quand la cible est atteinte, ressenti facultatif. « Pas aujourd'hui » ne pénalise rien.
- **Séance hors programme** : activité, durée totale, distance et dénivelé si utile, nombre de jours (pour un week-end, la durée est répartie jusqu'à aujourd'hui), option « remplace la séance prévue ». Les points se calculent sur toute la charge, sans le plafond de +20 %.

## 9. L'application

Application web installable sur le téléphone Android (PWA), qui fonctionne hors ligne, avec les données sur l'appareil, sans compte ni serveur. Un export et un import de sauvegarde en JSON protègent l'historique.

### Mises à jour sans perte

L'utilisateur trouvera des anomalies à l'usage et installera des versions corrigées pendant 18 mois. Aucune mise à jour ne doit remettre son avancement à zéro.

- **Données séparées du code** : l'historique (séances, check-ins, niveaux, tests, boss) vit dans IndexedDB, jamais dans le code ni dans le fichier de règles
- **Schéma versionné** : chaque changement de structure des données s'accompagne d'une migration qui convertit les anciennes données, testée sur un jeu de données réaliste de l'ancienne version
- **Sauvegarde automatique** : avant chaque migration, l'appli enregistre une copie complète des données ; en cas d'échec, elle restaure cette copie au lieu de repartir de zéro
- **Recalcul plutôt que stockage** : les éléments dérivés (points, jauge, position sur la carte) sont recalculés à partir de l'historique, pour qu'une règle corrigée s'applique rétroactivement sans incohérence
- **Même adresse** : l'appli reste toujours à la même adresse web, car changer d'adresse rendrait les données du téléphone inaccessibles
- **Mise à jour visible** : quand une nouvelle version est disponible, l'appli l'annonce (« Nouvelle version : recharger ») et ne s'interrompt jamais au milieu d'une saisie
- **Export rappelé** : un rappel mensuel propose d'exporter une sauvegarde, à garder hors du téléphone

**Écrans** : Aujourd'hui, Carte, Arbres, Forme (jauge, boss, mode blessure, mode voyage, historique), Carnet. Pendant le développement, un écran Recette permet d'avancer le temps et de simuler des semaines.

**Lots**

1. Écran Aujourd'hui, saisie (y compris hors programme), arbres de renfo, jauge de forme, mode blessure, repos déplaçable, fiches d'exercice illustrées, sauvegarde et export, mises à jour sans perte de données.
2. Carte avec ses cols et leurs tests, indicateur « Prêt pour le Spantik », carnet.
3. Météo, modificateurs, boss et courbes.
