# Urbanis — fusion UI + logique (m2)

Sources : `src/` (head.html, data.js, game.js, i18n.js, scenario.js) -> `python3 build.py` -> `out/index.html` (jeu) et `out/test.html` (hook + scénarios).
Vérifs : `tools/syntax.sh` (node --check du JS final extrait de index.html), `node tools/regress.js`, `node tools/sim.js`, `node tools/bots.js ...`, `python3 tools/i18n_check.py`.
Captures : `python3 tools/shots.py W H prefix [noms]` (parcours complet défini dans `tools/shots_steps.json`, sortie `/tmp/shots/`), `tools/pshot.py`.
Traductions des textes de la logique : `python3 tools/i18n_extra.py` (idempotent, fusionne dans src/i18n.js).

## Intégré
1. **Achats via la logique** : `confirmBuild` -> `buildLine`, achat de véhicule (fiche ligne et catalogue Acheter) -> `buyVehicle`, taxi -> `buyTaxi`, retrait -> `sellVehicle` / `sellTaxi`, suppression -> `removeLine` (toujours sans remboursement, comme annoncé à l'écran). Plus aucun `S.money -=` dans l'UI (sauf logique). Erreurs : `TM_X.errText(code)` traduit par `tr()`, en toast + message rouge dans la feuille « Construire » (`UI.berr`, 5 s) ; tap sur une zone fermée pendant la construction = même message. Le bouton Valider est grisé si `lineCheck` refuse (dépôt plein, zone...). Les prix affichés tiennent compte de la remise flotte (`vcost`). Le remboursement affiché = véhicule le moins chargé (celui que `sellVehicle` retire).
2. **Plus de trace de monnaie « étoiles »/recherche/cartes/boutique** (code et CSS). Jalons : `reward` numérique en €. Objectifs : contrat actif + progression ; onglet Quartiers lit `coverage().byNode[i]` (objet) et marque les quartiers fermés. Finances : subvention (estimation du jour, % réel), intérêts du prêt, historique avec subvention/intérêts ; prêt avec plafond/disponible/prélèvement quotidien ; dépôts (max 8 géré) ; Exploitation (niveaux 1/2 depuis `networkList`).
   Les 3 étoiles de **notation de ville** (écran de victoire, scores) sont conservées : ce n'est pas une monnaie mais la note de rapidité (`PROG.stars`, utilisée par la logique et les tests). Le libellé « 3 ★ en N j » est devenu « Excellence en N j ».
3. **Événements** : un seul toast (émis par la logique, texte via `evLabel(ev)` traduit : kind + paramètres, plus de phrase française stockée en dur) ; la pastille « ⚡ N s » reste sur le quartier. `fxPing` protégé par `typeof fxPing==='function'` partout. Succès : toasts traduits par `tr()`. Bannière « Contrat accompli » sans toast doublon.
4. **Comptabilité (test)** : l'échec « pas de double comptage » venait du **test**, pas du jeu : il ne connaissait pas la subvention, les intérêts/remboursements du prêt, ni les primes de jalons et de contrats (`S.msGain`). Il vérifie maintenant Δargent = recettes − salaires + subvention − intérêts − remboursements + primes (missions + jalons + contrats). Aucun crédit d'argent fantôme dans le code.
5. **Bug de jeu corrigé** : le jalon « Satisfaction 60 % » (+50 €) se déclenchait à la seconde 0 (satisfaction de départ 70 %) ; il n'est mesuré qu'à partir du jour 3. La bannière de zone ne se déclenche plus à tort en bac à sable ni après changement de partie.
6. **i18n** : textes de la logique traduits (contrats, conditions, jalons, succès, améliorations véhicule/réseau, zones, erreurs, événements, titres) en en/es/de ; clés = texte français (les `tid('zone.z1')` etc. ne servaient pas : ids partagés entre villes). `i18n_check.py` propre (il vérifie aussi les noms de zones/sous-titres de data.js).
7. **Cadrage** : la caméra se cadre sur la zone ouverte (+ marge) tant que le joueur n'a pas bougé, et se recadre à l'ouverture d'une zone. Les cartes flottantes (Objectifs) et les feuilles ne se chevauchent plus sur mobile.
8. **Vérifié visuellement** (390x844 en entier ; 360x640, 844x390, 1280x800 : accueil/villes/partie/contrats/construction + erreur/véhicules/dépôts/exploitation/finances/prêt/lignes/objectifs/menu/victoire/faillite/bac à sable) et en anglais. Parcours automatisé complet : nouvelle partie Lille -> ligne de 3 quartiers -> contrat « Premier réseau » accompli -> bannière + zone ouverte (2/4) -> primes.
   Résultats : regress 1203/1203 ; sim.js 5 villes OK ; bots (1 graine) expert 16/25/27/34/38 jours, passif ne gagne qu'à Lille/Bordeaux (comme simB).

## Imparfait / à savoir
- Les lignes se dessinent encore à travers les zones fermées ; les étiquettes de quartiers proches des boutons de droite passent dessous.
- Les cartes « Jour N terminé » et toasts existants restent en français si la langue change après leur création.
- Anciennes missions (MISSIONS) toujours présentes en plus des contrats et jalons (elles versent aussi des €).
- « toutes les N min » (fréquence) est calculé côté UI et peut être élevé avec 1 seul véhicule.
- Pas de service worker (donc pas de hors-ligne garanti). Noms de villes/quartiers non traduits.
- `tools/bots.js` : les noms de stratégie sont `expert, expertT, expertM, expertR, progres, malin, moyen, casuel, bus, passif`.
