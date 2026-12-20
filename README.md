# Urbanis

Jeu de gestion de transports en commun jouable dans le navigateur (mobile d'abord) : bus, tram, métro, train et taxis, 5 villes de France.

## Lancer
Ouvrir `dist/index.html` dans un navigateur (fichier unique, aucune dépendance).

## Développer
- `src/` : sources (`head.html`, `data.js`, `game.js`, `tail.html`, `scenario.js` pour les tests).
- `python3 build.py` assemble `out/index.html` (jeu) et `out/test.html` (avec crochet de test).
- `node tools/sim.js` : simulation sans interface sur les 5 villes. `node tools/regress.js` : tests de non-régression.

## Licence des données
Les cartes réelles, quand elles seront intégrées, viendront d'OpenStreetMap : © contributeurs OpenStreetMap (ODbL).
