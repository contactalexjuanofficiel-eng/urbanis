#!/usr/bin/env python3
"""Fusionne les traductions des textes émis par la logique (succès, contrats, améliorations, zones, jalons, événements, erreurs...)
dans src/i18n.js (idempotent). usage: python3 tools/i18n_extra.py"""
import json,os
d=os.path.dirname(os.path.abspath(__file__))+'/..'
X={
# --- erreurs de la logique
"Mode inconnu":["Unknown mode","Modo desconocido","Unbekannter Modus"],
"Mode pas encore débloqué : ouvre de nouvelles zones":["Mode not unlocked yet: open new zones","Modo aún bloqueado: abre nuevas zonas","Modus noch gesperrt: öffne neue Zonen"],
"Arrêts invalides":["Invalid stops","Paradas no válidas","Ungültige Haltestellen"],
"Zone fermée : remplis le contrat municipal pour l’ouvrir":["Closed zone: complete the city contract to open it","Zona cerrada: cumple el contrato municipal para abrirla","Gesperrte Zone: erfülle den städtischen Vertrag, um sie zu öffnen"],
"Ce mode ne dessert que les pôles ferroviaires":["This mode only serves rail hubs","Este modo solo sirve a los nudos ferroviarios","Dieser Modus bedient nur Bahnknoten"],
"Nombre maximal de lignes atteint":["Maximum number of lines reached","Número máximo de líneas alcanzado","Maximale Linienzahl erreicht"],
"Dépôt plein : construis un nouveau dépôt":["Depot full: build a new depot","Cochera llena: construye una nueva","Depot voll: baue ein neues Depot"],
"Fonds insuffisants":["Insufficient funds","Fondos insuficientes","Nicht genug Geld"],
"Nombre maximal de dépôts atteint":["Maximum number of depots reached","Número máximo de cocheras alcanzado","Maximale Depotzahl erreicht"],
# --- contrats
"Premier réseau":["First network","Primera red","Erstes Netz"],
"Service de qualité":["Quality service","Servicio de calidad","Qualitätsservice"],
"Gestion saine":["Sound management","Gestión saneada","Solide Wirtschaft"],
"Transport lourd":["Heavy transit","Transporte pesado","Schwerverkehr"],
"Réseau d’excellence":["Network of excellence","Red de excelencia","Exzellenznetz"],
"Métropole connectée":["Connected metropolis","Metrópoli conectada","Vernetzte Metropole"],
"Transporter {n} voyageurs":["Carry {n} passengers","Transportar {n} viajeros","{n} Fahrgäste befördern"],
"Satisfaction ≥ {n} %":["Satisfaction ≥ {n}%","Satisfacción ≥ {n} %","Zufriedenheit ≥ {n} %"],
"Relier {n} quartiers par une même ligne":["Link {n} districts on a single line","Unir {n} barrios con una misma línea","{n} Stadtteile mit einer Linie verbinden"],
"{n} jours consécutifs bénéficiaires":["{n} profitable days in a row","{n} días seguidos con beneficios","{n} Gewinntage in Folge"],
"{n} % de couverture des zones ouvertes":["{n}% coverage of open zones","{n} % de cobertura de las zonas abiertas","{n} % Abdeckung der offenen Zonen"],
"Avoir un tram, un métro ou un train en service":["Run a tram, metro or train","Tener un tranvía, metro o tren en servicio","Eine Tram, U-Bahn oder Bahn betreiben"],
"Moins de {n} % de voyageurs perdus sur une journée":["Lose fewer than {n}% of passengers in a day","Menos de {n} % de viajeros perdidos en un día","Weniger als {n} % verlorene Fahrgäste an einem Tag"],
"Objectif de {c}":["Goal of {c}","Objetivo de {c}","Ziel von {c}"],
"Contrat rempli : {c} · zone « {z} » ouverte · +{m}":["Contract fulfilled: {c} · zone “{z}” opened · +{m}","Contrato cumplido: {c} · zona «{z}» abierta · +{m}","Vertrag erfüllt: {c} · Zone „{z}“ geöffnet · +{m}"],
"Contrat : {c}":["Contract: {c}","Contrato: {c}","Vertrag: {c}"],
"Termine les contrats municipaux, puis remplis ta caisse jusqu’à {m} pour débloquer la ville suivante.":["Complete the city contracts, then fill your cash up to {m} to unlock the next city.","Completa los contratos municipales y llena tu caja hasta {m} para desbloquear la siguiente ciudad.","Erfülle die städtischen Verträge und fülle deine Kasse bis {m}, um die nächste Stadt freizuschalten."],
"Niv. {n}":["Lv. {n}","Nv. {n}","Stufe {n}"],
"Zone fermée : {z}":["Closed zone: {z}","Zona cerrada: {z}","Gesperrte Zone: {z}"],
# --- jalons
"{n} ligne{n#|s} en service":["{n} line{n#|s} in service","{n} línea{n#|s} en servicio","{n} Linie{n#|n} in Betrieb"],
"Transporter {n} passagers":["Carry {n} passengers","Transportar {n} pasajeros","{n} Fahrgäste befördern"],
"Desservir {n} quartiers":["Serve {n} districts","Dar servicio a {n} barrios","{n} Stadtteile bedienen"],
"{n} véhicule{n#|s} électrique{n#|s}":["{n} electric vehicle{n#|s}","{n} vehículo{n#|s} eléctrico{n#|s}","{n} Elektrofahrzeug{n#|e}"],
"{n} taxi{n#|s} en service":["{n} taxi{n#|s} in service","{n} taxi{n#|s} en servicio","{n} Taxi{n#|s} im Einsatz"],
"Parcourir {n} km":["Cover {n} km","Recorrer {n} km","{n} km zurücklegen"],
"Tenir {n} jours":["Last {n} days","Aguantar {n} días","{n} Tage durchhalten"],
"Satisfaction {n} %":["Satisfaction {n}%","Satisfacción {n} %","Zufriedenheit {n} %"],
"{n} modes de transport exploités":["{n} transport modes operated","{n} modos de transporte explotados","{n} Verkehrsmittel betrieben"],
"Jalon : {n} · +{m}":["Milestone: {n} · +{m}","Hito: {n} · +{m}","Meilenstein: {n} · +{m}"],
# --- événements
"{e} à {n} : affluence ×3":["{e} in {n}: crowds ×3","{e} en {n}: afluencia ×3","{e} in {n}: Andrang ×3"],
"Match au stade de {n} : afflux de supporters":["Match at the {n} stadium: influx of fans","Partido en el estadio de {n}: llegada de aficionados","Spiel im Stadion von {n}: Ansturm der Fans"],
"Fin du match à {n} : retour massif vers {d}":["Match over in {n}: mass exodus towards {d}","Fin del partido en {n}: regreso masivo hacia {d}","Spielende in {n}: Massenrückreise nach {d}"],
"Grève : ligne {l} ({m}) à l’arrêt":["Strike: line {l} ({m}) stopped","Huelga: línea {l} ({m}) parada","Streik: Linie {l} ({m}) steht still"],
"Travaux entre {a} et {b} : vitesse /2":["Roadworks between {a} and {b}: speed halved","Obras entre {a} y {b}: velocidad /2","Bauarbeiten zwischen {a} und {b}: Tempo halbiert"],
"Panne : {v} de la ligne {l} immobilisé":["Breakdown: {v} on line {l} immobilised","Avería: {v} de la línea {l} inmovilizado","Panne: {v} der Linie {l} liegt fest"],
"véhicule":["vehicle","vehículo","Fahrzeug"],
"Pluie : taxis très demandés, bus plus lents":["Rain: taxis in high demand, buses slower","Lluvia: taxis muy solicitados, autobuses más lentos","Regen: Taxis stark gefragt, Busse langsamer"],
"Excellence en {d} j":["Excellence in {d} d","Excelencia en {d} d","Exzellenz in {d} T"],
# --- finances
"Intérêts du prêt":["Loan interest","Intereses del préstamo","Kreditzinsen"],
"Plafond":["Limit","Límite","Obergrenze"],
"Prélèvement par jour":["Daily repayment","Cargo diario","Tägliche Abbuchung"],
# --- succès
"Première ligne":["First line","Primera línea","Erste Linie"],"Ouvre ta première ligne":["Open your first line","Abre tu primera línea","Eröffne deine erste Linie"],
"Premier tram":["First tram","Primer tranvía","Erste Tram"],"Inaugure une ligne de tram":["Open a tram line","Inaugura una línea de tranvía","Eröffne eine Tramlinie"],
"Premier métro":["First metro","Primer metro","Erste U-Bahn"],"Inaugure une ligne de métro":["Open a metro line","Inaugura una línea de metro","Eröffne eine U-Bahn-Linie"],
"Premier train":["First train","Primer tren","Erster Zug"],"Relie deux pôles par le train":["Link two hubs by train","Une dos nudos por tren","Verbinde zwei Knoten per Bahn"],
"Mille voyageurs":["A thousand riders","Mil viajeros","Tausend Fahrgäste"],"Transporte 1 000 passagers dans une partie":["Carry 1,000 passengers in one game","Transporta 1 000 pasajeros en una partida","Befördere 1 000 Fahrgäste in einer Partie"],
"Grande affluence":["Rush hour","Gran afluencia","Großer Andrang"],"Transporte 5 000 passagers dans une partie":["Carry 5,000 passengers in one game","Transporta 5 000 pasajeros en una partida","Befördere 5 000 Fahrgäste in einer Partie"],
"Flotte de taxis":["Taxi fleet","Flota de taxis","Taxiflotte"],"Mets 10 taxis en service":["Put 10 taxis into service","Pon 10 taxis en servicio","Setze 10 Taxis ein"],
"Zéro perdu":["Zero lost","Cero perdidos","Keiner verloren"],"Termine une journée (≥ 20 voyageurs) sans aucun passager perdu":["End a day (≥ 20 riders) without losing a single passenger","Termina un día (≥ 20 viajeros) sin perder ningún pasajero","Beende einen Tag (≥ 20 Fahrgäste) ohne verlorenen Fahrgast"],
"Roi de la correspondance":["Transfer king","Rey del transbordo","Umsteige-König"],"Fais voyager 50 passagers avec correspondance":["Carry 50 passengers with a transfer","Haz viajar a 50 pasajeros con transbordo","Befördere 50 Fahrgäste mit Umstieg"],
"Réseau complet":["Complete network","Red completa","Komplettes Netz"],"Exploite 8 lignes en même temps":["Run 8 lines at once","Explota 8 líneas a la vez","Betreibe 8 Linien gleichzeitig"],
"Aucun quartier oublié":["No district forgotten","Ningún barrio olvidado","Kein Stadtteil vergessen"],"Dessers tous les quartiers de la ville":["Serve every district of the city","Da servicio a todos los barrios de la ciudad","Bediene alle Stadtteile"],
"Voyageurs ravis":["Delighted riders","Viajeros encantados","Begeisterte Fahrgäste"],"Atteins 90 % de satisfaction (à partir du jour 3)":["Reach 90% satisfaction (from day 3)","Alcanza el 90 % de satisfacción (a partir del día 3)","Erreiche 90 % Zufriedenheit (ab Tag 3)"],
"Caisse pleine":["Full coffers","Caja llena","Volle Kasse"],"Possède 100 000 € en caisse (hors bac à sable)":["Hold €100,000 in cash (not in sandbox)","Ten 100 000 € en caja (fuera del modo libre)","Besitze 100 000 € in der Kasse (nicht im Sandkasten)"],
"Première amélioration":["First upgrade","Primera mejora","Erstes Upgrade"],"Achète une amélioration de véhicules":["Buy a vehicle upgrade","Compra una mejora de vehículos","Kaufe ein Fahrzeug-Upgrade"],
"Flotte de rêve":["Dream fleet","Flota de ensueño","Traumflotte"],"Équipe une ligne de toutes ses améliorations":["Fit a line with all of its upgrades","Equipa una línea con todas sus mejoras","Rüste eine Linie mit allen Upgrades aus"],
"Imperturbable":["Unflappable","Imperturbable","Unerschütterlich"],"Traverse 5 événements dans une partie":["Get through 5 events in one game","Supera 5 eventos en una partida","Überstehe 5 Ereignisse in einer Partie"],
"Tous temps":["All weather","Todo tiempo","Bei jedem Wetter"],"Vis les 6 types d’événements":["Experience all 6 event types","Vive los 6 tipos de eventos","Erlebe alle 6 Ereignisarten"],
"Premier objectif":["First goal","Primer objetivo","Erstes Ziel"],"Gagne une ville":["Win a city","Gana una ciudad","Gewinne eine Stadt"],
"Trois étoiles":["Three stars","Tres estrellas","Drei Sterne"],"Obtiens 3 étoiles dans une ville":["Earn 3 stars in a city","Consigue 3 estrellas en una ciudad","Erhalte 3 Sterne in einer Stadt"],
"Maître des cinq villes":["Master of the five cities","Maestro de las cinco ciudades","Meister der fünf Städte"],"Gagne les 5 villes":["Win all 5 cities","Gana las 5 ciudades","Gewinne alle 5 Städte"],
"Nouveau quartier":["New district","Nuevo barrio","Neuer Stadtteil"],"Ouvre une deuxième zone grâce à un contrat municipal":["Open a second zone with a city contract","Abre una segunda zona con un contrato municipal","Öffne eine zweite Zone durch einen städtischen Vertrag"],
"Ville ouverte":["Open city","Ciudad abierta","Offene Stadt"],"Ouvre toutes les zones de la ville par contrats":["Open every zone of the city through contracts","Abre todas las zonas de la ciudad mediante contratos","Öffne alle Zonen der Stadt per Vertrag"],
"Investisseur":["Investor","Inversor","Investor"],"Achète une amélioration de réseau":["Buy a network upgrade","Compra una mejora de red","Kaufe ein Netz-Upgrade"],
"Nouveau dépôt":["New depot","Nueva cochera","Neues Depot"],"Construis un deuxième dépôt":["Build a second depot","Construye una segunda cochera","Baue ein zweites Depot"],
"Collectionneur de jalons":["Milestone collector","Coleccionista de hitos","Meilenstein-Sammler"],"Accomplis 10 jalons dans une partie":["Complete 10 milestones in one game","Cumple 10 hitos en una partida","Erreiche 10 Meilensteine in einer Partie"],
"Architecte libre":["Free architect","Arquitecto libre","Freier Architekt"],"Joue en bac à sable":["Play in sandbox mode","Juega en modo libre","Spiele im Sandkasten-Modus"],
# --- améliorations réseau
"Embarquement rapide":["Fast boarding","Embarque rápido","Schnelles Einsteigen"],"Arrêts 15 % plus courts":["Stops 15% shorter","Paradas un 15 % más cortas","Halte 15 % kürzer"],"Arrêts 30 % plus courts":["Stops 30% shorter","Paradas un 30 % más cortas","Halte 30 % kürzer"],
"Efficacité énergétique":["Energy efficiency","Eficiencia energética","Energieeffizienz"],"Salaires −5 %":["Wages −5%","Salarios −5 %","Löhne −5 %"],"Salaires −10 %":["Wages −10%","Salarios −10 %","Löhne −10 %"],
"Remise flotte":["Fleet discount","Descuento de flota","Flottenrabatt"],"Prix des véhicules −8 %":["Vehicle prices −8%","Precio de vehículos −8 %","Fahrzeugpreise −8 %"],"Prix des véhicules −16 %":["Vehicle prices −16%","Precio de vehículos −16 %","Fahrzeugpreise −16 %"],
"Dépannage":["Breakdown service","Asistencia técnica","Pannenhilfe"],"Pannes plus rares et 30 % plus courtes":["Rarer breakdowns, 30% shorter","Averías más raras y un 30 % más cortas","Seltenere Pannen, 30 % kürzer"],"Pannes plus rares et 60 % plus courtes":["Rarer breakdowns, 60% shorter","Averías más raras y un 60 % más cortas","Seltenere Pannen, 60 % kürzer"],
"Portée des arrêts":["Stop reach","Alcance de las paradas","Haltestellenreichweite"],"Rayon de desserte ×1,25 (+ demande)":["Service radius ×1.25 (+ demand)","Radio de servicio ×1,25 (+ demanda)","Einzugsradius ×1,25 (+ Nachfrage)"],"Rayon de desserte ×1,5 (+ demande)":["Service radius ×1.5 (+ demand)","Radio de servicio ×1,5 (+ demanda)","Einzugsradius ×1,5 (+ Nachfrage)"],
# --- améliorations véhicules
"Bus électrique":["Electric bus","Autobús eléctrico","Elektrobus"],"Salaires −20 %":["Wages −20%","Salarios −20 %","Löhne −20 %"],
"Capacité +":["Capacity +","Capacidad +","Kapazität +"],"Places +25 %":["Seats +25%","Plazas +25 %","Plätze +25 %"],
"Climatisation":["Air conditioning","Aire acondicionado","Klimaanlage"],"Satisfaction +25 % par voyageur":["Satisfaction +25% per rider","Satisfacción +25 % por viajero","Zufriedenheit +25 % pro Fahrgast"],
"Moteur optimisé":["Tuned engine","Motor optimizado","Optimierter Motor"],"Vitesse +10 %":["Speed +10%","Velocidad +10 %","Tempo +10 %"],
"Voie réservée":["Bus lane","Carril reservado","Eigene Spur"],"Congestion −60 %":["Congestion −60%","Congestión −60 %","Stau −60 %"],
"Rames économes":["Efficient sets","Unidades eficientes","Sparsame Züge"],"Rames allongées":["Longer sets","Unidades alargadas","Verlängerte Züge"],
"Motorisation renforcée":["Stronger motors","Motorización reforzada","Stärkere Motoren"],"Priorité aux feux":["Signal priority","Prioridad semafórica","Ampelvorrang"],"Vitesse +5 %, satisfaction +10 %":["Speed +5%, satisfaction +10%","Velocidad +5 %, satisfacción +10 %","Tempo +5 %, Zufriedenheit +10 %"],
"Récupération d’énergie":["Energy recovery","Recuperación de energía","Energierückgewinnung"],"Rames plus longues":["Longer trains","Trenes más largos","Längere Züge"],"Traction optimisée":["Optimised traction","Tracción optimizada","Optimierter Antrieb"],
"Pilotage automatique":["Automatic pilot","Pilotaje automático","Automatischer Betrieb"],"Salaires −15 %, vitesse +5 %":["Wages −15%, speed +5%","Salarios −15 %, velocidad +5 %","Löhne −15 %, Tempo +5 %"],
"Traction économe":["Efficient traction","Tracción eficiente","Sparsamer Antrieb"],"Voitures supplémentaires":["Extra carriages","Vagones adicionales","Zusätzliche Wagen"],"Motrices puissantes":["Powerful locomotives","Locomotoras potentes","Leistungsstarke Loks"],"Signalisation moderne":["Modern signalling","Señalización moderna","Moderne Signaltechnik"],
# --- noms propres traduisibles
"La Garonne":["The Garonne","El Garona","Die Garonne"],"Le Rhône":["The Rhône","El Ródano","Die Rhône"],"La Saône":["The Saône","El Saona","Die Saône"],"Mer Méditerranée":["Mediterranean Sea","Mar Mediterráneo","Mittelmeer"],"La Seine":["The Seine","El Sena","Die Seine"],
# --- zones
"Centre-ville":["City centre","Centro","Stadtzentrum"],"Couronne nord-ouest":["North-west belt","Corona noroeste","Nordwestlicher Gürtel"],"Métropole est":["Eastern metropolis","Metrópoli este","Metropole Ost"],"Sud et ouest":["South and west","Sur y oeste","Süden und Westen"],
"Centre historique":["Historic centre","Centro histórico","Historisches Zentrum"],"Quais et gare":["Quays and station","Muelles y estación","Kais und Bahnhof"],"Nord-ouest":["North-west","Noroeste","Nordwesten"],"Rive droite":["Right bank","Margen derecha","Rechtes Ufer"],"Campus et ouest":["Campus and west","Campus y oeste","Campus und Westen"],
"Presqu’île":["The Presqu’île","La Presqu’île","Die Presqu’île"],"Pentes et Confluence":["Slopes and Confluence","Cuestas y Confluence","Hänge und Confluence"],"Est lyonnais":["Eastern Lyon","Este lionés","Lyoner Osten"],"Ouest et Saône":["West and Saône","Oeste y Saona","Westen und Saône"],"Sud industriel":["Industrial south","Sur industrial","Industrieller Süden"],
"Vieux-Port et gares":["Old Port and stations","Puerto Viejo y estaciones","Alter Hafen und Bahnhöfe"],"Corniche et stade":["Corniche and stadium","Corniche y estadio","Corniche und Stadion"],"Quartiers est":["Eastern districts","Barrios del este","Östliche Stadtteile"],"Port et nord":["Port and north","Puerto y norte","Hafen und Norden"],"Nord-est technopôle":["North-east tech park","Tecnopolo noreste","Technologiepark Nordost"],
"Paris centre":["Central Paris","París centro","Zentrum von Paris"],"Rive gauche et Ouest":["Left Bank and West","Margen izquierda y oeste","Linkes Ufer und Westen"],"Nord-Est parisien":["North-east Paris","Noreste de París","Pariser Nordosten"],"La Défense et Ouest":["La Défense and West","La Défense y oeste","La Défense und Westen"],"Sud":["South","Sur","Süden"],"Banlieue nord et est":["Northern and eastern suburbs","Periferia norte y este","Nördliche und östliche Vororte"],
}
js=open(d+'/src/i18n.js',encoding='utf-8').read()
a=js.index('window.TM_I18N=')+15;b=js.rindex(';')
D=json.loads(js[a:b])
for k,(en,es,de) in X.items():
    D['en'][k]=en;D['es'][k]=es;D['de'][k]=de
out=js[:a]+'{\n'+',\n'.join('"%s": {\n'%l+',\n'.join(json.dumps(k,ensure_ascii=False)+": "+json.dumps(v,ensure_ascii=False) for k,v in D[l].items())+('\n}' if D[l] else '}') if D[l] else '"%s": {}'%l for l in D)+'\n}'+js[b:]
open(d+'/src/i18n.js','w',encoding='utf-8').write(out)
print('ajoutées',len(X))
