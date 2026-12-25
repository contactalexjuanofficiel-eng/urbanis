# Urbanis — instructions pour Claude Code

Jeu de gestion de transports en commun, navigateur, mobile d'abord, interface en français (i18n fr/en/es/de en cours). Un seul fichier HTML final, sans dépendance ni réseau à l'exécution.

## Règles
- Réponds en français à Alex (le propriétaire). Tout reste original : ne copie ni le nom, ni les illustrations, ni les textes de « City Transport Manager » (référence d'inspiration seulement).
- Monnaie unique : l'euro. Pas d'étoiles ni d'arbre de recherche. Progression par ZONES de ville débloquées par des CONTRATS municipaux.
- Pas de réseau à l'exécution (le jeu est publié comme artefact avec CSP strict) : pas de fetch, pas d'alert/confirm/prompt, localStorage seulement dans try/catch.
- Publication : Alex autorise à mettre en ligne SANS lui demander après chaque changement terminé et testé : push de `dev`, mise à jour de GitHub Pages (`node tools/pages.js /home/user/urbanis-pages`, commit + push de `gh-pages`) et de l'artefact claude.ai.
- Si des données OpenStreetMap sont intégrées un jour (≤ ~450 ko par ville), ajouter la mention « © contributeurs OpenStreetMap (ODbL) » dans les Crédits.

## Structure
- `src/head.html` (CSS + squelette DOM), `src/data.js` (window.TM_CITIES : 5 villes Lille, Bordeaux, Lyon, Marseille, Paris), `src/game.js` (une IIFE : simulation + UI + rendu canvas), `src/tail.html`, `src/scenario.js` (réseau de test).
- `python3 build.py` → `out/index.html` (jeu final, le crochet de test `window.__TM_HOOK` est retiré) et `out/test.html` (avec crochet). `dist/index.html` = dernière version construite.
- Tests : `node tools/sim.js` (5 villes, sans interface), `node tools/regress.js` (non-régression), `node tools/bots.js` (équilibrage par bots). `tools/shot.sh` = capture headless Chrome.

## Concepts clés
- Modes : bus (route), tram (route), métro (tunnel droit), train (rail, quartiers « off »), taxis (sans ligne). Correspondances multi-lignes (Dijkstra sur (ligne, nœud)), trafic qui ralentit les bus, événements (pic, match, grève, travaux, panne, météo), jour = 60 s, victoire = objectif d'argent/contrats, faillite < -2000 €.
- Sauvegarde : localStorage `tm4-<ville>` (+ `-sb` bac à sable) et `tm4-prog` (progression, langue, succès).
- API de la simulation exposée à l'UI : `window.TM_X` (zones, contrats, dépôts, prêt, prix des billets, jalons, couverture), `window.TM_UPG` (améliorations), `window.TM_ACH` (succès).

## Feuille de route
1. ~~Fusionner les travaux d'agents (UI sombre, zones/contrats, i18n)~~ — fait.
2. Vraies cartes OSM par ville (rues, eau, parcs, vrais arrêts) + vrais quartiers.
3. Équilibrage avec de vrais joueurs ; tutoriel ; accessibilité ; perfs sur vrai téléphone.
4. Publication (GitHub Pages ou autre) ; icône/PWA.

## État (dev, v1.9)
- v1.9 **événement de Noël** (du 18 décembre au 6 janvier, `XMAS` ; jamais avant le défi n°25 pour ne pas changer les défis déjà joués) : défis `x:1` ajoutés à la fin de `TM_DAILY` (hors rotation ordinaire, `DBASE`/`DXMAS`) ; `on:'MM-JJ'` = défi réservé à une date (24, 25, 31 décembre), les autres tournent. Neige sur la carte (`#snow`, classe `#app.xmas`, coupée par « Animations réduites »), bandeau sur l'accueil (`homeXmas`), livrée « Noël » (`ev:'noel'`, `livOk`) et badge « Esprit de Noël » gagnés en terminant un défi de Noël. En mode Ville, l'événement « Soldes » devient « Marché de Noël ».
- v1.8 « La ligne du jour » : **défi du jour** (`TM_DAILY` dans data.js, 31 scénarios réalistes : match, grève, neige, concert, travaux, vacances…). Numéro = jours depuis le 1er décembre 2026 (`DLY.epoch`, date locale), scénario tiré d'une permutation fixe par cycle (`dailyOrder`, jamais deux fois la même ville de suite) : même défi pour tous, hors ligne. `startDaily(n)` : toutes les zones ouvertes, budget `s.b`, modes interdits `s.ban` (`dailyBan`), bus ralentis `s.slow`, pas de taxi ni d'emprunt, aucune sauvegarde (`S.daily`, clé `tm4-daily` jamais écrite). Préparation (simulation figée) puis pointe de `DLY.dur` s : flux `s.n×DLY.flow` voyageurs marqués `p.ev` des quartiers `f` vers `to`. Score = 100 × flux servi × (0,6 + 0,15 × satisfaction + 0,25 × argent restant/budget). Partage : texte sans emoji (`dailyShareText`), feuille de partage, presse-papiers ou zone de texte. Résultats et série dans `PROG.dly` (meilleur score par numéro).
- **Carrière** (`PROG.car`, `carInit` assainit) : XP (défi : 50 + score + bonus de série ; Ville : journée bénéficiaire 5, contrat 60, plan réalisé 200 ; rien en bac à sable), 10 niveaux (`LVXP`, `LVN`), livrées = palettes des nouvelles lignes (`LIV`, `palette()`), 8 badges, nom de compagnie, calendrier du mois. Accueil : carte « Défi du jour » + ligne carrière ; vue `UI.hv='career'`.
- Équilibrage des défis : `node tools/daily_bots.js` (bots réactif/basique/paresseux) — viser bon joueur 70–85 %, paresseux < 45 %.
- `lot2-wip` est fusionnée dans `dev`. Progression : contrats municipaux par zone (une zone ouverte par contrat, prime en euros), puis contrat final « Plan de mobilité » (couverture ≥ 60 %, satisfaction ≥ 65 %, caisse ≥ objectif de la ville) = victoire. Plus d'étoiles : mentions bien / très bien / excellence selon le nombre de jours (`CITY.par`).
- Guide interactif (`TUT` dans game.js) : chaque étape attend l'action du joueur (`w`).
- Carte réelle : `src/geo.js` (routes, eau, parcs, rail) généré depuis Overture Maps (dérivé d'OpenStreetMap, ODbL) : `pip install pyarrow shapely`, `python3 tools/geo_fetch.py <cache>` puis `python3 tools/geo_build.py <cache>`. Crédit « © OpenStreetMap » affiché sur la carte et dans les crédits (obligatoire). Sans `geo.js`, l'ancien rendu procédural (`data.js` : `parks`, `lakes`, `ring`, `water`) reste utilisé.
- Accueil : toutes les villes au choix dès le départ (vignette dessinée depuis `geo.js`, « Reprendre » / « Recommencer à zéro », guide pas à pas en option).
- Carte : vrais bâtiments en relief autour des quartiers (couche `b` de `geo.js`, `paintBuildings`), emprise élargie ; hors des zones ouvertes la carte est floutée (`blurLocked`, appliqué une fois au fond mis en cache).
- Réseaux séparés : numérotation par mode (`lineNo`, `lineCode` : 1, T1, M1, R1), listes Lignes et Véhicules groupées par réseau, taxis en service à part.
- Économie : entretien quotidien par arrêt + usure des véhicules (`VLIFE`, `b.age`, « Renouveler » dans la fiche de ligne). Alertes cliquables en haut de la carte (`alertsList`). Contrat propre à chaque ville (`CITY.ct` : relier deux lieux, condition `link`).
- Bots : `REAL=1` joue avec les vraies règles (zones fermées, contrats) ; sans `REAL`, toutes les zones sont ouvertes.
- GitHub Pages installable : `node tools/pages.js <dossier>` (manifeste, icônes PNG, service worker hors connexion) puis copier dans la branche `gh-pages`.
- Équilibrage vérifié avec `MAXDAY=80 node tools/bots.js <villes> passif,casuel,bus,expert,malin 2` : le joueur passif ne gagne aucune ville, l'occasionnel gagne Lille, les joueurs actifs gagnent tout en 17 à 42 jours.
- Traductions : `python3 tools/i18n_extra.py` puis `python3 tools/i18n_check.py` (doit afficher 0).
- v1.6 — Comptes par ligne : `closeLineDay` fige chaque soir recettes, salaires et entretien réellement payés (`l.wPrev`, `l.mPrev`, historique `l.lh` sur 7 jours avec remplissage moyen, voyageurs refusés `ref`, correspondances `xo`/`xi`). `lineProfit`/`lineStats` lisent ce bilan figé : un achat ne modifie plus la veille. Sauvegarde v6 (journée en cours, historique) ; v4/v5 toujours lues.
- Files d'attente par ligne : `waitAt(l,s)` / `lineWait(l)` ne comptent que les voyageurs qui attendent cette ligne (correspondances comprises).
- Simulateur d'achat (`buySim`, `simTable` dans la fiche de ligne), assistant d'exploitation (`advisor`, bouton ampoule `#bAst`, panneau `assistSheet`), analyse 7 jours (`lineAnalysis`, `analysisUI` : rôle dans le réseau, lignes partenaires, recettes apportées aux autres lignes).
- Lignes tracées sur les vraies rues (bus, tram) et voies ferrées (train) : `routeGeom` (graphe recousu, composante principale), `leg.vis` pour l'affichage seulement ; la simulation garde ses longueurs.
- `build.py` copie automatiquement `out/index.html` dans `dist/`.
- v1.7 — Modèles de véhicules : 10 modèles (`VT` : mini, std, elec, art, tram, tramL, metro, metroA, train, train2), chacun avec `desc`, `unl` (zones ouvertes nécessaires, plafonné au nombre de zones de la ville) et `sd` (dessin de profil). `sideSVG`/`vehSide` dessinent l'illustration de profil (SVG généré, aucune image externe) dans le catalogue Véhicules › Acheter, les cartes de modèles de la fiche de ligne et le comparatif d'achat.

