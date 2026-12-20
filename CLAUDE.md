# Urbanis — instructions pour Claude Code

Jeu de gestion de transports en commun, navigateur, mobile d'abord, interface en français (i18n fr/en/es/de en cours). Un seul fichier HTML final, sans dépendance ni réseau à l'exécution.

## Règles
- Réponds en français à Alex (le propriétaire). Tout reste original : ne copie ni le nom, ni les illustrations, ni les textes de « City Transport Manager » (référence d'inspiration seulement).
- Monnaie unique : l'euro. Pas d'étoiles ni d'arbre de recherche. Progression par ZONES de ville débloquées par des CONTRATS municipaux.
- Pas de réseau à l'exécution (le jeu est publié comme artefact avec CSP strict) : pas de fetch, pas d'alert/confirm/prompt, localStorage seulement dans try/catch.
- Les cartes réelles viennent d'OpenStreetMap, intégrées à l'avance (≤ ~450 ko par ville) ; mention « © contributeurs OpenStreetMap (ODbL) » dans les Crédits.

## Structure
- `src/head.html` (CSS + squelette DOM), `src/data.js` (window.TM_CITIES : 5 villes Lille, Bordeaux, Lyon, Marseille, Paris), `src/game.js` (une IIFE : simulation + UI + rendu canvas), `src/tail.html`, `src/scenario.js` (réseau de test).
- `python3 build.py` → `out/index.html` (jeu final, le crochet de test `window.__TM_HOOK` est retiré) et `out/test.html` (avec crochet). `dist/index.html` = dernière version construite.
- Tests : `node tools/sim.js` (5 villes, sans interface), `node tools/regress.js` (non-régression), `node tools/bots.js` (équilibrage par bots). `tools/shot.sh` = capture headless Chrome.

## Concepts clés
- Modes : bus (route), tram (route), métro (tunnel droit), train (rail, quartiers « off »), taxis (sans ligne). Correspondances multi-lignes (Dijkstra sur (ligne, nœud)), trafic qui ralentit les bus, événements (pic, match, grève, travaux, panne, météo), jour = 60 s, victoire = objectif d'argent/contrats, faillite < -2000 €.
- Sauvegarde : localStorage `tm4-<ville>` (+ `-sb` bac à sable) et `tm4-prog` (progression, langue, succès).
- API de la simulation exposée à l'UI : `window.TM_X` (zones, contrats, dépôts, prêt, prix des billets, jalons, couverture), `window.TM_UPG` (améliorations), `window.TM_ACH` (succès).

## Feuille de route
1. Fusionner les travaux d'agents (UI sombre, zones/contrats, i18n, cartes OSM) — voir l'historique de la branche `dev`.
2. Vraies cartes OSM par ville (rues, eau, parcs, vrais arrêts) + vrais quartiers.
3. Équilibrage avec de vrais joueurs ; tutoriel ; accessibilité ; perfs sur vrai téléphone.
4. Publication (GitHub Pages ou autre) ; icône/PWA.

## État de la branche `lot2-wip` (instantané en cours de travail)
Fusion de l'UI sombre + accueil/langues (i18n.js), de la simulation (zones, contrats, trafic, événements, dépôts, prêt, jalons, succès) : le code compile et les tests passent sauf 1 (comptabilité des recettes). À finir : brancher les achats de l'UI sur buildLine/buyVehicle/buyTaxi (zones, dépôts), supprimer les restes d'étoiles, traduire les textes de la simulation, vérifier tous les écrans, puis intégrer les vraies cartes OpenStreetMap.
