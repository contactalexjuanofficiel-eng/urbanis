(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
function seeded(seed){return function(){seed=(seed*16807)%2147483647;return seed/2147483647}}
// ---------- i18n : dictionnaire I18N (src/i18n.js) ; la clé = texte français d'origine ----------
var I18N=window.TM_I18N||{fr:{}},LANG='fr',LANGS=['fr','en','es','de'],LOC={fr:'fr-FR',en:'en-GB',es:'es-ES',de:'de-DE'},LNAME={fr:'Français',en:'English',es:'Español',de:'Deutsch'},NF={};
function tid(k,f){var d=I18N[LANG],v=d&&d[k];return v==null?f:v}
function tr(k){if(typeof k!=='string')return k;var d=I18N[LANG],v=d&&d[k];return v==null?k:v}
function _t(k,p){var s=tr(k);if(p){s=s.replace(/\{(\w+)#([^|}]*)\|([^}]*)\}/g,function(m,n,a,b){var v=+p[n];return LANG==='fr'?(v>=2?b:a):(v===1?a:b)}).replace(/\{(\w+)\}/g,function(m,n){return p[n]!==undefined?p[n]:m})}return s}
function nfOf(o){var k=LANG+JSON.stringify(o||0);return NF[k]||(NF[k]=new Intl.NumberFormat(LOC[LANG],o))}
function nfmt(n,o){try{return nfOf(o).format(n)}catch(e){return String(n)}}
function setDocLang(){try{document.documentElement.lang=LANG}catch(e){}}
function detectLang(){var l=((typeof navigator!=='undefined'&&navigator.language)||'fr').slice(0,2).toLowerCase();return LANGS.indexOf(l)>=0?l:'fr'}
function fmt(n){return nfmt(Math.round(n),{style:'currency',currency:'EUR',maximumFractionDigits:0})}
function sgn(n){return (n>=0?'+':'−')+fmt(Math.abs(n))}
var COLORS=['#e4572e','#2e86ab','#17a398','#e09f1f','#8e5ea2','#5f9e3d','#d6537a','#3f6fd1'];
var MODE_ORDER=['bus','tram','metro','train'];
var MODES={
  bus:{name:'Bus',ico:'🚌',letter:'B',stop:300,speed:0.8,dwell:0.9,road:true,base:3.0,km:1.5,first:'std',veh:['mini','std','elec','art']},
  tram:{name:'Tram',ico:'🚋',letter:'T',stop:700,speed:0.95,dwell:1.1,road:true,base:3.7,km:1.9,first:'tram',veh:['tram','tramL']},
  metro:{name:'Métro',ico:'🚇',letter:'M',stop:1800,speed:1.5,dwell:1.3,road:false,base:4.8,km:2.4,first:'metro',veh:['metro','metroA']},
  train:{name:'Train',ico:'🚆',letter:'R',stop:2500,speed:2.2,dwell:1.8,road:false,base:7.5,km:3.3,first:'train',veh:['train','train2'],rail:true}
};
var VT={
  // modèles de véhicules : unl = zones ouvertes nécessaires ; desc = présentation ; sd = dessin de profil (h hauteur, dk niveaux, roof toit, nose avant)
  mini:{mode:'bus',lab:'Minibus',cap:9,cost:1500,wage:120,len:16,w:9,cars:1,unl:1,desc:'Petit et économique : idéal pour une ligne de quartier peu fréquentée.',sd:{h:22,roof:'',nose:'van'}},
  std:{mode:'bus',lab:'Bus',cap:16,cost:2500,wage:180,len:24,w:10,cars:1,desc:'Le bus polyvalent : bon équilibre entre places et salaire.',sd:{h:28,roof:'',nose:'bus'}},
  elec:{mode:'bus',lab:'Bus électrique',cap:16,cost:3800,wage:140,len:24,w:10,cars:1,unl:2,elec:true,desc:'Plus cher à l\u2019achat, mais moins coûteux à faire rouler et plus durable.',sd:{h:29,roof:'batt',nose:'bus'}},
  art:{mode:'bus',lab:'Bus articulé',cap:28,cost:4500,wage:300,len:38,w:10,cars:2,desc:'Deux caisses articulées : beaucoup de places pour les lignes chargées.',sd:{h:28,roof:'',nose:'bus'}},
  tram:{mode:'tram',lab:'Rame de tram',cap:45,cost:6500,wage:280,len:46,w:10,cars:2,desc:'Rame standard à deux caisses, sur voie réservée.',sd:{h:30,roof:'pant',nose:'round'}},
  tramL:{mode:'tram',lab:'Tram long',cap:70,cost:9500,wage:360,len:62,w:10,cars:3,unl:3,desc:'Trois caisses : plus de places par conducteur sur les axes très fréquentés.',sd:{h:30,roof:'pant',nose:'round'}},
  metro:{mode:'metro',lab:'Rame de métro',cap:110,cost:16000,wage:520,len:62,w:10,cars:4,desc:'Rame de quatre voitures avec conducteur.',sd:{h:30,roof:'',nose:'flat'}},
  metroA:{mode:'metro',lab:'Métro automatique',cap:110,cost:23000,wage:160,len:62,w:10,cars:4,unl:4,elec:true,desc:'Sans conducteur : très cher à l\u2019achat, salaire réduit à la seule surveillance.',sd:{h:30,roof:'',nose:'pano'}},
  train:{mode:'train',lab:'Train',cap:200,cost:24000,wage:750,len:80,w:11,cars:5,desc:'Train régional à un niveau.',sd:{h:32,roof:'pant',nose:'train'}},
  train2:{mode:'train',lab:'Train à deux niveaux',cap:320,cost:36000,wage:950,len:84,w:12,cars:5,unl:5,desc:'Deux étages de voyageurs : la plus grande capacité du jeu.',sd:{h:42,dk:2,roof:'pant',nose:'train'}}
};
var TAXI={cost:1800,wage:110,max:12,speed:1.0,base:5,km:3.0,poach:12,radius:6,demand:0.25,patience:30};
var CFG={dayLen:60,maxLines:8,patience:50,demand:17};
var TYPES={res:{col:'#a9cbe6',pop:1.2,att:0.8,lab:'Résidentiel'},com:{col:'#f0b66b',pop:0.8,att:1.7,lab:'Commerces'},off:{col:'#b79ad6',pop:0.8,att:1.4,lab:'Bureaux'},ind:{col:'#b4b9c0',pop:0.4,att:0.6,lab:'Industrie'}};
var EVT={res:'Fête de quartier',com:'Soldes',off:'Salon professionnel',ind:'Portes ouvertes'};
var CITIES=window.TM_CITIES;

// ---------- trafic ----------
// Seuls les bus et les taxis (voie routière) sont ralentis : tram, métro, train circulent en site propre.
// Indice de congestion d'une arête = (véhicules route sur l'arête + trafic ambiant × pointe) − seuil libre ; vitesse = 1 / (1 + K · indice · (0,5 + 0,5 · pointe)), plancher MINF.
var TRAF={amb:1.4,free:3,k:0.02,minf:0.45,every:0.5};
// ---------- zones, contrats municipaux, améliorations de réseau, dépôts, prêt ----------
// Zones : data.js (CITY.zones, du centre vers l'extérieur). Seule la 1re est ouverte ; chaque contrat réussi ouvre la suivante.
// Véhicules : nombre de zones ouvertes requis (CITY.unl peut assouplir : Lille).
var UNL_DEF={art:2,tram:2,metro:3,train:4};
// Améliorations de RÉSEAU (2 niveaux, payées en €) : [id, nom, [desc N1, desc N2], [coût N1, coût N2] (× échelle ville)]
var NETU=[
  ['board','Embarquement rapide',['Arrêts 15 % plus courts','Arrêts 30 % plus courts'],[2500,6000]],
  ['energy','Efficacité énergétique',['Salaires −5 %','Salaires −10 %'],[3000,7500]],
  ['fleet','Remise flotte',['Prix des véhicules −8 %','Prix des véhicules −16 %'],[2500,6500]],
  ['tow','Dépannage',['Pannes plus rares et 30 % plus courtes','Pannes plus rares et 60 % plus courtes'],[2000,5000]],
  ['range','Portée des arrêts',['Rayon de desserte ×1,25 (+ demande)','Rayon de desserte ×1,5 (+ demande)'],[3500,8000]]
];
var DEP={cap:50,max:8,cost:6000,grow:0.6};
var LOAN={rate:0.03,repay:0.08,maxF:0.2};
var SUB={pct:0.03};
// ---------- événements ----------
var EVK=['pic','match','greve','travaux','panne','meteo'];
var EVW={pic:26,match:16,greve:10,travaux:16,panne:14,meteo:18};
var EVD={pic:50,match:60,greve:40,travaux:60,panne:25,meteo:60};
// ---------- améliorations de véhicules (par ligne ; effets multiplicatifs, appliqués à tous les véhicules de la ligne) ----------
// [id, nom, description, coût de base, effets]. Coût réel = base × UPG_MULT[mode], arrondi à 50 €.
var UPG_MULT={bus:1,tram:1.6,metro:3,train:4.5};
var UPG={
  bus:[['elec','Bus électrique','Salaires −20 %',3000,{wage:0.8}],['cap','Capacité +','Places +25 %',2500,{cap:1.25}],['clim','Climatisation','Satisfaction +25 % par voyageur',2000,{sat:1.25}],['moteur','Moteur optimisé','Vitesse +10 %',3000,{speed:1.1}],['voie','Voie réservée','Congestion −60 %',4000,{cong:0.4}]],
  tram:[['elec','Rames économes','Salaires −20 %',3000,{wage:0.8}],['cap','Rames allongées','Places +25 %',2500,{cap:1.25}],['clim','Climatisation','Satisfaction +25 % par voyageur',2000,{sat:1.25}],['moteur','Motorisation renforcée','Vitesse +10 %',3000,{speed:1.1}],['feux','Priorité aux feux','Vitesse +5 %, satisfaction +10 %',3500,{speed:1.05,sat:1.1}]],
  metro:[['elec','Récupération d\u2019énergie','Salaires −20 %',3000,{wage:0.8}],['cap','Rames plus longues','Places +25 %',2500,{cap:1.25}],['clim','Climatisation','Satisfaction +25 % par voyageur',2000,{sat:1.25}],['moteur','Traction optimisée','Vitesse +10 %',3000,{speed:1.1}],['auto','Pilotage automatique','Salaires −15 %, vitesse +5 %',4000,{wage:0.85,speed:1.05}]],
  train:[['elec','Traction économe','Salaires −20 %',3000,{wage:0.8}],['cap','Voitures supplémentaires','Places +25 %',2500,{cap:1.25}],['clim','Climatisation','Satisfaction +25 % par voyageur',2000,{sat:1.25}],['moteur','Motrices puissantes','Vitesse +10 %',3000,{speed:1.1}],['signal','Signalisation moderne','Vitesse +5 %, satisfaction +10 %',3500,{speed:1.05,sat:1.1}]]
};

// ---------- sons ----------
var AC=null,soundOn=true,lastCoin=0;
function unlockAudio(){
  try{if(!AC){var C=window.AudioContext||window.webkitAudioContext;if(C)AC=new C()}if(AC&&AC.state==='suspended')AC.resume()}catch(e){}
}
function tone(f,d,type,v,delay){
  if(!soundOn||!AC)return;
  try{
    var t=AC.currentTime+(delay||0),o=AC.createOscillator(),g=AC.createGain();
    o.type=type||'sine';o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(v||0.06,t+0.01);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+d+0.03);
  }catch(e){}
}
var SFX={
  coin:function(){var n=performance.now();if(n-lastCoin<140)return;lastCoin=n;tone(900+Math.random()*200,0.09,'triangle',0.035);tone(1350,0.12,'sine',0.025,0.05)},
  build:function(){[392,523,659].forEach(function(f,i){tone(f,0.16,'triangle',0.06,i*0.08)})},
  click:function(){tone(660,0.05,'square',0.025)},
  error:function(){tone(180,0.18,'sawtooth',0.05)},
  event:function(){tone(784,0.15,'sine',0.06);tone(988,0.2,'sine',0.06,0.14)},
  mission:function(){[523,659,784,1047].forEach(function(f,i){tone(f,0.18,'triangle',0.07,i*0.09)})},
  honk:function(){tone(420,0.07,'square',0.03);tone(520,0.09,'square',0.03,0.08)},
  win:function(){[523,659,784,1047,1319].forEach(function(f,i){tone(f,0.28,'triangle',0.08,i*0.12)})},
  lose:function(){[392,330,262,196].forEach(function(f,i){tone(f,0.3,'sawtooth',0.05,i*0.16)})}
};

// ---------- canvas & vue ----------
var cv=$('#cv'),ctx=cv.getContext('2d');
var W=1000,H=640,scale=1,ox=0,oy=0,dpr=1,cw=0,ch=0,view={z:1,px:0,py:0};
function fit(){
  var r=cv.parentElement.getBoundingClientRect();
  dpr=window.devicePixelRatio||1;cw=r.width;ch=r.height;
  cv.width=Math.round(cw*dpr);cv.height=Math.round(ch*dpr);cv.style.width=cw+'px';cv.style.height=ch+'px';
  scale=Math.min(cw/W,ch/H);ox=(cw-W*scale)/2;oy=(ch-H*scale)/2;
}
// cadrage automatique : les quartiers remplissent la zone de carte visible (eb = hauteur masquée en bas par la feuille)
function homeView(eb){
  if(!nodes.length||!cw||!ch)return{z:1,px:0,py:0};
  var mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9,i;
  var any=nodes.some(function(q){return q.open!==false});
  for(i=0;i<nodes.length;i++){var n=nodes[i];if(any&&n.open===false)continue;mnx=Math.min(mnx,n.x);mxx=Math.max(mxx,n.x);mny=Math.min(mny,n.y);mxy=Math.max(mxy,n.y)}
  var ml=30,mr=30,mt=ch<450?66:84,mb=(ch<450?34:72)+(eb||0),aw=Math.max(60,cw-ml-mr),ah=Math.max(60,ch-mt-mb);
  var bw=Math.max(mxx-mnx,40)+(any&&nodes.some(function(q){return q.open===false})?70:0),bh=Math.max(mxy-mny,40)+(any&&nodes.some(function(q){return q.open===false})?70:0);
  var z=Math.max(0.8,Math.min(3,Math.min(aw/(bw*scale),ah/(bh*scale))));
  return{z:z,px:ml+aw/2-ox-(mnx+mxx)/2*scale*z,py:mt+ah/2-oy-(mny+mxy)/2*scale*z};
}
// la caméra reste dans l'emprise de la vraie carte : jamais de bord vide à l'écran
function geoZMin(){if(!GEO||!GEOBB||!cw)return 0.8;return Math.max(cw/((GEOBB.x1-GEOBB.x0)*scale),ch/((GEOBB.y1-GEOBB.y0)*scale))*1.001}
function clampView(){
  if(!GEO||!GEOBB||!cw||!ch)return;
  var zm=geoZMin();if(view.z<zm){var cx=cw/2,cy=ch/2,k0=scale*view.z,wx=(cx-ox-view.px)/k0,wy=(cy-oy-view.py)/k0;view.z=zm;view.px=cx-ox-wx*scale*zm;view.py=cy-oy-wy*scale*zm}
  var k=scale*view.z,minPx=cw-ox-GEOBB.x1*k,maxPx=-ox-GEOBB.x0*k,minPy=ch-oy-GEOBB.y1*k,maxPy=-oy-GEOBB.y0*k;
  view.px=Math.max(minPx,Math.min(maxPx,view.px));view.py=Math.max(minPy,Math.min(maxPy,view.py));
}
function resetView(){var v=homeView(0);view.z=v.z;view.px=v.px;view.py=v.py}
function zoomAt(sx,sy,f){
  var nz=Math.max(GEO?Math.max(0.3,geoZMin()):0.8,Math.min(GEO?8:4,view.z*f)),k=scale*view.z,wx=(sx-ox-view.px)/k,wy=(sy-oy-view.py)/k;
  view.z=nz;view.px=sx-ox-wx*scale*nz;view.py=sy-oy-wy*scale*nz;
}

// ---------- ville ----------
var pxKm=60,CITY=null,nodes=[],edges=[],adj=[],water=[],geoParks=[],geoLakes=[],geoRing=[],portrait=false,raw=[];
function dist(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function geoKm(a,b){return Math.hypot(raw[a].x-raw[b].x,raw[a].y-raw[b].y)*111}
function isConnected(){
  var seen={0:1},st=[0],c=1;
  while(st.length){var a=st.pop();for(var k=0;k<edges.length;k++){var e=edges[k];if(e.off)continue;var b=e.a===a?e.b:e.b===a?e.a:-1;if(b>=0&&!seen[b]){seen[b]=1;c++;st.push(b)}}}
  return c===nodes.length;
}
function genCity(c){
  var R=seeded(c.id.length*7919+c.nodes.length*104729);
  nodes=[];edges=[];
  var lat0=0;c.nodes.forEach(function(n){lat0+=n[1]});lat0/=c.nodes.length;
  var kx=Math.cos(lat0*Math.PI/180);
  raw=c.nodes.map(function(n){return{x:n[2]*kx,y:-n[1]}});
  var totalPop=0;
  c.nodes.forEach(function(n,i){
    var t=n[3],pop=n[4]*TYPES[t].pop,blocks=[];totalPop+=pop;
    for(var b=0;b<6;b++)blocks.push({dx:(R()-.5)*50,dy:(R()-.5)*38,w:8+R()*9,h:7+R()*9});
    nodes.push({i:i,x:0,y:0,name:n[0],type:t,rail:t==='off',pop:pop,att:TYPES[t].att*(0.8+R()*0.4),q:[],served:false,acc:0,boost:0,blocks:blocks,rate:0,base:0});
  });
  nodes.forEach(function(n){n.base=CFG.demand*c.dem*n.pop/totalPop;n.rate=n.base});
  var zi={};(c.zones||[]).forEach(function(z,k){z.nodes.forEach(function(nm){zi[nm]=k})});
  nodes.forEach(function(n){n.zone=zi[n.name]>=0?zi[n.name]:0;n.open=true});
  var N=nodes.length,a,b,k;
  function d2(p,q){return (p.x-q.x)*(p.x-q.x)+(p.y-q.y)*(p.y-q.y)}
  for(a=0;a<N;a++)for(b=a+1;b<N;b++){
    var ok=true,ab=d2(raw[a],raw[b]);
    for(k=0;k<N&&ok;k++){if(k===a||k===b)continue;if(d2(raw[k],raw[a])+d2(raw[k],raw[b])<ab*0.98)ok=false}
    if(ok)edges.push({a:a,b:b,off:false,len:Math.sqrt(ab)});
  }
  var ls=edges.map(function(e){return e.len}).sort(function(x,y){return x-y}),med=ls[Math.floor(ls.length/2)];
  edges.slice().sort(function(x,y){return y.len-x.len}).forEach(function(e){if(e.len>2.1*med){e.off=true;if(!isConnected())e.off=false}});
  edges=edges.filter(function(e){return !e.off});
  layout();
}
function layout(){
  portrait=cw<ch;W=portrait?640:1000;H=portrait?1000:640;
  var mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
  raw.forEach(function(p){mnx=Math.min(mnx,p.x);mxx=Math.max(mxx,p.x);mny=Math.min(mny,p.y);mxy=Math.max(mxy,p.y)});
  var pl=70,pr=70,pt=105,pb=60,bw=mxx-mnx||1,bh=mxy-mny||1,s=Math.min((W-pl-pr)/bw,(H-pt-pb)/bh),cx=pl+(W-pl-pr-bw*s)/2,cy=pt+(H-pt-pb-bh*s)/2;
  var latAvg=0;CITY.nodes.forEach(function(n){latAvg+=n[1]});latAvg/=CITY.nodes.length;
  var kx=Math.cos(latAvg*Math.PI/180);
  function proj(lat,lon){return{x:cx+(lon*kx-mnx)*s,y:cy+(-lat-mny)*s}}
  nodes.forEach(function(n,i){n.x=cx+(raw[i].x-mnx)*s;n.y=cy+(raw[i].y-mny)*s});
  water=(CITY.water||[]).map(function(w){return{w:w.w,fill:w.fill,pts:w.pts.map(function(p){return proj(p[0],p[1])})}});
  var pk=s/111;function geoBlob(a){var p=proj(a[1],a[2]);return{name:a[0],x:p.x,y:p.y,r:Math.max(10,a[3]*pk)}}
  geoParks=(CITY.parks||[]).map(geoBlob);geoLakes=(CITY.lakes||[]).map(geoBlob);
  geoRing=(CITY.ring||[]).map(function(q){return proj(q[0],q[1])});
  geoBuild(proj);
  adj=nodes.map(function(){return[]});
  edges.forEach(function(e){var d=dist(nodes[e.a],nodes[e.b]);adj[e.a].push({to:e.b,w:d});adj[e.b].push({to:e.a,w:d})});
  pxKm=s/111;
  fit();
  if(S){S.lines.forEach(buildLegs);S.taxis.forEach(function(t){if(t.pax){S.lost++;S.dayLost++}t.pax=null;t.leg=null;t.state='idle';t.wait=0;t.dwell=0;t.d=0});S.lines.forEach(function(l){l.buses.forEach(function(b){if(b.k>=l.legs.length)b.k=0;b.d=Math.min(b.d,l.legs[b.k].len*0.9)})});planCache={};S.netVer++;buildLanes()}
}
function roadPath(from,to){
  var D=nodes.map(function(){return Infinity}),P=nodes.map(function(){return -1}),done=nodes.map(function(){return false});
  D[from]=0;
  for(var it=0;it<nodes.length;it++){
    var u=-1;for(var k=0;k<nodes.length;k++)if(!done[k]&&(u<0||D[k]<D[u]))u=k;
    if(u<0||D[u]===Infinity)break;done[u]=true;
    adj[u].forEach(function(e){if(D[u]+e.w<D[e.to]){D[e.to]=D[u]+e.w;P[e.to]=u}});
  }
  var out=[],c=to;while(c>=0){out.unshift(c);c=P[c]}
  return out;
}
function makeLeg(a,b,mode){
  var ids=(!mode||MODES[mode].road)?roadPath(a,b):[a,b],pts=ids.map(function(i){return{x:nodes[i].x,y:nodes[i].y}}),cum=[0];
  for(var k=1;k<pts.length;k++)cum.push(cum[k-1]+Math.hypot(pts[k].x-pts[k-1].x,pts[k].y-pts[k-1].y));
  var leg={ids:ids,pts:pts,cum:cum,len:cum[cum.length-1]};
  if(GEO&&mode&&mode!=='metro'){
    var segs=[],any=false;
    for(var j=1;j<ids.length;j++){var gm=routeGeom(ids[j-1],ids[j],mode);if(gm)any=true;else gm=[pts[j-1].x,pts[j-1].y,pts[j].x,pts[j].y];
      var sc=[0];for(var q=2;q<gm.length;q+=2)sc.push(sc[sc.length-1]+Math.hypot(gm[q]-gm[q-2],gm[q+1]-gm[q-1]));segs.push({p:gm,c:sc,l:sc[sc.length-1]})}
    if(any)leg.vis=segs;
  }
  return leg;
}
function sample(leg,t){
  if(leg.pts.length<2)return{x:leg.pts[0].x,y:leg.pts[0].y,seg:0,ang:0};
  var k=1;while(k<leg.cum.length-1&&leg.cum[k]<t)k++;
  var s=Math.max(0,Math.min(1,(t-leg.cum[k-1])/Math.max(1e-6,leg.cum[k]-leg.cum[k-1])));
  var p=leg.pts[k-1],q=leg.pts[k];
  return{x:p.x+(q.x-p.x)*s,y:p.y+(q.y-p.y)*s,seg:k,ang:Math.atan2(q.y-p.y,q.x-p.x)};
}
var edgeLines={};
function buildLanes(){
  edgeLines={};
  if(!S)return;
  S.lines.forEach(function(l){l.legs.forEach(function(g){for(var k=1;k<g.ids.length;k++){var key=Math.min(g.ids[k-1],g.ids[k])+'-'+Math.max(g.ids[k-1],g.ids[k]);(edgeLines[key]=edgeLines[key]||[]);if(edgeLines[key].indexOf(l.id)<0)edgeLines[key].push(l.id)}})});
  Object.keys(edgeLines).forEach(function(k){edgeLines[k].sort()});
}
function lane(a,b,lid){
  var lo=Math.min(a,b),hi=Math.max(a,b),arr=edgeLines[lo+'-'+hi];
  if(!arr||arr.length<2)return{x:0,y:0};
  var off=(arr.indexOf(lid)-(arr.length-1)/2)*7,p=nodes[lo],q=nodes[hi],dx=q.x-p.x,dy=q.y-p.y,len=Math.hypot(dx,dy)||1;
  return{x:-dy/len*off,y:dx/len*off};
}

// ---------- état ----------
var S=null,PROG={unlocked:1,stars:{},best:{},sound:true,seen:false,last:'lille',ach:{},evk:{}};
function blank(){
  return{money:CITY.start,time:CFG.dayLen*0.25,day:1,sat:0.7,served:0,lost:0,lines:[],taxis:[],taxiRev:0,taxiTrips:0,sel:null,build:null,speed:1,over:false,won:false,lineSeq:0,price:1,
    dayRev:0,lastRev:0,lastWage:0,done:{},nextEvent:150,modal:false,ovl:false,mtick:0,dtick:0,
    netVer:1,hist:[],dayPax:0,dayLost:0,dayRevBy:{bus:0,tram:0,metro:0,train:0,taxi:0},evt:null,evts:[],peak:1,noRoute:0,sandbox:false,sbInit:false,zopen:{0:1},cdone:0,cb:{served:0,zero:0,day:1,loss:100},streak:0,zeroN:0,net:{},depots:1,loan:0,ms:{},msGain:0,km:0,cong:{},ctick:0,xfers:0,evn:0};
}
function newGame(){
  nodes.forEach(function(n){n.q=[];n.served=false;n.acc=0;n.boost=0;n.rate=n.base;n.mult=1;n.dc={};n.gen=0});
  var dd=S&&S.daily?S.daily.n:0;
  S=blank();S.sandbox=SB;initX();planCache={};buildLanes();
  if(dd)dailyInit(dailyDef(dd));
  refreshUI();
}
function lineById(id){for(var i=0;i<S.lines.length;i++)if(S.lines[i].id===id)return S.lines[i];return null}
function buildLegs(l){l.legs=[];for(var k=0;k<l.stops.length-1;k++)l.legs.push(makeLeg(l.stops[k],l.stops[k+1],l.mode))}
function netChanged(){
  planCache={};S.netVer++;netVersion++;
  var BON={bus:0,tram:0.45,metro:0.9,train:1.1};
  nodes.forEach(function(n){
    n.served=S.lines.some(function(l){return l.stops.indexOf(n.i)>=0});
    var m={};S.lines.forEach(function(l){if(l.stops.indexOf(n.i)>=0)m[l.mode]=1});
    var b=1;Object.keys(m).forEach(function(k){b+=BON[k]});n.mult=Math.min(3.0,b);
  });
  var lv=netLv('range');
  if(lv)nodes.forEach(function(n){if(!n.served)return;var R=0.8*pxKm*rangeF(),c=0;nodes.forEach(function(q){if(!q.served&&dist(n,q)<=R)c++});n.mult=Math.min(3.0,n.mult*(1+0.05*lv*c))});
  buildLanes();
}
function addVeh(l,type){
  if(!type||!VT[type]||VT[type].mode!==l.mode)type=MODES[l.mode].first;
  var k=Math.floor(Math.random()*l.legs.length);
  l.buses.push({type:type||MODES[l.mode].first,age:0,k:k,dir:Math.random()<.5?1:-1,d:Math.random()*l.legs[k].len*0.8,dwell:0,load:[]});
}
function usedColor(){
  var P=palette();for(var i=0;i<P.length;i++){if(!S.lines.some(function(l){return l.color===P[i]}))return P[i]}
  return P[0];
}
// usure : un véhicule est « usé » après VLIFE jours ; il roule moins vite et coûte des réparations jusqu'à son renouvellement
var VLIFE={mini:14,std:18,elec:28,art:20,tram:30,tramL:32,metro:40,metroA:44,train:40,train2:42};
function worn(b){return (b.age||0)>=VLIFE[b.type]}
function wornN(l){return l.buses.filter(worn).length}
function upkeepOf(l){var u=Math.round(l.stops.length*MODES[l.mode].stop*0.03);l.buses.forEach(function(b){if(worn(b))u+=Math.round(wageOf(b.type)*0.5)});return u}
function upkeepTotal(){return S.lines.reduce(function(a,l){return a+upkeepOf(l)},0)}
function renewCost(l){var c=0;l.buses.forEach(function(b){if(worn(b))c+=Math.round(vcost(b.type)*0.5)});return c}
function renewLine(l){var c=renewCost(l);if(!c||!canPay(c))return false;S.money-=c;l.buses.forEach(function(b){if(worn(b))b.age=0});return true}
function wageOf(type){return Math.round(VT[type].wage*CITY.wage)}
function taxiWage(){return Math.round(TAXI.wage*CITY.wage)}
function sc(){return Math.max(0.8,Math.min(4,Math.sqrt(CITY.goal/30000)))}
function nZones(){return CITY.zones&&CITY.zones.length?CITY.zones.length:1}
function zoneId(k){return CITY.zones&&CITY.zones[k]?CITY.zones[k].id:'z'+(k+1)}
function initX(){
  S.zopen={0:1};S.cdone=0;S.cb={served:0,zero:0,day:1,loss:100};S.streak=0;S.zeroN=0;S.net={};
  S.depots=1;S.loan=0;syncZones();
}
function syncZones(){
  if(S.sandbox)for(var k=0;k<nZones();k++)S.zopen[k]=1;
  nodes.forEach(function(n){n.open=!!S.zopen[n.zone]});
}
function openCount(){if(!S)return 0;var c=0;for(var k=0;k<nZones();k++)if(S.zopen[k]||S.sandbox)c++;return c}
function nodeOpen(i){var n=nodes[i];return !!n&&!!S&&(S.sandbox||!!S.zopen[n.zone])}
function openAll(){for(var k=0;k<nZones();k++)S.zopen[k]=1;S.cdone=Math.max(S.cdone,nZones()-1);syncZones();planCache={};S.netVer++}
// véhicules et modes débloqués par le nombre de zones ouvertes (accepte un mode ou un type de véhicule : 'bus','art','tram','metro','train')
function unlockNeed(m){
  if(m==='bus'||m==='std'||m==='taxi')return 1;
  // modèle avec seuil propre : jamais avant son mode, jamais au-delà du nombre de zones de la ville
  if(VT[m]&&VT[m].unl!==undefined&&VT[m].mode!==m)return Math.max(unlockNeed(VT[m].mode),Math.min(nZones(),VT[m].unl));
  var v=CITY.unl&&CITY.unl[m]!==undefined?CITY.unl[m]:UNL_DEF[m];
  return v===undefined?99:v;
}
function unlocked(m){if(dailyBan(m))return false;return !!S&&unlockNeed(m)<=openCount()}
// défi du jour : modes interdits par le scénario (grève, marathon…)
function dailyBan(m){return !!(S&&S.daily&&S.daily.ban.indexOf(VT[m]&&VT[m].mode!==m?VT[m].mode:m)>=0)}
function modeOk(m){return !!MODES[m]&&unlocked(m)}
function vtOk(t){return !!VT[t]&&modeOk(VT[t].mode)&&unlocked(t)}
function netLv(id){return (S&&S.net&&S.net[id])|0}
function priceF(){return 1-0.08*netLv('fleet')}
function vcost(t){return Math.round(VT[t].cost*priceF())}
function dwellF(l){return 1-0.15*netLv('board')}
function wageF(l){return 1-0.05*netLv('energy')}
function towF(){return netLv('tow')}
function rangeF(){return 1+0.25*netLv('range')}
function depCap(){return S.depots*DEP.cap}
function vehCount(){var n=0;S.lines.forEach(function(l){n+=l.buses.length});return n}
function depFree(k){return !!S.sandbox||vehCount()+(k||1)<=depCap()}
function loanMax(){return Math.max(2000,Math.round(CITY.goal*LOAN.maxF/1000)*1000)}
function debt(){return S.loan||0}
function mf(){return CITY.mrew!==undefined?CITY.mrew:Math.max(0.15,Math.min(1.5,(CITY.goal-CITY.start)/100000))}
function wagesOf(l){var w=0,f=upgFx(l).wage*wageF(l);l.buses.forEach(function(b){w+=wageOf(b.type)});return Math.round(w*f)}
function canPay(c){return !!S&&(S.sandbox||S.money>=c)}
function upgFx(l){
  var fx={wage:1,cap:1,sat:1,speed:1,cong:1},u=l&&l.upg,defs=l&&UPG[l.mode];
  if(!u||!defs)return fx;
  defs.forEach(function(d){if(u[d[0]])for(var k in d[4])fx[k]*=d[4][k]});
  return fx;
}
function capOf(l,b){return Math.max(1,Math.floor(VT[b.type].cap*upgFx(l).cap+1e-9))}
function upgLine(x){return typeof x==='object'&&x?(S&&S.lines.indexOf(x)>=0?x:null):lineById(x)}
function upgradeList(line){
  var l=upgLine(line);if(!l||!UPG[l.mode])return[];
  return UPG[l.mode].map(function(d){return{id:d[0],name:d[1],desc:d[2],cost:Math.round(d[3]*UPG_MULT[l.mode]/50)*50,owned:!!(l.upg&&l.upg[d[0]])}});
}
function buyUpgrade(line,id){
  var l=upgLine(line);if(!l)return false;
  var it=upgradeList(l).filter(function(u){return u.id===id})[0];
  if(!it||it.owned||!canPay(it.cost))return false;
  S.money-=it.cost;l.upg=l.upg||{};l.upg[id]=true;
  if(typeof SFX!=='undefined')SFX.build();
  checkAch();return true;
}
// améliorations de réseau (2 niveaux) : networkList() -> [{id,name,desc,level,max,cost,owned,canBuy}] ; desc/cost = prochain niveau (ou niveau max atteint)
function netCost(r,lv){return Math.round(r[3][lv]*sc()/50)*50}
function networkList(){
  return NETU.map(function(r){
    var lv=netLv(r[0]),m=r[2].length,c=lv<m?netCost(r,lv):0;
    return{id:r[0],name:r[1],desc:r[2][Math.min(lv,m-1)],level:lv,max:m,cost:c,owned:lv>=m,canBuy:lv<m&&canPay(c),descs:r[2].slice()};
  });
}
function buyNetwork(id){
  var r=NETU.filter(function(x){return x[0]===id})[0];if(!r||!S)return false;
  var lv=netLv(id);if(lv>=r[2].length)return false;
  var c=netCost(r,lv);if(!canPay(c))return false;
  S.money-=c;S.net[id]=lv+1;netChanged();
  if(typeof SFX!=='undefined')SFX.build();
  checkAch();return true;
}
// dépôts : 50 véhicules par dépôt
function depCost(){return Math.round(DEP.cost*sc()*(1+DEP.grow*(S.depots-1))/100)*100}
function depBuild(){
  if(S.depots>=DEP.max)return false;
  var c=depCost();if(!canPay(c))return false;
  S.money-=c;S.depots++;checkAch();return true;
}
function depList(){var a=[],u=vehCount();for(var i=0;i<S.depots;i++)a.push({id:i+1,name:_t('Dépôt {n}',{n:i+1}),cap:DEP.cap,used:Math.max(0,Math.min(DEP.cap,u-i*DEP.cap))});return a}
function loanState(){var m=loanMax();return{principal:Math.round(S.loan),debt:Math.round(S.loan),max:m,available:Math.max(0,m-Math.round(S.loan)),rate:LOAN.rate,daily:Math.round(S.loan*(LOAN.rate+LOAN.repay))}}
function loanTake(amount){
  if(S.daily)return false;
  var m=loanMax(),a=amount>0?Math.floor(amount):Math.round(m/4/500)*500,room=m-S.loan;
  a=Math.min(a,Math.floor(room));if(!(a>0))return false;
  S.loan+=a;S.money+=a;return true;
}
function loanRepay(amount){
  if(!(S.loan>0))return false;
  var a=amount>0?Math.min(amount,S.loan):S.loan;a=Math.min(a,Math.max(0,S.money));if(!(a>0))return false;
  S.loan-=a;S.money-=a;if(S.loan<1)S.loan=0;return true;
}
function ticketSet(m){m=+m;if(!isFinite(m))return false;S.price=Math.max(0.5,Math.min(2,Math.round(m*20)/20));return true}
function subsidy(){var l=S.hist[S.hist.length-1];return{pct:subPct(),amount:l?l.sub:0,estimate:Math.round(S.dayRev*subPct())}}

// ---------- contrats municipaux ----------
// Contrat i (0-based) : gratuit, ouvre la zone i+1 et verse une prime. Un seul actif à la fois ; le dernier (« goal ») = objectif de victoire.
// Conditions : [type, cible]. Mesurées depuis l'activation du contrat (voyageurs, jours) ou instantanées (satisfaction, couverture, lignes).
var CT=[
  {t:'Premier réseau',c:[['linelen',3],['pax',150]],rw:1500},
  {t:'Service de qualité',c:[['pax',800],['sat',65]],rw:2500},
  {t:'Gestion saine',c:[['streak',3],['cover',60]],rw:3500},
  {t:'Transport lourd',c:[['rail',1],['lowloss',30]],rw:5000},
  {t:'Réseau d\u2019excellence',c:[['cover',70],['pax',3000],['sat',70]],rw:7500},
  {t:'Métropole connectée',c:[['streak',5],['cover',80],['lowloss',22]],rw:10000}
];
var CT_MAP={1:[],2:[1],3:[0,3],4:[0,1,3],5:[0,1,2,3],6:[0,1,2,3,4],7:[0,1,2,3,4,5],8:[0,1,2,3,4,5,5]};
function kr(){return Math.max(0.6,Math.min(5,CITY.goal/45000))}
function ks(){return Math.max(0.7,Math.min(2,CITY.dem))}
function condTarget(c){return c[0]==='pax'?Math.round(c[1]*ks()/50)*50:c[1]}
function condLabel(c){
  var v=condTarget(c);
  switch(c[0]){
    case 'pax':return _t('Transporter {n} voyageurs',{n:nfmt(v)});
    case 'sat':return _t('Satisfaction ≥ {n} %',{n:v});
    case 'linelen':return _t('Relier {n} quartiers par une même ligne',{n:v});
    case 'streak':return _t('{n} jours consécutifs bénéficiaires',{n:v});
    case 'cover':return _t('{n} % de couverture des zones ouvertes',{n:v});
    case 'rail':return _t('Avoir un tram, un métro ou un train en service');
    case 'lowloss':return _t('Moins de {n} % de voyageurs perdus sur une journée',{n:v});
    case 'money':return _t('Atteindre {m} en caisse',{m:fmt(v)});
    case 'link':return _t('Relier {a} et {b} par une même ligne',{a:c[2],b:c[3]});
  }
  return '';
}
function condValue(c){
  var cb=S.cb||{served:0,zero:0,day:1};
  switch(c[0]){
    case 'pax':return Math.max(0,S.served-cb.served);
    case 'sat':return S.sat*100;
    case 'linelen':return S.lines.reduce(function(m,l){return Math.max(m,l.stops.length)},0);
    case 'streak':return Math.max(0,Math.min(S.streak,S.day-cb.day));
    case 'cover':return coverage().pct;
    case 'rail':return S.lines.filter(function(l){return l.mode!=='bus'}).length;
    case 'lowloss':return cb.loss===undefined?100:cb.loss;
    case 'money':return S.money;
    case 'link':return linkOk(c[2],c[3])?1:0;
  }
  return 0;
}
// contrat propre à la ville : deux lieux emblématiques reliés par une même ligne
function nodeByName(nm){for(var i=0;i<nodes.length;i++)if(nodes[i].name===nm)return i;return -1}
function linkOk(a,b){var i=nodeByName(a),j=nodeByName(b);return i>=0&&j>=0&&S.lines.some(function(l){return l.stops.indexOf(i)>=0&&l.stops.indexOf(j)>=0})}
function cityCt(i){var x=CITY.ct;return x&&x.i===i&&nodeByName(x.a)>=0&&nodeByName(x.b)>=0?x:null}
function linkTargets(){if(!S||S.sandbox)return null;var d=contractDefs()[S.cdone];if(!d)return null;for(var k=0;k<d.c.length;k++)if(d.c[k][0]==='link'&&!condOk(d.c[k]))return[nodeByName(d.c[k][2]),nodeByName(d.c[k][3])];return null}
function condOk(c){var v=condValue(c);return c[0]==='lowloss'?v<=c[1]:v>=c[1]}
function condPct(c){var v=condValue(c);if(c[0]==='lowloss')return v<=c[1]?100:Math.max(0,Math.min(99,Math.floor(100*c[1]/Math.max(1,v))));return Math.max(0,Math.min(100,Math.floor(100*v/Math.max(1e-9,c[1]))))}
// contrat final (toutes les zones ouvertes) : couverture de toute la ville, satisfaction et caisse de fin
var GOAL={cover:60,sat:65};
function goalConds(){return[['cover',GOAL.cover],['sat',GOAL.sat],['money',CITY.goal]]}
function goalOk(){return goalConds().every(condOk)}
function contractDefs(){
  var Z=nZones(),map=CT_MAP[Math.min(8,Z)]||[],out=[],k=kr();
  map.forEach(function(ti,i){
    var d=CT[ti],cc=cityCt(i),cs=d.c.map(function(x){return[x[0],condTarget(x)]});
    if(cc)cs=[['link',1,cc.a,cc.b]].concat(cs.slice(0,2));
    out.push({id:'c'+(i+1),zone:i+1,title:cc?cc.t:d.t,c:cs,rw:Math.round(d.rw*(cc?1.3:1)*k/50)*50});
  });
  out.push({id:'goal',zone:-1,title:_t('Plan de mobilité de {c}',{c:CITY.name}),c:goalConds(),rw:0});
  return out;
}
function contractView(d,state){
  var conds=d.c.map(function(c){return{label:condLabel(c),pct:state==='done'?100:state==='locked'?0:condPct(c),done:state==='done'||(state==='active'&&condOk(c))}});
  var p=conds.length?Math.floor(conds.reduce(function(a,c){return a+c.pct},0)/conds.length):100;
  if(state==='done')p=100;else if(conds.some(function(c){return !c.done})&&p>=100)p=99;
  return{id:d.id,title:d.title,conds:conds,pct:p,reward:d.rw,zone:d.zone>=0?zoneId(d.zone):null,state:state};
}
function contracts(){
  if(!S)return[];
  var defs=contractDefs();
  return defs.map(function(d,i){return contractView(d,i<S.cdone?'done':i===S.cdone?'active':'locked')});
}
function activeContract(){var c=contracts().filter(function(x){return x.state==='active'})[0];return c||null}
function checkContracts(){
  if(!S||S.sandbox||S.over)return;
  var defs=contractDefs(),d=defs[S.cdone];
  if(!d||d.zone<0)return;
  for(var i=0;i<d.c.length;i++)if(!condOk(d.c[i]))return;
  S.money+=d.rw;S.msGain+=d.rw;S.zopen[d.zone]=1;S.cdone++;carXP(XPR.contract);
  S.cb={served:S.served,zero:S.zeroN,day:S.day,loss:100};
  syncZones();planCache={};S.netVer++;
  var z=CITY.zones&&CITY.zones[d.zone];
  SFX.mission();
  if(window.FX_ON!==false&&typeof fxPing==='function'&&z){var f=nodes.filter(function(n){return n.zone===d.zone})[0];if(f)fxPing(f)}
  if(typeof zoneToast==='function')try{zoneToast(zoneId(d.zone))}catch(e){}
  checkAch();
}
function zonesList(){
  var Z=nZones(),defs=contractDefs(),out=[];
  for(var k=0;k<Z;k++){
    var ns=[];nodes.forEach(function(n){if(n.zone===k)ns.push(n.i)});
    var ci=k-1,ct=ci>=0&&defs[ci]?contractView(defs[ci],ci<S.cdone?'done':ci===S.cdone?'active':'locked'):null;
    out.push({id:zoneId(k),name:CITY.zones&&CITY.zones[k]?CITY.zones[k].name:CITY.name,open:!!(S.sandbox||S.zopen[k]),nodes:ns,contract:ct});
  }
  return out;
}
window.TM_X={
  zones:{list:zonesList,openCount:openCount},
  contracts:contracts,
  unlocked:unlocked,
  unlocks:function(){var o={};['art','tram','metro','train'].forEach(function(m){o[m]=unlockNeed(m)});return o},
  depots:{list:depList,build:depBuild,cap:depCap,used:vehCount,cost:depCost},
  loan:{take:loanTake,repay:loanRepay,state:loanState},
  ticket:{get:function(){return S.price},set:ticketSet},
  subsidy:subsidy,
  canBuildLine:lineCheck,errText:function(e){return ERR_TXT[e]||String(e)},nodeOpen:nodeOpen,
  milestones:milestones,coverage:coverage
};
window.TM_UPG={upgradeList:upgradeList,buyUpgrade:buyUpgrade,networkList:networkList,buyNetwork:buyNetwork,capOf:capOf,effects:upgFx};
function addTaxi(){
  var op=nodes.filter(function(q){return nodeOpen(q.i)}),n=(op.length?op[Math.floor(Math.random()*op.length)]:nodes[0]).i;
  S.taxis.push({node:n,state:'idle',wait:0,dwell:0,d:0,leg:null,phase:0,from:0,pax:null,ang:Math.random()*6.28,trips:0,rev:0});
}

// ---------- routage avec correspondances ----------
// planFrom(a) : un seul Dijkstra par origine (états = ligne × quartier), mis en cache jusqu'au prochain netChanged().
// Coût = temps de trajet normalisé (distance/vitesse + temps d'arrêt) + pénalité de correspondance : les liaisons directes sont préférées.
var planCache={},XFER=3.0,DWELL_K=0.8;
function planFrom(a){
  var key='f'+a;if(planCache[key])return planCache[key];
  var N=nodes.length,L=S.lines,nl=L.length,INF=1e9,D=[],P=[],done=[],pos=[],li,s,b;
  for(li=0;li<nl;li++){var ps=[];for(s=0;s<N;s++)ps.push(-1);L[li].stops.forEach(function(nn,ix){ps[nn]=ix});pos.push(ps)}
  for(s=0;s<nl*N;s++){D.push(INF);P.push(-1);done.push(false)}
  for(li=0;li<nl;li++)if(pos[li][a]>=0)D[li*N+a]=0;
  for(;;){
    var u=-1,best=INF;
    for(s=0;s<D.length;s++)if(!done[s]&&D[s]<best){best=D[s];u=s}
    if(u<0)break;done[u]=true;
    var lu=Math.floor(u/N),n=u%N,l=L[lu],p=pos[lu][n],md=MODES[l.mode],sr=md.speed/0.8;
    for(var d=-1;d<=1;d+=2){
      var q=p+d;if(q<0||q>=l.stops.length)continue;
      var v=lu*N+l.stops[q],w=l.legs[Math.min(p,q)].len/sr+md.dwell*DWELL_K*pxKm;
      if(D[u]+w<D[v]){D[v]=D[u]+w;P[v]=u}
    }
    for(var lj=0;lj<nl;lj++)if(lj!==lu&&pos[lj][n]>=0){
      var v2=lj*N+n,w2=XFER*pxKm;if(D[u]+w2<D[v2]){D[v2]=D[u]+w2;P[v2]=u}
    }
  }
  var res=[];res.pool=[];
  for(b=0;b<N;b++){
    res.push(null);if(b===a)continue;
    var bs=-1,bd=INF;
    for(li=0;li<nl;li++){var st=li*N+b;if(D[st]<bd){bd=D[st];bs=st}}
    if(bs<0)continue;
    var states=[],c=bs,g=0;while(c>=0&&g++<5000){states.unshift(c);c=P[c]}
    var segs=[],cur=null;
    states.forEach(function(x){
      var lid=L[Math.floor(x/N)].id,nn=x%N;
      if(!cur)cur={line:lid,from:nn,to:nn};
      else if(cur.line!==lid){segs.push(cur);cur={line:lid,from:nn,to:nn}}
      else cur.to=nn;
    });
    segs.push(cur);
    segs=segs.filter(function(sg){return sg.from!==sg.to});
    if(!segs.length)continue;
    res[b]=segs;res.pool.push(b);
  }
  planCache[key]=res;return res;
}
function plan(a,b){
  if(a===b||!S||!S.lines.length||a<0||b<0||a>=nodes.length||b>=nodes.length)return null;
  return planFrom(a)[b]||null;
}
// un plan est « valide » si toutes ses lignes existent encore et desservent bien les arrêts annoncés
function segsOk(p,node){
  if(!p.segs||p.si>=p.segs.length||p.segs[p.si].from!==node)return false;
  for(var k=p.si;k<p.segs.length;k++){
    var sg=p.segs[k],l=lineById(sg.line);
    if(!l||l.stops.indexOf(sg.from)<0||l.stops.indexOf(sg.to)<0)return false;
  }
  return true;
}
// répare un passager dont le réseau a changé (ligne supprimée…) : re-routage depuis son quartier courant, sinon taxi, sinon perdu.
function fixPax(p,node){
  if(p.ver===S.netVer)return true;
  p.ver=S.netVer;
  if(p.taxi){var s0=plan(node,p.dest);if(s0){p.taxi=false;p.segs=s0;p.si=0}return true}
  if(segsOk(p,node))return true;
  var sg=plan(node,p.dest);
  if(sg){p.segs=sg;p.si=0;return true}
  if(S.taxis.length){p.taxi=true;p.segs=null;p.si=0;return true}
  S.lost++;S.dayLost++;satBad();return false;
}

// ---------- satisfaction ----------
// Moyenne mobile du taux de service : +k·(1−sat) par passager servi, −k·sat par passager perdu (attente trop longue).
// Le tarif pèse sur la joie du passager servi : cher = moins de satisfaction (happy()).
var SATK=0.006;
function happy(){var p=S.price;return Math.max(0.3,Math.min(1.2,1.5-0.6*p))}
function grumble(){return Math.max(0,S.price-1)*0.8}   // mécontentement par passager servi quand le tarif dépasse ×1
function satGood(f){f=f||1;S.sat+=(1-S.sat)*SATK*happy()*f-S.sat*SATK*grumble()*f}
function satBad(){S.sat-=S.sat*SATK}
// rythme de la journée : deux pointes (≈ 7 h et 18 h), moyenne ≈ 1 sur le cycle
function dayPhase(){if(S&&S.daily){var D=S.daily,f=D.ph==='build'?0:Math.min(1,(S.time-D.t0)/DLY.dur);return ((D.h+2*f)/24)%1}return (S.time%CFG.dayLen)/CFG.dayLen}
function peakMult(){
  var ph=dayPhase(),g1=(ph-0.3)/0.07,g2=(ph-0.75)/0.07;
  return 0.685+0.9*(Math.exp(-g1*g1/2)+Math.exp(-g2*g2/2));
}

// ---------- simulation ----------
function segFare(mode,a,b){var m=MODES[mode];return (m.base+geoKm(a,b)*m.km)*S.price}
function taxiFare(a,b){return (TAXI.base+geoKm(a,b)*TAXI.km)*S.price}
function pickDest(i){
  var pool=null,j,tot=0,r,d=-1;
  if(S.lines.length&&Math.random()<0.65)pool=planFrom(i).pool;
  if(pool&&pool.length){
    pool.forEach(function(x){tot+=nodes[x].att*(nodes[x].boost>S.time?2:1)});
    r=Math.random()*tot;
    for(j=0;j<pool.length;j++){r-=nodes[pool[j]].att*(nodes[pool[j]].boost>S.time?2:1);if(r<=0){d=pool[j];break}}
    if(d<0)d=pool[pool.length-1];
  }else{
    for(j=0;j<nodes.length;j++)if(j!==i&&nodeOpen(j))tot+=nodes[j].att*(nodes[j].boost>S.time?2:1);
    r=Math.random()*tot;
    for(j=0;j<nodes.length;j++){if(j===i||!nodeOpen(j))continue;r-=nodes[j].att*(nodes[j].boost>S.time?2:1);if(r<=0){d=j;break}}
    if(d<0){for(j=0;j<nodes.length;j++)if(j!==i&&nodeOpen(j)){d=j;break}}
  }
  return d;
}
function spawn(i,forced){
  var n=nodes[i],d=forced>=0?forced:pickDest(i);if(d<0||d===i)return;
  var segs=plan(i,d);n.gen++;n.dc[d]=(n.dc[d]||0)+1;
  if(!segs){
    if(S.taxis.length&&n.q.length<12){n.q.push({dest:d,origin:i,t:0,taxi:true,segs:null,si:0,ver:S.netVer})}else{S.lost++;S.dayLost++;S.noRoute++}
    return;
  }
  if(n.q.length>=30){S.lost++;S.dayLost++;satBad();return}
  n.q.push({dest:d,origin:i,t:0,segs:segs,si:0,ver:S.netVer});
}
function spawnTaxiOnly(i){
  var n=nodes[i];if(n.q.length>=6)return;
  var d=pickDest(i);if(d<0||d===i)return;
  n.gen++;n.dc[d]=(n.dc[d]||0)+1;
  n.q.push({dest:d,origin:i,t:0,taxi:true,segs:null,si:0,ver:S.netVer});
}
function arrive(b,l){
  var vt=VT[b.type],md=MODES[l.mode],si=b.dir>0?b.k+1:b.k,n=l.stops[si],keep=[],fx=upgFx(l);
  if(n===undefined||!vt){b.k=0;b.dir=1;b.d=0;b.dwell=0;return}
  b.load.forEach(function(p){
    var sg=p.segs&&p.segs[p.si];
    if(!sg){S.lost++;S.dayLost++;return}
    if(sg.to!==n){keep.push(p);return}
    var f=segFare(l.mode,sg.from,sg.to);S.money+=f;S.dayRev+=f;S.dayRevBy[l.mode]+=f;l.rev+=f;l.pax++;l.dayPax=(l.dayPax|0)+1;SFX.coin();
    if(window.FX_ON!==false)fxPop(nodes[n].x,nodes[n].y,f);
    p.si++;
    if(p.si>=p.segs.length){S.served++;S.dayPax++;if(p.ev&&S.daily)S.daily.ok++;if(p.segs.length>1)S.xfers++;satGood(fx.sat)}
    else{p.t=0;var nx=p.segs[p.si]&&p.segs[p.si].line,nl=nx&&nx!==l.id?lineById(nx):null;if(nl){lineInit(l);lineInit(nl);l.xo[nx]=(l.xo[nx]|0)+1;nl.xi[l.id]=(nl.xi[l.id]|0)+1}if(fixPax(p,n))nodes[n].q.push(p)}
  });
  b.load=keep;
  if(b.dir>0){if(b.k+1<l.legs.length)b.k++;else b.dir=-1}else{if(b.k-1>=0)b.k--;else b.dir=1}
  b.d=0;b.dwell=md.dwell*dwellF(l);
  var ahead=b.dir>0?l.stops.slice(si+1):l.stops.slice(0,si),rest=[];
  nodes[n].q.forEach(function(p){
    if(p.taxi||!p.segs){rest.push(p);return}
    var sg=p.segs[p.si];
    if(sg&&sg.line===l.id&&sg.from===n&&ahead.indexOf(sg.to)>=0){if(b.load.length<capOf(l,b)){b.load.push(p);return}if(p.rf!==p.si+1){p.rf=p.si+1;l.dRef=(l.dRef|0)+1}}
    rest.push(p);
  });
  nodes[n].q=rest;
}
// Suppression d'une ligne (à appeler AVANT de la retirer de S.lines, puis netChanged()) : les passagers à bord de ses véhicules sont perdus ;
// ceux qui attendent ou qui avaient la ligne dans leur trajet sont re-routés paresseusement (fixPax) grâce à S.netVer.
function dropLine(id){
  var l=lineById(id);if(!l)return;
  l.buses.forEach(function(b){b.load.forEach(function(){S.lost++;S.dayLost++;satBad()});b.load=[]});
}
// taxis
function dispatchTaxis(){
  S.taxis.forEach(function(tx){
    if(tx.state!=='idle'||tx.wait>0)return;
    if(!nodes[tx.node])tx.node=0;
    var best=null,bc=1e9,bn=-1,bi=-1;
    nodes.forEach(function(n){
      n.q.forEach(function(p,qi){
        if(!(p.taxi||p.t>TAXI.poach)||p.dest===n.i)return;
        var c=dist(nodes[tx.node],n)/pxKm-0.15*p.t;
        if(c<bc&&c<TAXI.radius){bc=c;best=p;bn=n.i;bi=qi}
      });
    });
    if(!best)return;
    nodes[bn].q.splice(bi,1);
    tx.pax=best;tx.state='go';tx.phase=0;tx.from=bn;tx.d=0;tx.dwell=0;tx.leg=makeLeg(tx.node,bn,'bus');
  });
}
function moveTaxi(tx,dt){
  if(tx.state==='idle'){if(tx.wait>0)tx.wait-=dt;return}
  if(!tx.leg||!tx.pax||!nodes[tx.pax.dest]){if(tx.pax){S.lost++;S.dayLost++}tx.pax=null;tx.leg=null;tx.state='idle';tx.wait=0;tx.dwell=0;return}
  if(tx.dwell>0){tx.dwell-=dt;return}
  if(!(tx.d>=0))tx.d=0;
  tx.d+=TAXI.speed*pxKm*dt*taxiSpeedF(tx);
  if(tx.d<tx.leg.len)return;
  if(tx.phase===0){
    tx.phase=1;tx.d=0;tx.dwell=0.8;tx.leg=makeLeg(tx.from,tx.pax.dest,'bus');SFX.honk();
  }else{
    var f=taxiFare(tx.from,tx.pax.dest);S.money+=f;S.dayRev+=f;S.dayRevBy.taxi+=f;S.taxiRev+=f;S.taxiTrips++;S.served++;S.dayPax++;tx.trips++;tx.rev+=f;satGood(1.3);SFX.coin();
    if(window.FX_ON!==false)fxPop(nodes[tx.pax.dest].x,nodes[tx.pax.dest].y,f,1);
    tx.node=tx.pax.dest;tx.pax=null;tx.state='idle';tx.wait=0.6;tx.leg=null;
  }
}
var MISSIONS=[
  {id:'m1',txt:'Ouvrir ta première ligne',rew:500,test:function(){return S.lines.length>=1}},
  {id:'m2',txt:'Desservir 8 quartiers',rew:1000,test:function(){return nodes.filter(function(n){return n.served}).length>=8}},
  {id:'m3',txt:'Transporter 300 passagers',rew:1500,test:function(){return S.served>=300}},
  {id:'m4',txt:'Créer une correspondance entre 2 lignes',rew:1500,test:function(){return nodes.some(function(n){return S.lines.filter(function(l){return l.stops.indexOf(n.i)>=0}).length>=2})}},
  {id:'m9',txt:'Mettre 3 taxis en service',rew:1000,test:function(){return S.taxis.length>=3}},
  {id:'m5',txt:'Satisfaction ≥ 75 % à partir du jour 5',rew:2000,test:function(){return S.day>=5&&S.sat>=0.75}},
  {id:'m10',txt:'Inaugurer une ligne de tram',rew:2500,test:function(){return S.lines.some(function(l){return l.mode==='tram'})}},
  {id:'m6',txt:'Atteindre 20 000 € en caisse',rew:2500,test:function(){return !S.sandbox&&S.money>=(this.goal||20000)}},
  {id:'m11',txt:'Inaugurer une ligne de métro',rew:4000,test:function(){return S.lines.some(function(l){return l.mode==='metro'})}},
  {id:'m7',txt:'Transporter 2 000 passagers',rew:4000,test:function(){return S.served>=2000}},
  {id:'m12',txt:'Relier deux pôles d\u2019affaires par le train',rew:6000,test:function(){return S.lines.some(function(l){return l.mode==='train'})}},
  {id:'m8',txt:'Desservir tous les quartiers',rew:5000,test:function(){return nodes.every(function(n){return n.served})}}
];
// missions : récompenses mises à l'échelle de la ville (scaleMissions, appelée par startCity)
function scaleMissions(){
  var f=CITY.mrew!==undefined?CITY.mrew:Math.max(0.15,Math.min(1.5,(CITY.goal-CITY.start)/100000));
  MISSIONS.forEach(function(m){
    if(m.base===undefined)m.base=m.rew;
    m.rew=Math.round(m.base*f/50)*50;
  });
  var m6=MISSIONS.filter(function(m){return m.id==='m6'})[0];
  if(m6){m6.goal=Math.round(CITY.goal*0.6/1000)*1000;m6.txt=_t('Atteindre {m} en caisse',{m:fmt(m6.goal)})}
}
function checkMissions(){
  MISSIONS.forEach(function(m){
    if(S.done[m.id]||!m.test())return;
    S.done[m.id]=1;S.money+=m.rew;S.msGain+=m.rew;toast('🏆 '+_t('Mission : {t} · +{m}',{t:tr(m.txt),m:fmt(m.rew)}));SFX.mission();
  });
  checkMilestones();checkContracts();checkAch();
}
function subPct(){return Math.max(0,SUB.pct*(1-Math.min(1,Math.max(0,S.money)/CITY.goal)))}
// ---------- jalons ----------
// [id, nom, seuil, valeur(), argent de base]
function evCount(){var n=0;S.lines.forEach(function(l){if(l.upg&&l.upg.elec)n+=l.buses.length});return n}
var MS=[];
(function(){
  function add(grp,vals,nm,val,money,st){vals.forEach(function(t,i){MS.push({id:grp+t,nm:nm,thr:t,val:val,money:money*(i+1),st:st(i)})})}
  add('l',[1,2,3,4,5,6,7,8],function(t){return _t('{n} ligne{n#|s} en service',{n:t})},function(){return S.lines.length},200,function(i){return i%2===1?1:0});
  add('p',[100,500,1000,2500,5000,10000],function(t){return _t('Transporter {n} passagers',{n:nfmt(t)})},function(){return S.served},300,function(i){return 1});
  add('s',[4,8,12,16],function(t){return _t('Desservir {n} quartiers',{n:t})},function(){return nodes.filter(function(n){return n.served}).length},300,function(i){return i>=1?1:0});
  add('e',[1,5,10],function(t){return _t('{n} véhicule{n#|s} électrique{n#|s}',{n:t})},function(){return evCount()},400,function(i){return 1});
  add('t',[1,5,10],function(t){return _t('{n} taxi{n#|s} en service',{n:t})},function(){return S.taxis.length},300,function(i){return i>=1?1:0});
  add('k',[10,50,200,1000],function(t){return _t('Parcourir {n} km',{n:nfmt(t)})},function(){return S.km},250,function(i){return i>=1?1:0});
  add('d',[5,10,20,30],function(t){return _t('Tenir {n} jours',{n:t})},function(){return S.day-1},300,function(i){return 1});
  add('a',[60,75,90],function(t){return _t('Satisfaction {n} %',{n:t})},function(){return S.day>=3?S.sat*100:0},400,function(i){return 1});
  add('m',[2,3,4],function(t){return _t('{n} modes de transport exploités',{n:t})},function(){var o={};S.lines.forEach(function(l){o[l.mode]=1});return Object.keys(o).length},500,function(i){return 1});
})();
function msName(m){return m.nm(m.thr)}
function msReward(m){return Math.max(50,Math.round(m.money*kr()*0.2/50)*50)}
function milestones(){
  return MS.map(function(m){var v=m.val();return{id:m.id,name:msName(m),pct:Math.max(0,Math.min(100,Math.floor(100*v/m.thr))),done:!!S.ms[m.id],reward:msReward(m)}});
}
function checkMilestones(){
  MS.forEach(function(m){
    if(S.ms[m.id]||m.val()<m.thr)return;
    S.ms[m.id]=1;var r=msReward(m);S.money+=r;S.msGain+=r;
    toast('🎯 '+_t('Jalon : {n} · +{m}',{n:msName(m),m:fmt(r)}));SFX.mission();
  });
}
// ---------- couverture ----------
function coverage(){
  var R=0.8*pxKm*rangeF(),tot=0,cov=0,by={};
  nodes.forEach(function(n){
    var c=n.served||nodes.some(function(q){return q.served&&dist(n,q)<=R}),lns=S.lines.filter(function(l){return l.stops.indexOf(n.i)>=0}),
      tr=(lns.length>0?1:0)+(lns.length>=2?1:0)+(lns.some(function(l){return l.mode!=='bus'})?1:0)+(n.gen>=60&&S.sat>=0.6?1:0);
    if(nodeOpen(n.i)){tot+=n.pop;if(c)cov+=n.pop}by[n.i]={covered:c&&nodeOpen(n.i),served:!!n.served,trophies:tr,open:nodeOpen(n.i)};
  });
  return{pct:tot?Math.round(1000*cov/tot)/10:0,byNode:by};
}
// clôture la journée d'une ligne : les montants réellement payés sont figés (un achat le lendemain ne change plus le bilan de la veille)
var LH_MAX=7;
function lineInit(l){if(!Array.isArray(l.lh))l.lh=[];if(!l.xo||typeof l.xo!=='object')l.xo={};if(!l.xi||typeof l.xi!=='object')l.xi={};if(!(l.dRef>=0))l.dRef=0;if(!(l.fS>=0))l.fS=0;if(!(l.fN>=0))l.fN=0;if(l.wPrev===undefined)l.wPrev=null;if(l.mPrev===undefined)l.mPrev=null;return l}
function closeLineDay(l,lw,lm){
  lineInit(l);
  var rv=Math.round(l.rev||0);
  l.lh.push({d:S.day,rev:rv,wage:lw,maint:lm,net:rv-lw-lm,pax:l.dayPax|0,fill:l.fN?Math.round(l.fS/l.fN*1000)/1000:0,ref:l.dRef|0,xo:l.xo,xi:l.xi,veh:l.buses.length});
  if(l.lh.length>LH_MAX)l.lh.splice(0,l.lh.length-LH_MAX);
  l.revPrev=l.rev;l.rev=0;l.paxPrev=l.dayPax|0;l.dayPax=0;l.wPrev=lw;l.mPrev=lm;l.dRef=0;l.xo={};l.xi={};l.fS=0;l.fN=0;
}
// échantillonne le remplissage des véhicules (moyenne de la journée)
function sampleFill(){S.lines.forEach(function(l){var c=0,ld=0;l.buses.forEach(function(b){c+=capOf(l,b);ld+=b.load.length});if(c){l.fS=(l.fS||0)+ld/c;l.fN=(l.fN||0)+1}})}
// voyageurs qui attendent réellement cette ligne (une correspondance n'est comptée que sur la ligne attendue)
function waitAt(l,s){var q=nodes[s].q,c=0;for(var i=0;i<q.length;i++){var p=q[i];if(!p.taxi&&p.segs){var sg=p.segs[p.si];if(sg&&sg.line===l.id&&sg.from===s)c++}}return c}
function lineWait(l){var w=0;l.stops.forEach(function(s){w+=waitAt(l,s)});return w}
function lineCap(l){var c=0;l.buses.forEach(function(b){c+=capOf(l,b)});return c}
function lineEarly(l){return l.wPrev===null||l.wPrev===undefined}
function endDay(){
  var w=0,by={},k,mt=0,newWorn=[];S.lines.forEach(function(l){var lw=wagesOf(l),lm=upkeepOf(l);w+=lw;mt+=lm;closeLineDay(l,lw,lm);var w0=wornN(l);l.buses.forEach(function(b){b.age=(b.age||0)+1});if(wornN(l)>w0)newWorn.push(l)});
  w+=S.taxis.length*taxiWage();
  S.money-=w+mt;S.lastRev=S.dayRev;S.lastWage=w;S.lastMaint=mt;
  var sub=Math.round(S.dayRev*subPct()),intr=0,rep=0;S.money+=sub;
  if(S.loan>0){intr=Math.round(S.loan*LOAN.rate);rep=Math.min(S.loan,Math.max(1,Math.round(S.loan*LOAN.repay)));S.money-=intr+rep;S.loan-=rep;if(S.loan<1)S.loan=0}
  for(k in S.dayRevBy){by[k]=Math.round(S.dayRevBy[k]);S.dayRevBy[k]=0}
  S.hist.push({d:S.day,rev:Math.round(S.dayRev),wage:w,net:Math.round(S.dayRev+sub-w-mt-intr),maint:mt,ticket:Math.round(S.dayRev),sub:sub,ops:w,interest:intr,repaid:rep,debt:Math.round(S.loan),pax:S.dayPax,lost:S.dayLost,sat:+S.sat.toFixed(3),money:Math.round(S.money),by:by,veh:S.lines.reduce(function(a,l){return a+l.buses.length},0),taxis:S.taxis.length});
  if(S.hist.length>200)S.hist.shift();
  if(S.lines.length&&S.dayRev+sub-w-mt-intr>0){S.streak++;if(!S.sandbox)carXP(XPR.day,true)}else S.streak=0;
  if(S.dayLost===0&&S.dayPax>=20){S.zeroN++;unlockAch('zero')}
  if(S.dayPax+S.dayLost>=30){var lr=Math.round(1000*S.dayLost/(S.dayPax+S.dayLost))/10;if(lr<(S.cb.loss===undefined?100:S.cb.loss))S.cb.loss=lr}
  S.dayRev=0;S.dayPax=0;S.dayLost=0;S.day++;
  // la demande des quartiers desservis évolue selon la satisfaction (croissance si > 60 %, érosion si < 40 %)
  nodes.forEach(function(n){
    if(!n.served)return;
    if(S.sat>=0.6&&n.rate<n.base*2.2)n.rate*=1.035;
    else if(S.sat<0.4&&n.rate>n.base*0.7)n.rate*=0.97;
  });
  checkAch();
  if(S.lines.length||S.taxis.length)dayCard(S.day-1,S.lastRev,w+mt);
  if(newWorn.length&&!S.sandbox)toast(_t('{l} : véhicules usés, renouvelle-les dans la fiche de la ligne',{l:lineLabel(newWorn[0])}),'warn');
  save();
}
function sanity(){
  if(!isFinite(S.money))S.money=0;
  if(!isFinite(S.sat))S.sat=0.7;
  if(!(S.price>=0.5))S.price=S.price>2?2:1;else if(S.price>2)S.price=2;
  if(!isFinite(S.time))S.time=(S.day-1)*CFG.dayLen;
}
// step() découpe en pas de 0,05 s au plus : le résultat ne dépend pas du facteur de vitesse ni de la fréquence d'affichage.
function step(dt){
  if(!(dt>0))return;
  if(dt>2)dt=2;
  while(dt>0.05){stepOnce(0.05);dt-=0.05}
  if(dt>1e-9)stepOnce(dt);
}
function stepOnce(dt){
  S.time+=dt;
  if((S.sanT=(S.sanT||0)+dt)>1||!(S.price>=0.5&&S.price<=2)||!isFinite(S.sat)){S.sanT=0;sanity()}
  if(!S.daily)while(S.time>=CFG.dayLen*S.day)endDay();
  if(S.sandbox&&!S.sbInit){S.sbInit=true;S.money=Math.max(S.money,1e9)}
  if(S.sandbox&&!S.zsb){S.zsb=1;openAll()}
  if(S.evt&&S.time>=S.evt.until)S.evt=null;
  if(S.time>=S.nextEvent&&S.day>=3&&!window.__NE){if(S.evt)S.nextEvent=S.evt.until+1;else startEvent()}
  if(S.evt)tickEvent(dt);
  S.peak=S.daily?DLY.peak:peakMult();
  if((S.ctick+=dt)>=TRAF.every){S.ctick=0;updateTraffic();sampleFill()}
  var pf=Math.pow(1/S.price,1.4)*S.peak*(0.8+0.4*S.sat),hasTaxi=S.taxis.length>0;
  nodes.forEach(function(n){
    if(!(n.acc>=0))n.acc=0;
    if(!nodeOpen(n.i)){n.acc=0;if(n.q.length)n.q=[];return}
    if(n.served){
      n.acc+=n.rate*(n.mult||1)*(n.boost>S.time?3:1)*pf*dt;
      for(var g=0;n.acc>=1&&g<20;g++){n.acc-=1;spawn(n.i)}if(n.acc>=1)n.acc=0;
    }else if(hasTaxi){
      n.acc+=n.rate*TAXI.demand*pf*dt*(evtOn('meteo')?1.5:1);
      for(var g2=0;n.acc>=1&&g2<20;g2++){n.acc-=1;spawnTaxiOnly(n.i)}if(n.acc>=1)n.acc=0;
    }else if(n.acc>1)n.acc=0;
    var rest=[];
    n.q.forEach(function(p){
      if(p.ver!==S.netVer&&!fixPax(p,n.i))return;
      p.t+=dt;
      if(p.t>(p.taxi?TAXI.patience:CFG.patience)){S.lost++;S.dayLost++;if(!p.taxi)satBad();if(p.ev&&S.daily)S.daily.miss++}else rest.push(p);
    });
    n.q=rest;
  });
  if(S.daily)dailyTick(dt);
  S.lines.forEach(function(l){
    var fx=upgFx(l),sp=MODES[l.mode].speed*pxKm*fx.speed,road=l.mode==='bus',strike=evtOn('greve')&&S.evt.line===l.id,pan=evtOn('panne')&&S.evt.line===l.id?S.evt.vi:-1;
    l.buses.forEach(function(b,bi){
      if(b.dwell>0){b.dwell-=dt;return}
      if(strike||bi===pan)return;
      if(!l.legs[b.k]){b.k=0;b.d=0;return}
      var adv=sp*dt*(road?busSpeedF(b,fx)*(S.daily?S.daily.slow:1):1);b.d+=adv;S.km+=adv/pxKm;
      if(b.d>=l.legs[b.k].len)arrive(b,l);
    });
  });
  S.dtick+=dt;if(S.dtick>0.4){S.dtick=0;dispatchTaxis()}
  S.taxis.forEach(function(tx){moveTaxi(tx,dt)});
  S.sat=Math.max(0,Math.min(1,S.sat));
  S.mtick+=dt;if(S.mtick>0.5){S.mtick=0;if(S.daily)checkAch();else checkMissions()}
  if(S.daily)return;
  if(!S.sandbox&&!S.over&&S.money-debt()<-2000)lose();
  if(!S.sandbox&&!S.won&&!S.over&&S.cdone>=nZones()-1&&goalOk())win();
}

// ---------- trafic ----------
function edgeKey(a,b){return a<b?a*128+b:b*128+a}
function vehEdge(leg,pos){
  if(!leg||!leg.ids||leg.ids.length<2)return -1;
  var cum=leg.cum,k=1;while(k<cum.length-1&&cum[k]<pos)k++;
  return edgeKey(leg.ids[k-1],leg.ids[k]);
}
// S.cong[clé d'arête] = facteur de vitesse route (0,45–1) ; clé = min*128+max ; absent = fluide
function updateTraffic(){
  var cnt={},cong={},amb=TRAF.amb*S.peak,k;
  S.lines.forEach(function(l){
    if(l.mode!=='bus')return;
    l.buses.forEach(function(b){var g=l.legs[b.k];if(!g){b.ek=-1;return}b.ek=vehEdge(g,b.dir>0?b.d:g.len-b.d);if(b.ek>=0)cnt[b.ek]=(cnt[b.ek]||0)+1});
  });
  S.taxis.forEach(function(tx){tx.ek=tx.state==='go'&&tx.leg?vehEdge(tx.leg,tx.d):-1;if(tx.ek>=0)cnt[tx.ek]=(cnt[tx.ek]||0)+1});
  for(k in cnt){
    var c=cnt[k]+amb-TRAF.free;
    if(c>0&&!window.__NT)cong[k]=Math.max(TRAF.minf,1/(1+TRAF.k*c*(0.5+0.5*S.peak)));
  }
  S.cong=cong;
}
function busSpeedF(b,fx){
  var f=1,c=S.cong[b.ek];
  if(c)f=1-(1-c)*fx.cong;
  if(worn(b))f*=0.88;
  if(S.evt){
    if(S.evt.kind==='meteo')f*=0.85;
    else if(S.evt.kind==='travaux'&&b.ek===S.evt.ek)f*=0.5;
  }
  return f;
}
function taxiSpeedF(tx){
  var f=S.cong[tx.ek]||1;
  if(S.evt&&S.evt.kind==='travaux'&&tx.ek===S.evt.ek)f*=0.5;
  return f;
}

// ---------- événements ----------
function evtOn(k){return !!S.evt&&S.evt.kind===k}
function pickServed(){var pool=nodes.filter(function(n){return n.served&&nodeOpen(n.i)});if(!pool.length)pool=nodes.filter(function(n){return nodeOpen(n.i)});if(!pool.length)pool=nodes;return pool[Math.floor(Math.random()*pool.length)]}
function evtNew(kind,n,extra){
  var e={node:n.i,type:n.type,until:S.time+EVD[kind]*(kind==='panne'?1-0.3*towF():1),kind:kind,label:''};
  for(var k in extra)e[k]=extra[k];return e;
}
function buildEvent(kind){
  var n,e,l,i;
  if(kind==='pic'){
    n=pickServed();n.boost=S.time+EVD.pic;
    e=evtNew('pic',n);return e;
  }
  if(kind==='match'){
    n=pickServed();var others=nodes.filter(function(x){return x.i!==n.i&&x.served&&nodeOpen(x.i)});if(!others.length)others=nodes.filter(function(x){return x.i!==n.i&&nodeOpen(x.i)});if(!others.length)return null;
    var d=others[Math.floor(Math.random()*others.length)];
    n.boost=S.time+35;
    e=evtNew('match',n,{p1:S.time+35,dest:d.i,burst:0,bt:0,ph:0});return e;
  }
  if(kind==='greve'){
    if(!S.lines.length)return null;
    l=S.lines[Math.floor(Math.random()*S.lines.length)];
    e=evtNew('greve',nodes[l.stops[0]],{line:l.id});return e;
  }
  if(kind==='travaux'){
    var keys=Object.keys(edgeLines).filter(function(k){return edgeLines[k].some(function(id){var q=lineById(id);return q&&q.mode==='bus'})});
    var a,b;
    if(keys.length){var kk=keys[Math.floor(Math.random()*keys.length)].split('-');a=+kk[0];b=+kk[1]}
    else if(edges.some(function(x){return nodeOpen(x.a)&&nodeOpen(x.b)})){var oe=edges.filter(function(x){return nodeOpen(x.a)&&nodeOpen(x.b)}),ed=oe[Math.floor(Math.random()*oe.length)];a=ed.a;b=ed.b}
    else return null;
    e=evtNew('travaux',nodes[a],{a:a,b:b,ek:edgeKey(a,b)});return e;
  }
  if(kind==='panne'){
    var cand=S.lines.filter(function(q){return q.buses.length});
    if(!cand.length)return null;
    l=cand[Math.floor(Math.random()*cand.length)];i=Math.floor(Math.random()*l.buses.length);
    var bb=l.buses[i],nd=nodes[l.stops[Math.max(0,Math.min(l.stops.length-1,bb.k))]];
    e=evtNew('panne',nd,{line:l.id,vi:i});return e;
  }
  if(kind==='meteo'){
    var on=nodes.filter(function(x){return nodeOpen(x.i)});n=on[Math.floor(Math.random()*on.length)]||nodes[0];
    e=evtNew('meteo',n);return e;
  }
  return null;
}
function startEvent(kind){
  var e=null;
  if(kind){e=buildEvent(kind)}
  else{
    var tries=0;
    while(!e&&tries++<6){
      var tot=0,k;EVK.forEach(function(x){tot+=EVW[x]*(x==='panne'?1-0.4*towF():1)});
      var r=Math.random()*tot,pick='pic';
      for(var j=0;j<EVK.length;j++){r-=EVW[EVK[j]];if(r<=0){pick=EVK[j];break}}
      if((pick==='greve'||pick==='panne')&&S.day<4)pick='pic';
      e=buildEvent(pick);
    }
    if(!e)e=buildEvent('pic');
  }
  S.nextEvent=S.time+80+Math.random()*60;
  if(!e)return null;
  e.label=evLabel(e);
  S.evt=e;S.evts.push({kind:e.kind,label:e.label,day:S.day,t:Math.round(S.time)});if(S.evts.length>20)S.evts.shift();
  S.evn++;PROG.evk[e.kind]=true;saveProg();
  if(window.FX_ON!==false&&typeof fxPing==='function')fxPing(nodes[e.node]);
  toast((e.kind==='pic'?'🎉 ':e.kind==='match'?'⚽ ':e.kind==='greve'?'✊ ':e.kind==='travaux'?'🚧 ':e.kind==='panne'?'🔧 ':'🌧️ ')+evLabel(e),'evt');SFX.event();
  return e;
}
function tickEvent(dt){
  var e=S.evt;
  if(e.kind==='greve'){S.sat-=S.sat*0.003*dt}
  else if(e.kind==='match'){
    if(!e.ph&&S.time>=e.p1){
      e.ph=1;e.burst=16;e.bt=0;e.label=evLabel(e);
      if(window.FX_ON!==false&&typeof fxPing==='function')fxPing(nodes[e.node]);toast('⚽ '+evLabel(e),'evt');SFX.event();
    }
    if(e.ph&&e.burst>0){
      e.bt+=dt;
      while(e.bt>=0.25&&e.burst>0){e.bt-=0.25;e.burst--;spawn(e.node,e.dest)}
    }
  }
}

// ---------- succès ----------
var ACH=[
  ['ligne1','Première ligne','Ouvre ta première ligne','route',function(){return S.lines.length>=1}],
  ['tram1','Premier tram','Inaugure une ligne de tram','tram',function(){return S.lines.some(function(l){return l.mode==='tram'})}],
  ['metro1','Premier métro','Inaugure une ligne de métro','metro',function(){return S.lines.some(function(l){return l.mode==='metro'})}],
  ['train1','Premier train','Relie deux pôles par le train','train',function(){return S.lines.some(function(l){return l.mode==='train'})}],
  ['pax1000','Mille voyageurs','Transporte 1 000 passagers dans une partie','users',function(){return S.served>=1000}],
  ['pax5000','Grande affluence','Transporte 5 000 passagers dans une partie','users',function(){return S.served>=5000}],
  ['taxis10','Flotte de taxis','Mets 10 taxis en service','taxi',function(){return S.taxis.length>=10}],
  ['zero','Zéro perdu','Termine une journée (≥ 20 voyageurs) sans aucun passager perdu','check',null],
  ['corresp','Roi de la correspondance','Fais voyager 50 passagers avec correspondance','route',function(){return S.xfers>=50}],
  ['reseau8','Réseau complet','Exploite 8 lignes en même temps','route',function(){return S.lines.length>=8}],
  ['tousq','Aucun quartier oublié','Dessers tous les quartiers de la ville','pin',function(){return nodes.every(function(n){return n.served})}],
  ['sat90','Voyageurs ravis','Atteins 90 % de satisfaction (à partir du jour 3)','smile',function(){return S.day>=3&&S.sat>=0.9}],
  ['riche','Caisse pleine','Possède 100 000 € en caisse (hors bac à sable)','euro',function(){return !S.sandbox&&S.money>=100000}],
  ['upg1','Première amélioration','Achète une amélioration de véhicules','gear',function(){return S.lines.some(function(l){return l.upg&&Object.keys(l.upg).length})}],
  ['upgfull','Flotte de rêve','Équipe une ligne de toutes ses améliorations','medal',function(){return S.lines.some(function(l){return UPG[l.mode]&&UPG[l.mode].every(function(d){return l.upg&&l.upg[d[0]]})})}],
  ['evt5','Imperturbable','Traverse 5 événements dans une partie','alert',function(){return S.evn>=5}],
  ['evtall','Tous temps','Vis les 6 types d\u2019événements','sun',function(){return EVK.every(function(k){return PROG.evk[k]})}],
  ['win1','Premier plan de mobilité','Réalise le plan de mobilité d\u2019une ville','trophy',function(){return Object.keys(PROG.stars).some(function(k){return PROG.stars[k]>0})}],
  ['stars3','Mention excellence','Obtiens la mention excellence dans une ville','medal',function(){return Object.keys(PROG.stars).some(function(k){return PROG.stars[k]>=3})}],
  ['villes5','Maître des cinq villes','Gagne les 5 villes','city',function(){return CITIES.every(function(c){return PROG.stars[c.id]>0})}],
  ['zone2','Nouveau quartier','Ouvre une deuxième zone grâce à un contrat municipal','lock',function(){return !S.sandbox&&openCount()>=2}],
  ['zones','Ville ouverte','Ouvre toutes les zones de la ville par contrats','city',function(){return !S.sandbox&&nZones()>1&&openCount()>=nZones()}],
  ['reseau1','Investisseur','Achète une amélioration de réseau','gear',function(){return Object.keys(S.net).some(function(k){return S.net[k]>0})}],
  ['depot2','Nouveau dépôt','Construis un deuxième dépôt','depot',function(){return S.depots>=2}],
  ['jalons10','Collectionneur de jalons','Accomplis 10 jalons dans une partie','target',function(){return Object.keys(S.ms).length>=10}],
  ['bac','Architecte libre','Joue en bac à sable','flask',function(){return !!S.sandbox&&S.day>=2}]
];
var ACH_T={};ACH.forEach(function(a){ACH_T[a[0]]=a[4]});
window.TM_ACH=ACH.map(function(a){return{id:a[0],name:a[1],desc:a[2],icon:a[3]}});
function unlockAch(id){
  if(!ACH_T.hasOwnProperty(id)||PROG.ach[id])return;
  PROG.ach[id]=true;saveProg();
  if(typeof achToast==='function')achToast(id);
}
function checkAch(){
  if(!S||!CITY)return;
  for(var i=0;i<ACH.length;i++){
    var a=ACH[i];if(!a[4]||PROG.ach[a[0]])continue;
    var r=false;try{r=a[4]()}catch(e){}
    if(r)unlockAch(a[0]);
  }
}
function devAll(on){if(on===false){initX();planCache={};S.netVer++;return}openAll();S.depots=DEP.max}
function setSandbox(on){if(!S)return;S.sandbox=!!on;if(on){openAll();S.over=false;if(!S.sbInit){S.sbInit=true;S.money=Math.max(S.money,1e9)}}checkAch()}

// ---------- actions du joueur (API sans DOM : utilisable par l'UI, les bots et les tests) ----------
function lineCost(mode,n){return n*MODES[mode].stop+vcost(MODES[mode].first)}
function newLine(mode,stops,color){
  return{id:++S.lineSeq,mode:mode,color:color||usedColor(),stops:stops.slice(),legs:[],buses:[],rev:0,revPrev:0,pax:0,dayPax:0,paxPrev:0,upg:{},wPrev:null,mPrev:null,lh:[],dRef:0,xo:{},xi:{},fS:0,fN:0};
}
// vérifie sans rien modifier : {ok:true,cost} ou {ok:false,err} (err : mode, locked, stops, zone, rail, max, depot, money)
function lineCheck(mode,stops){
  var i,seen={};
  if(!S||!MODES[mode])return{ok:false,err:'mode'};
  if(dailyBan(mode))return{ok:false,err:'ban'};
  if(!modeOk(mode))return{ok:false,err:'locked'};
  if(!Array.isArray(stops)||stops.length<2)return{ok:false,err:'stops'};
  for(i=0;i<stops.length;i++){
    var s=stops[i];
    if(typeof s!=='number'||s%1!==0||s<0||s>=nodes.length||seen[s])return{ok:false,err:'stops'};
    seen[s]=1;
    if(!nodeOpen(s))return{ok:false,err:'zone'};
    if(MODES[mode].rail&&!nodes[s].rail)return{ok:false,err:'rail'};
  }
  if(S.lines.length>=CFG.maxLines)return{ok:false,err:'max'};
  var cost=lineCost(mode,stops.length);
  if(!depFree(1))return{ok:false,err:'depot'};
  if(!canPay(cost))return{ok:false,err:'money'};
  return{ok:true,cost:cost};
}
var ERR_TXT={ban:'Indisponible pendant ce défi',mode:'Mode inconnu',locked:'Mode pas encore débloqué : ouvre de nouvelles zones',stops:'Arrêts invalides',zone:'Zone fermée : remplis le contrat municipal pour l\u2019ouvrir',rail:'Ce mode ne dessert que les pôles ferroviaires',max:'Nombre maximal de lignes atteint',depot:'Dépôt plein : construis un nouveau dépôt',money:'Fonds insuffisants'};
// vérifie et ouvre une ligne ; renvoie {ok:true,line,cost} ou {ok:false,err}
function buildLine(mode,stops){
  var c=lineCheck(mode,stops);if(!c.ok)return c;
  var l=newLine(mode,stops);
  buildLegs(l);addVeh(l);S.lines.push(l);S.money-=c.cost;netChanged();checkAch();
  return{ok:true,line:l,cost:c.cost};
}
function buyVehicle(l,type){
  type=type||MODES[l.mode].first;
  if(!VT[type]||VT[type].mode!==l.mode||!vtOk(type)||!depFree(1))return false;
  if(!canPay(vcost(type)))return false;
  S.money-=vcost(type);addVeh(l,type);return true;
}
// revend le véhicule le moins chargé (≥ 1 véhicule reste) : remboursement 50 %, passagers à bord perdus
function sellVehicle(l){
  if(l.buses.length<2)return false;
  var bi=0;l.buses.forEach(function(b,i){if(b.load.length<l.buses[bi].load.length)bi=i});
  var b=l.buses.splice(bi,1)[0];
  S.money+=VT[b.type].cost/2;S.lost+=b.load.length;S.dayLost+=b.load.length;
  return true;
}
function removeLine(id){
  var l=lineById(id);if(!l)return false;
  dropLine(id);S.lines=S.lines.filter(function(x){return x!==l});
  if(S.sel===id)S.sel=null;
  netChanged();return true;
}
function buyTaxi(){
  if(S.daily)return false;
  if(S.taxis.length>=TAXI.max||!canPay(TAXI.cost))return false;
  S.money-=TAXI.cost;addTaxi();return true;
}
function sellTaxi(){
  if(!S.taxis.length)return false;
  var tx=S.taxis.pop();if(tx.pax){S.lost++;S.dayLost++}
  S.money+=TAXI.cost/2;return true;
}
// ---------- simulateur d'achat (estimations tirées des vrais calculs du jeu) ----------
function lastLH(l){return l.lh&&l.lh.length?l.lh[l.lh.length-1]:null}
// recette moyenne par voyageur de la ligne (veille, sinon tarif d'un trajet moyen entre deux arrêts voisins)
function avgFare(l){
  var h=lastLH(l);if(h&&h.pax>5)return h.rev/h.pax;
  var t=0;for(var k=0;k<l.stops.length-1;k++)t+=segFare(l.mode,l.stops[k],l.stops[k+1]);return l.stops.length>1?t/(l.stops.length-1)*1.6:MODES[l.mode].base*S.price;
}
// durée d'un aller-retour (s) : longueur réelle des tronçons, vitesse du mode, ralentissements observés, arrêts
function roundTrip(l){
  var fx=upgFx(l),sp=MODES[l.mode].speed*pxKm*fx.speed,len=0,f=1;l.legs.forEach(function(g){len+=g.len});
  if(l.mode==='bus'&&l.buses.length){f=0;l.buses.forEach(function(b){f+=busSpeedF(b,fx)});f/=l.buses.length}
  return 2*len/Math.max(1e-6,sp*f)+2*Math.max(1,l.stops.length-1)*MODES[l.mode].dwell*dwellF(l);
}
// voyageurs transportables par jour et par place (observé : passagers / (remplissage × places) ; sinon d'après la durée d'un aller-retour)
function paxPerSeat(l){
  var h=lastLH(l),cap=lineCap(l);
  if(h&&h.pax>10&&h.fill>0.05&&cap)return h.pax/(h.fill*cap);
  return 2*CFG.dayLen/roundTrip(l)*Math.max(1,(l.stops.length-1)/2);
}
function wagesWith(l,k){var w=0,f=upgFx(l).wage*wageF(l);l.buses.forEach(function(b){w+=wageOf(b.type)});return Math.round((w+wageOf(k))*f)}
// buySim(l,k) : effet estimé de l'achat d'un véhicule de type k sur la ligne l
function buySim(l,k){
  var vt=VT[k],h=lastLH(l),cost=vcost(k),fare=avgFare(l),pps=paxPerSeat(l),cap=Math.max(1,Math.floor(vt.cap*upgFx(l).cap+1e-9));
  var dW=wagesWith(l,k)-wagesOf(l),addPax=Math.round(cap*pps);
  var ref=h?h.ref:0,todayF=Math.max(0.15,dayPhase()),refT=Math.round((l.dRef|0)/todayF),unmet=Math.max(ref,refT,0);
  var fill=h?h.fill:lineFill(l),wait=lineWait(l);
  // une ligne déjà pleine aux heures de pointe gagne aussi des voyageurs aujourd'hui refusés ou découragés
  if(fill>0.8)unmet+=Math.round(wait*0.5);
  var gain=Math.min(addPax,unmet),dRev=Math.round(gain*fare),dNet=dRev-dW;
  var life=VLIFE[k]||20,needW=Math.ceil(dW/Math.max(0.01,fare)),needLife=Math.ceil((dW+cost/life)/Math.max(0.01,fare));
  var cashAfter=S.sandbox?S.money:Math.round(S.money-cost),safety=S.lastWage+(S.lastMaint|0);
  var rec,why;
  if(!S.sandbox&&cashAfter<0){rec='no';why=_t('Trésorerie insuffisante : il manque {m}.',{m:fmt(-cashAfter)})}
  else if(!h&&!l.dRef){rec='wait';why=tr('Pas encore assez de données : attends la fin de la première journée pour juger.')}
  else if(unmet<=0&&fill<0.6){rec='no';why=_t('La ligne a de la place : remplissage moyen {f} %, aucun voyageur refusé.',{f:Math.round(fill*100)})}
  else if(dNet<=0){rec='no';why=_t('Le gain estimé ({r}/jour) ne couvre pas le salaire ({w}/jour).',{r:fmt(dRev),w:fmt(dW)})}
  else if(!S.sandbox&&cashAfter<safety){rec='risk';why=_t('Rentable (+{m}/jour), mais il te resterait moins d’une journée de dépenses ({s}).',{m:fmt(dNet),s:fmt(safety)})}
  else{rec='yes';why=_t('{n} voyageurs refusés ou en attente : environ +{p} voyageurs/jour, amorti en {d} jour{d#|s}.',{n:unmet,p:gain,d:Math.ceil(cost/dNet)})}
  return{type:k,cost:cost,cashAfter:cashAfter,cap:cap,addPax:addPax,dWage:dW,dMaint:0,maintLater:Math.round(wageOf(k)*0.5),life:life,fare:Math.round(fare*100)/100,unmet:unmet,gain:gain,dRev:dRev,dNet:dNet,needPax:needW,needLife:needLife,payback:dNet>0?Math.ceil(cost/dNet):null,rec:rec,why:why};
}
// état actuel de la flotte de la ligne (référence du comparatif)
function fleetNow(l){var h=lastLH(l);return{veh:l.buses.length,cap:lineCap(l),capDay:Math.round(lineCap(l)*paxPerSeat(l)),fill:h?h.fill:lineFill(l),ref:h?h.ref:0,net:lineEarly(l)?null:lineProfit(l),wage:wagesOf(l),pax:h?h.pax:l.paxPrev|0}}
// ---------- assistant d'exploitation ----------
// rôle d'une ligne dans le réseau : voyageurs échangés hier avec chaque autre ligne et recettes qu'ils ont apportées à ces lignes
function linePartners(l,all){
  var H=all?(l.lh||[]):(lastLH(l)?[lastLH(l)]:[]),P={};if(!H.length)return[];
  H.forEach(function(h){[['xo',h.xo],['xi',h.xi]].forEach(function(a){var m=a[1]||{};Object.keys(m).forEach(function(id){var o=lineById(+id);if(!o)return;var e=P[id]||(P[id]={l:o,out:0,inn:0});if(a[0]==='xo')e.out+=m[id];else e.inn+=m[id]})})});
  return Object.keys(P).map(function(k){var e=P[k];e.n=e.out+e.inn;e.value=Math.round(e.n*avgFare(e.l));return e}).sort(function(a,b){return b.n-a.n});
}
// valeur apportée au reste du réseau (recettes des autres lignes générées par les correspondances)
function feederValue(l){return linePartners(l).reduce(function(a,e){return a+e.value},0)}
// salaire économisé en retirant le véhicule le moins chargé (celui que sellVehicle retire)
function sellGain(l){
  if(l.buses.length<2)return null;var bi=0;l.buses.forEach(function(b,i){if(b.load.length<l.buses[bi].load.length)bi=i});
  var f=upgFx(l).wage*wageF(l),w=0;l.buses.forEach(function(b,i){if(i!==bi)w+=wageOf(b.type)});
  return{type:l.buses[bi].type,wage:wagesOf(l)-Math.round(w*f),refund:VT[l.buses[bi].type].cost/2};
}
var ADV_CAT={deficit:'Ligne déficitaire',useful:'Déficitaire mais utile',over:'Ligne surchargée',big:'Véhicules surdimensionnés',xfer:'Correspondance manquante',stop:'Arrêt mal desservi',idle:'Véhicule inutile',improve:'Amélioration possible'};
// advisor() : liste des constats {k,sev(0..3),cat,l,node,t,why,fix,act}
function advisor(){
  var A=[];if(!S||!S.lines.length)return A;
  var go=function(l){return{lab:'Ouvrir la ligne',fn:function(){S.sel=l.id;UI.sheet='lines';refreshUI()}}};
  S.lines.forEach(function(l){
    var h=lastLH(l),early=lineEarly(l),p=lineProfit(l),fill=h?h.fill:lineFill(l),ref=h?h.ref:0,nm=lineLabel(l),sg=sellGain(l);
    // 1. déficit (en tenant compte du rôle de rabattement)
    if(!early&&p<0){
      var fv=feederValue(l),pt=linePartners(l);
      if(fv>=-p&&pt.length)A.push({k:'u'+l.id,sev:0,cat:'useful',l:l,t:_t('{l} perd {m}/jour mais alimente le réseau',{l:nm,m:fmt(-p)}),
        why:_t('{n} voyageurs en correspondance hier ont rapporté environ {v} aux autres lignes (surtout {p}). Sans elle, ces recettes disparaîtraient.',{n:pt.reduce(function(a,e){return a+e.n},0),v:fmt(fv),p:lineLabel(pt[0].l)}),
        fix:tr('À garder. Pour réduire la perte, retire un véhicule seulement si elle reste peu remplie.'),act:go(l)});
      else A.push({k:'d'+l.id,sev:fill<0.4?3:2,cat:'deficit',l:l,t:_t('{l} perd {m} par jour',{l:nm,m:fmt(-p)}),
        why:_t('Hier : recettes {r}, salaires {w}, entretien {e}. Remplissage moyen {f} %.',{r:fmt(h?h.rev:0),w:fmt(l.wPrev),e:fmt(l.mPrev),f:Math.round(fill*100)}),
        fix:sg&&fill<0.6?_t('Retirer un véhicule économise {w}/jour et rapporte {r} : la perte passerait à environ {n}/jour.',{w:fmt(sg.wage),r:fmt(sg.refund),n:sgn(p+sg.wage)}):tr('Relie-la à une ligne plus fréquentée ou à un quartier commercial pour attirer des voyageurs.'),
        act:sg&&fill<0.6?{lab:_t('Retirer un véhicule · +{m}',{m:fmt(sg.refund)}),fn:function(){if(sellVehicle(l)){SFX.click();toast(tr('Véhicule retiré'),'good');save()}refreshUI()}}:go(l)});
    }
    // 2. surcharge
    var wq=lineWait(l),cap=lineCap(l);
    if(ref>=10||fill>0.85||wq>Math.max(30,cap*1.3)){
      var best=null;MODES[l.mode].veh.filter(vtOk).forEach(function(k){var x=buySim(l,k);if(!best||x.dNet>best.dNet)best=x});
      A.push({k:'o'+l.id,sev:ref>=30||wq>cap*1.3?3:2,cat:'over',l:l,t:_t('{l} est surchargée',{l:nm}),
        why:_t('{r} voyageur{r#|s} refusé{r#|s} faute de place hier, {w} en attente maintenant, remplissage moyen {f} %.',{r:ref,w:wq,f:Math.round(fill*100)}),
        fix:best&&best.dNet>0?_t('Ajoute un {v} ({c}) : environ +{p} voyageurs et {n}/jour, amorti en {d} jours.',{v:lcm(tr(VT[best.type].lab)),c:fmt(best.cost),p:best.gain,n:sgn(best.dNet),d:best.payback}):tr('Ajoute un véhicule : consulte le comparatif dans la fiche de la ligne.'),act:go(l)});
    }
    var worst=-1,wv=0;l.stops.forEach(function(s2){var w=waitAt(l,s2);if(w>wv){wv=w;worst=s2}});
    // 3. véhicules surdimensionnés (articulés peu remplis)
    var nArt=l.buses.filter(function(b){return b.type==='art'}).length;
    if(!early&&nArt&&fill<0.4&&ref===0&&wv<=10){var d=Math.round((wageOf('art')-wageOf('std'))*upgFx(l).wage*wageF(l));
      A.push({k:'b'+l.id,sev:1,cat:'big',l:l,t:_t('{l} : {n} bus articulé{n#|s} trop grand{n#|s}',{l:nm,n:nArt}),
        why:_t('Remplissage moyen {f} % et aucun voyageur refusé : des bus standards suffiraient.',{f:Math.round(fill*100)}),
        fix:_t('Remplacer un articulé par un bus standard économise {w}/jour de salaire (achat {c}, revente de l’articulé {r}).',{w:fmt(d),c:fmt(vcost('std')),r:fmt(VT.art.cost/2)}),act:go(l)})}
    // 6. véhicule inutile
    else if(!early&&sg&&fill<0.3&&ref===0&&p>=0&&wv<=10)A.push({k:'i'+l.id,sev:1,cat:'idle',l:l,t:_t('{l} : un véhicule de trop',{l:nm}),
      why:_t('Remplissage moyen {f} %, aucun voyageur refusé hier avec {n} véhicules.',{f:Math.round(fill*100),n:l.buses.length}),
      fix:_t('Le retirer économise {w}/jour et rapporte {r}.',{w:fmt(sg.wage),r:fmt(sg.refund)}),
      act:{lab:_t('Retirer un véhicule · +{m}',{m:fmt(sg.refund)}),fn:function(){if(sellVehicle(l)){SFX.click();toast(tr('Véhicule retiré'),'good');save()}refreshUI()}}});
    // 5. arrêt mal desservi : longue file pour cette ligne
    if(wv>18&&!(ref>=10||fill>0.85))A.push({k:'s'+l.id+'_'+worst,sev:2,cat:'stop',l:l,node:worst,t:_t('{q} : {n} voyageurs attendent {l}',{q:nodes[worst].name,n:wv,l:nm}),
      why:_t('Les voyageurs partent au bout de {s} s d’attente : chacun perdu fait baisser la satisfaction.',{s:CFG.patience}),
      fix:_t('Un véhicule de plus sur {l} réduit l’attente à cet arrêt (environ {m}/jour de salaire).',{l:nm,m:fmt(wagesWith(l,MODES[l.mode].first)-wagesOf(l))}),act:go(l)});
    // 7. amélioration : véhicules usés
    var wn=wornN(l);if(wn)A.push({k:'w'+l.id,sev:2,cat:'improve',l:l,t:_t('{l} : {n} véhicule{n#|s} usé{n#|s}',{l:nm,n:wn}),
      why:_t('Un véhicule usé roule 12 % moins vite et coûte {m}/jour de réparations.',{m:fmt(Math.round(wageOf(l.buses[0].type)*0.5))}),
      fix:_t('Renouveler coûte {c} et supprime {m}/jour d’entretien.',{c:fmt(renewCost(l)),m:fmt(upkeepOf(l)-Math.round(l.stops.length*MODES[l.mode].stop*0.03))}),
      act:{lab:_t('Renouveler · {m}',{m:fmt(renewCost(l))}),fn:function(){if(renewLine(l)){SFX.build();toast(tr('Véhicules renouvelés'),'good');save()}else err(_t('Il manque {m}',{m:fmt(Math.max(0,renewCost(l)-S.money))}));refreshUI()}}});
  });
  // 4. correspondances manquantes : deux lignes qui passent tout près sans arrêt commun
  var R0=0.7*pxKm,done={};
  for(var a=0;a<S.lines.length;a++)for(var b=a+1;b<S.lines.length;b++){
    var la=S.lines[a],lb=S.lines[b];if(la.stops.some(function(x){return lb.stops.indexOf(x)>=0}))continue;
    var bd=1e9,pa=-1,pb=-1;la.stops.forEach(function(x){lb.stops.forEach(function(y){var d=dist(nodes[x],nodes[y]);if(d<bd){bd=d;pa=x;pb=y}})});
    if(bd<R0&&!done[pa+'_'+pb]){done[pa+'_'+pb]=1;var m=geoKm(pa,pb)*1000;
      A.push({k:'x'+la.id+'_'+lb.id,sev:1,cat:'xfer',l:la,t:_t('{a} et {b} ne se croisent pas',{a:lineLabel(la),b:lineLabel(lb)}),
        why:_t('{p} ({a}) et {q} ({b}) sont à {m} m : les voyageurs ne peuvent pas passer d’une ligne à l’autre.',{p:nodes[pa].name,a:lineLabel(la),q:nodes[pb].name,b:lineLabel(lb),m:Math.round(m/10)*10}),
        fix:_t('Une ligne de bus courte {p} ⇄ {q} coûte {c} et ouvre tous les trajets entre les deux lignes (chaque arrêt desservi multiplie aussi la demande).',{p:nodes[pa].name,q:nodes[pb].name,c:fmt(lineCost('bus',2))}),act:null})}
  }
  // 5 bis. quartier ouvert non desservi à forte demande
  var un=null;nodes.forEach(function(n,i){if(!n.served&&nodeOpen(i)&&(!un||n.rate>un.rate))un=n});
  if(un&&S.day>=2){var ui=un.i,near=-1,nd=1e9;nodes.forEach(function(n,i){if(n.served){var d=dist(n,un);if(d<nd){nd=d;near=i}}});
    var pot=Math.round(un.rate*CFG.dayLen);
    A.push({k:'n'+ui,sev:1,cat:'stop',node:ui,t:_t('{q} n’est pas desservi',{q:un.name}),
      why:_t('Environ {n} voyageurs par jour pourraient partir de {q} (plus encore avec une correspondance).',{n:pot,q:un.name}),
      fix:near>=0?_t('Une ligne de bus {q} ⇄ {p} coûte {c}, soit environ {r}/jour de recettes potentielles.',{q:un.name,p:nodes[near].name,c:fmt(lineCost('bus',2)),r:fmt(pot*segFare('bus',ui,near))}):tr('Crée une ligne qui le dessert.'),
      act:{lab:'Voir le quartier',fn:function(){UI.q=ui;UI.sheet='quartier';S.sel=null;centerOn(ui);refreshUI()}}});
  }
  return A.sort(function(x,y){return y.sev-x.sev});
}
// lineAnalysis(l) : synthèse des 7 derniers jours (historique figé) et place de la ligne dans le réseau
function lineAnalysis(l){
  var H=(l.lh||[]).slice(-LH_MAX),t={rev:0,wage:0,maint:0,net:0,pax:0,ref:0,xin:0,xout:0,fill:0};
  H.forEach(function(h){t.rev+=h.rev;t.wage+=h.wage;t.maint+=h.maint;t.net+=h.net;t.pax+=h.pax;t.ref+=h.ref;t.fill+=h.fill;
    Object.keys(h.xi||{}).forEach(function(k){t.xin+=h.xi[k]});Object.keys(h.xo||{}).forEach(function(k){t.xout+=h.xo[k]})});
  if(H.length)t.fill/=H.length;
  // part des voyageurs du réseau sur la même période (jours communs)
  var days={};H.forEach(function(h){days[h.d]=1});var tot=0;
  S.lines.forEach(function(o){(o.lh||[]).forEach(function(h){if(days[h.d])tot+=h.pax})});
  var share=tot?t.pax/tot:0,P=linePartners(l,true),feed=P.reduce(function(a,e){return a+e.value},0),xr=t.pax?(t.xin+t.xout)/t.pax:0;
  var role=!H.length?'':share>=0.3?'main':xr>=0.25?'feeder':share>=0.12?'second':'local';
  return{days:H,tot:t,share:share,partners:P.slice(0,3),feed:feed,xr:xr,role:role,contrib:t.net+feed};
}
// ---------- données pour l'interface ----------
// lineStats(l) : rentabilité de la veille (recettes, salaires, bénéfice, passagers, remplissage moyen)
function lineStats(l){
  var cap=0,ld=0,e=lineEarly(l),w=e?0:l.wPrev,m=e?0:l.mPrev,r=Math.round(l.revPrev||0);
  l.buses.forEach(function(b){cap+=capOf(l,b);ld+=b.load.length});
  return{rev:r,wage:w,maint:m,net:e?0:r-w-m,early:e,wageNow:wagesOf(l),maintNow:upkeepOf(l),pax:l.paxPrev|0,veh:l.buses.length,fill:cap?ld/cap:0,today:Math.round(l.rev||0),wait:lineWait(l)};
}
// topDest(i,k) : les k destinations les plus demandées au départ du quartier i [{node,name,n}]
function topDest(i,k){
  var n=nodes[i],out=[];if(!n)return out;
  Object.keys(n.dc).forEach(function(j){out.push({node:+j,name:nodes[+j].name,n:n.dc[j]})});
  out.sort(function(a,b){return b.n-a.n});return out.slice(0,k||3);
}
// cityStats() : agrégats de la partie (historique journalier S.hist inclus)
function cityStats(){
  var last=S.hist[S.hist.length-1]||null;
  return{day:S.day,peak:S.peak,phase:dayPhase(),hist:S.hist,last:last,waiting:nodes.reduce(function(a,n){return a+n.q.length},0),noRoute:S.noRoute,evt:S.evt};
}

function lose(){
  S.over=true;S.loseCount=(S.loseCount|0)+1;clearSave();SFX.lose();
  showLose();
}
function win(){
  S.won=true;S.winCount=(S.winCount|0)+1;
  var stars=S.day<=CITY.par?3:S.day<=Math.round(CITY.par*1.5)?2:1,idx=CITIES.indexOf(CITY),next=CITIES[idx+1];
  PROG.stars[CITY.id]=Math.max(PROG.stars[CITY.id]||0,stars);
  PROG.best[CITY.id]=Math.min(PROG.best[CITY.id]||999,S.day);
  carXP(XPR.win,true);saveProg();checkAch();save();SFX.win();
  showWin(stars,next);
}

// ---------- défi du jour (« La ligne du jour ») ----------
// Un défi par jour, identique pour tous : numéro = jours écoulés depuis le lancement (date locale), scénario tiré d'une permutation fixe.
// Préparation (simulation à l'arrêt) puis heure de pointe accélérée de DLY.dur secondes ; le flux du scénario (voyageurs marqués p.ev) fait le score.
var DAILY=window.TM_DAILY||[];
var DLY={epoch:Date.UTC(2026,11,1),dur:100,gen:0.85,peak:1.35,speed:2,depots:3,flow:2.4};
function dayKey(d){d=d||new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function dailyNo(d,raw){d=d||new Date();var n=Math.floor((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-DLY.epoch)/864e5)+1;return raw?n:Math.max(1,n)}
function dailyDate(n){var e=new Date(DLY.epoch+(n-1)*864e5);return new Date(e.getUTCFullYear(),e.getUTCMonth(),e.getUTCDate())}
// défis ordinaires (hors événement) : leur ordre ne dépend pas des défis d'événement ajoutés à la fin de la liste
var DBASE=[],DXMAS=[];DAILY.forEach(function(s,i){(s.x?DXMAS:DBASE).push(i)});
function dailyOrder(cyc){
  var L=DBASE.length,a=DBASE.slice(),R=seeded(7919+cyc*104729),i,j,t;
  for(i=L-1;i>0;i--){j=Math.floor(R()*(i+1));t=a[i];a[i]=a[j];a[j]=t}
  // jamais deux fois la même ville deux jours de suite
  for(i=1;i<L;i++)if(DAILY[a[i]].c===DAILY[a[i-1]].c){for(j=i+1;j<L;j++)if(DAILY[a[j]].c!==DAILY[a[i-1]].c){t=a[i];a[i]=a[j];a[j]=t;break}}
  return a;
}
var DORD={};
function dailyDef(n){
  var L=DBASE.length;if(!L)return null;n=Math.max(1,Math.floor(+n)||1);
  var x=xmasDef(n);if(x)return x;
  var cyc=Math.floor((n-1)/L),o=DORD[cyc]||(DORD[cyc]=dailyOrder(cyc)),i=o[(n-1)%L];
  return{n:n,i:i,s:DAILY[i]};
}
// ---------- événement de Noël : du 18 décembre au 6 janvier (à partir du défi n°25, les défis déjà joués ne changent pas) ----------
var XMAS={from:[11,18],to:[0,6],first:25};
function xmasOn(d){d=d||new Date();var m=d.getMonth(),j=d.getDate();return (m===XMAS.from[0]&&j>=XMAS.from[1])||(m===XMAS.to[0]&&j<=XMAS.to[1])}
function xmasDef(n){
  if(n<XMAS.first||!DXMAS.length)return null;var d=dailyDate(n);if(!xmasOn(d))return null;
  var md=('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2),i,rot=[];
  for(i=0;i<DXMAS.length;i++){var s=DAILY[DXMAS[i]];if(s.on===md)return{n:n,i:DXMAS[i],s:s,x:1};if(!s.on)rot.push(DXMAS[i])}
  if(!rot.length)return null;var k=rot[n%rot.length];return{n:n,i:k,s:DAILY[k],x:1};
}
// fin de l'événement en cours (pour l'affichage) : 6 janvier
function xmasEnd(d){d=d||new Date();var y=d.getFullYear()+(d.getMonth()===11?1:0);return new Date(y,XMAS.to[0],XMAS.to[1])}
function dailyCity(s){return CITIES.filter(function(c){return c.id===s.c})[0]||null}
function dailyInit(df){
  if(!df)return;var s=df.s;
  var D={n:df.n,i:df.i,ph:'build',h:s.h|0,t0:0,ok:0,gen:0,miss:0,acc:0,rr:0,budget:s.b,from:[],to:[],ban:(s.ban||[]).slice(),slow:s.slow||1};
  s.f.forEach(function(nm){var i=nodeByName(nm);if(i>=0)D.from.push(i)});
  s.to.forEach(function(nm){var i=nodeByName(nm);if(i>=0&&D.from.indexOf(i)<0)D.to.push(i)});
  S.daily=D;S.sandbox=false;openAll();S.money=s.b;S.depots=DLY.depots;S.speed=DLY.speed;S.time=CFG.dayLen*0.25;
}
function dailyGo(){var D=S&&S.daily;if(!D||D.ph!=='build')return false;D.ph='run';D.t0=S.time;if(!(S.speed>0))S.speed=DLY.speed;return true}
// vague de pointe : monte, culmine au milieu puis retombe (moyenne 1)
function dailyWave(x){return (0.6+0.8*Math.sin(Math.PI*Math.max(0,Math.min(1,x))))/1.1093}
function dailyTick(dt){
  var D=S.daily;if(!D||D.ph!=='run')return;
  var e=S.time-D.t0,G=DLY.dur*DLY.gen,s=DAILY[D.i];
  if(e<G&&D.from.length&&D.to.length){D.acc+=s.n*DLY.flow/G*dt*dailyWave(e/G);for(var g=0;D.acc>=1&&g<20;g++){D.acc-=1;dailySpawn()}}
  if(e>=DLY.dur)dailyEnd();
}
function dailySpawn(){
  var D=S.daily,i=D.from[D.rr++%D.from.length],d=D.to[Math.floor(Math.random()*D.to.length)];
  if(i===d||i===undefined||d===undefined)return;
  var n=nodes[i],segs=plan(i,d);D.gen++;n.gen++;n.dc[d]=(n.dc[d]||0)+1;
  if(!segs||n.q.length>=60){D.miss++;S.lost++;S.dayLost++;if(segs)satBad();return}
  n.q.push({dest:d,origin:i,t:0,segs:segs,si:0,ver:S.netVer,ev:1});
}
function dailyWaiting(){var D=S.daily,w=0;if(!D)return 0;nodes.forEach(function(n){n.q.forEach(function(p){if(p.ev)w++})});S.lines.forEach(function(l){l.buses.forEach(function(b){b.load.forEach(function(p){if(p.ev)w++})})});return w}
// score sur 100 : le flux servi compte d'abord, la satisfaction et l'argent restant départagent
function dailyScore(){
  var D=S.daily,fl=D.gen?D.ok/D.gen:0,m=Math.max(0,Math.min(1,S.money/D.budget)),sat=Math.max(0,Math.min(1,S.sat));
  var sc=Math.round(100*fl*(0.6+0.15*sat+0.25*m));
  return{score:Math.max(0,Math.min(100,sc)),flow:fl,ok:D.ok,gen:D.gen,money:Math.round(S.money),sat:sat,lines:S.lines.length,veh:vehCount()};
}
var DRATE=[[85,'Exploitation exemplaire'],[70,'Très bon service'],[50,'Service correct'],[30,'Service perturbé'],[0,'Réseau débordé']];
function dailyRate(sc){for(var i=0;i<DRATE.length;i++)if(sc>=DRATE[i][0])return DRATE[i][1];return DRATE[DRATE.length-1][1]}
function dailySquares(sc){var f=Math.max(0,Math.min(5,Math.round(sc/20))),t='';for(var i=0;i<5;i++)t+=i<f?'\u25A0':'\u25A1';return t}
function dailyEnd(){
  var D=S.daily;if(!D||D.ph==='done')return;
  D.ph='done';S.over=true;
  var r=dailyScore();D.res=r;D.rec=dailyRecord(D.n,DAILY[D.i].c,r.score);
  try{SFX.win()}catch(e){}
  if(typeof showDailyResult==='function')showDailyResult();
}
// ---------- carrière ----------
var XPR={day:5,contract:60,win:200,daily:50,streak:10};
var LVXP=[0,100,250,450,700,1000,1400,1900,2500,3200];
var LVN=['Stagiaire','Agent de ligne','Conducteur confirmé','Régulateur','Chef de dépôt','Responsable d\u2019exploitation','Chef de réseau','Directeur adjoint','Directeur de réseau','Directeur général'];
// livrées : palettes de couleurs des nouvelles lignes, débloquées par niveau
var LIV=[
  {id:'base',lv:1,nm:'Urbanis',c:COLORS},
  {id:'azur',lv:2,nm:'Azur',c:['#1f6fb2','#17a3b8','#3f8fd6','#0f8a7e','#5a6fd6','#2bb0a0','#2e5fa0','#40a8d8']},
  {id:'foret',lv:3,nm:'Forêt',c:['#2f8f4e','#7a9a2e','#1e7f6a','#a07a2a','#4f7f3a','#3aa070','#8a6a3a','#5fa040']},
  {id:'soleil',lv:5,nm:'Soleil',c:['#e0662a','#e09f1f','#d64a4a','#c9a227','#e07a50','#d6537a','#c76a1f','#e0b030']},
  {id:'nuit',lv:7,nm:'Nuit',c:['#6a5acd','#3f6fd1','#8e5ea2','#2e86ab','#b04a8a','#5a7ad6','#7a4ab0','#4a90c0']},
  {id:'or',lv:9,nm:'Prestige',c:['#c9a227','#8e2c48','#1f5f8b','#2f6f4e','#b0703a','#5a3a8a','#a03a3a','#3a7a8a']},
  // livrée d'événement : gagnée en terminant un défi de Noël (badge « noel »), quel que soit le niveau
  {id:'noel',lv:1,ev:'noel',nm:'Noël',c:['#c0392b','#1e7d46','#d4a017','#9b2335','#2e8b57','#b8860b','#7a1f2b','#3d8f5f']}
];
var BADGES=[
  ['d1','Premier défi','Termine ton premier défi du jour','check'],
  ['st3','Habitué','Joue 3 défis d\u2019affilée','bolt'],
  ['st7','Fidèle au poste','Joue 7 défis d\u2019affilée','medal'],
  ['st30','Pilier du réseau','Joue 30 défis d\u2019affilée','trophy'],
  ['s90','Exploitation exemplaire','Obtiens 85 % ou plus à un défi','target'],
  ['all5','Tour de France','Joue un défi dans chacune des 5 villes','city'],
  ['n10','Dix défis','Termine 10 défis du jour','checklist'],
  ['lv5','Chef de dépôt','Atteins le niveau 5','depot'],
  ['noel','Esprit de Noël','Termine un défi de l\u2019événement de Noël','gift']
];
function carInit(){
  var c=PROG.car;if(!c||typeof c!=='object')c=PROG.car={};
  c.xp=Math.max(0,Math.floor(+c.xp||0));if(typeof c.liv!=='string')c.liv='base';if(typeof c.co!=='string')c.co='';c.co=cleanName(c.co);
  if(!c.bd||typeof c.bd!=='object')c.bd={};var bd={};BADGES.forEach(function(b){if(c.bd[b[0]]===true)bd[b[0]]=true});c.bd=bd;
  var d=PROG.dly;if(!d||typeof d!=='object')d=PROG.dly={};
  var res={};if(d.res&&typeof d.res==='object')Object.keys(d.res).slice(-400).forEach(function(k){var n=Math.floor(+k),o=d.res[k];if(n>0&&o&&typeof o==='object'&&typeof o.c==='string')res[n]={s:Math.max(0,Math.min(100,Math.round(+o.s||0))),c:o.c.slice(0,20)}});d.res=res;
  d.last=Math.max(0,Math.floor(+d.last||0));d.st=Math.max(0,Math.floor(+d.st||0));d.bs=Math.max(d.st,Math.floor(+d.bs||0));
  return c;
}
function cleanName(t){return String(t||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').replace(/^\s+/,'').slice(0,24)}
function carLevel(xp){if(xp===undefined)xp=carInit().xp;var l=1;for(var i=0;i<LVXP.length;i++)if(xp>=LVXP[i])l=i+1;return l}
function carInfo(){var c=carInit(),l=carLevel(c.xp),a=LVXP[l-1],b=LVXP[l]!==undefined?LVXP[l]:null;return{xp:c.xp,lv:l,title:LVN[l-1],from:a,to:b,pct:b===null?1:(c.xp-a)/(b-a),max:b===null}}
function carXP(n,quiet){
  n=Math.max(0,Math.floor(+n||0));if(!n)return{xp:0,up:false};
  var c=carInit(),l0=carLevel(c.xp);c.xp+=n;var l1=carLevel(c.xp);
  if(l1>=5)c.bd.lv5=true;
  saveProg();
  if(l1>l0){var nl=LIV.filter(function(v){return v.lv>l0&&v.lv<=l1})[0];
    try{toast('\u{1F389} '+_t('Niveau {n} : {t}',{n:l1,t:tr(LVN[l1-1])})+(nl?' · '+_t('livrée « {l} » débloquée',{l:tr(nl.nm)}):''),'good');SFX.mission()}catch(e){}}
  return{xp:n,up:l1>l0,lv:l1};
}
function livOk(v){return v.lv<=carLevel()&&(!v.ev||!!(PROG.car&&PROG.car.bd&&PROG.car.bd[v.ev]))}
function palette(){var c=PROG.car,v=LIV.filter(function(x){return c&&x.id===c.liv&&livOk(x)})[0];return (v||LIV[0]).c}
function setLivery(id){var v=LIV.filter(function(x){return x.id===id})[0];if(!v||!livOk(v))return false;carInit().liv=id;saveProg();return true}
function streakNow(){var d=PROG.dly;if(!d)return 0;return d.last>=dailyNo()-1?d.st|0:0}
// enregistre un défi terminé ; renvoie {xp, first, best, prev, streak, up, badges:[nouveaux]}
function dailyRecord(n,city,score){
  var c=carInit(),d=PROG.dly,R=d.res,prev=R[n]?R[n].s:-1,first=prev<0,before={};
  for(var k in c.bd)before[k]=1;
  R[n]={s:Math.max(prev,score),c:city};
  if(first){if(d.last===n-1)d.st=(d.st|0)+1;else if(d.last!==n)d.st=1;d.last=Math.max(d.last,n);d.bs=Math.max(d.bs|0,d.st)}
  var xp=first?XPR.daily+score+XPR.streak*Math.min(7,Math.max(0,d.st-1)):Math.max(0,Math.round((score-prev)/2));
  var keys=Object.keys(R),cities={};keys.forEach(function(k){cities[R[k].c]=1});
  c.bd.d1=true;if(d.st>=3)c.bd.st3=true;if(d.st>=7)c.bd.st7=true;if(d.st>=30)c.bd.st30=true;if(score>=85)c.bd.s90=true;
  if(DAILY[dailyDef(n).i].x)c.bd.noel=true;
  if(CITIES.every(function(x){return cities[x.id]}))c.bd.all5=true;if(keys.length>=10)c.bd.n10=true;
  var g=carXP(xp,true),nb=[];BADGES.forEach(function(b){if(c.bd[b[0]]&&!before[b[0]])nb.push(b[0])});
  saveProg();
  return{xp:g.xp,first:first,best:R[n].s,prev:prev,streak:d.st,up:g.up,lv:g.lv,badges:nb};
}
var SHARE_URL='https://contactalexjuanofficiel-eng.github.io/urbanis/';
function dailyShareText(n){
  var df=dailyDef(n),r=PROG.dly&&PROG.dly.res[n];if(!df||!r)return '';var c=dailyCity(df.s),st=PROG.dly.last===n?PROG.dly.st:0;
  return _t('Urbanis · Défi n°{n} · {c}',{n:n,c:c?c.name:df.s.c})+'\n'+dailySquares(r.s)+' '+r.s+' %\n'+tr(df.s.t)+(st>1?' · '+_t('série de {d} jours',{d:st}):'')+'\n'+SHARE_URL;
}

// ---------- rendu ----------
// Réglages publics (modifiables depuis la console / un futur menu) : window.GFX
//   night : cycle jour/nuit · fx : popups/pulsations/animations · traffic : voitures décoratives · labels : noms de quartiers
//   guard : garde-fou perf (désactive les effets si draw() > ~14 ms en moyenne) · level : 2 complet, 1 réduit, 0 minimal (lecture seule)
var GFX=window.GFX={night:true,fx:true,traffic:true,labels:true,guard:true,level:2};
var FONT='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
var netVersion=0,rmotion=false;
try{rmotion=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}
var WATER_NAMES={lille:['La Deûle'],bordeaux:['La Garonne'],lyon:['Le Rhône','La Saône'],marseille:['Mer Méditerranée'],paris:['La Seine']};
function rrc(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function rr(x,y,w,h,r){rrc(ctx,x,y,w,h,r)}
function seg2(a,b){ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
function hexRGB(h){return[parseInt(h.substr(1,2),16),parseInt(h.substr(3,2),16),parseInt(h.substr(5,2),16)]}
function shade(h,f){var c=hexRGB(h);return 'rgb('+Math.round(c[0]*f)+','+Math.round(c[1]*f)+','+Math.round(c[2]*f)+')'}
function vehScale(){return Math.max(1,0.9/(scale*view.z))}
function railLine(l,a,b){
  var o=lane(a.id,b.id,l.id);seg2({x:a.x+o.x,y:a.y+o.y},{x:b.x+o.x,y:b.y+o.y});
}

// --- qualité / garde-fou perf ---
var PR=null,prT=0;function pf(n){if(!PR)return;var t=performance.now();PR[n]=(PR[n]||0)+t-prT;prT=t}
var gfxLevel=2,drawAvg=4,frameN=0,lvlStamp=0,fxLast=0,fxDt=0.016;
function perfTick(ms,counted){
  if(!counted)return;
  drawAvg+= (ms-drawAvg)*0.06;frameN++;
  if(!GFX.guard)return;
  if(drawAvg>14&&gfxLevel>0&&frameN-lvlStamp>40){gfxLevel--;lvlStamp=frameN;drawAvg=9}
  else if(drawAvg<6&&gfxLevel<2&&frameN-lvlStamp>500){gfxLevel++;lvlStamp=frameN}
  GFX.level=gfxLevel;
}
function fxOn(){return GFX.fx&&window.FX_ON!==false&&!rmotion&&gfxLevel>=1}

// --- popups « +€ » et pings d'événement (appelés depuis la simulation) ---
var pops=[],pings=[];
function fxPop(x,y,amt,kind){
  if(!GFX.fx||window.FX_ON===false||rmotion||gfxLevel<1)return;
  var i,p;
  for(i=0;i<pops.length;i++){p=pops[i];if(p.t<0.55&&Math.abs(p.x-x)<14&&Math.abs(p.y-y)<14){p.v+=amt;return}}
  if(pops.length>=(gfxLevel>1?10:4))return;
  pops.push({x:x,y:y,v:amt,t:0,kind:kind||0});
}
function fxPing(n){
  if(!GFX.fx||window.FX_ON===false||rmotion||gfxLevel<1)return;
  if(pings.length<6)pings.push({x:n.x,y:n.y,t:0});
}

// --- accès rapides sans allocation (voies partagées, échantillonnage) ---
var laneC={},laneVer=-1,laneH=0,curHash=0,lx=0,ly=0,sx_=0,sy_=0,sseg=0,sang=0;
function laneRefresh(){
  laneC={};laneVer=netVersion;laneH=curHash;
  for(var key in edgeLines){
    var p=key.split('-'),lo=+p[0],hi=+p[1],a=nodes[lo],b=nodes[hi];if(!a||!b)continue;
    var dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
    laneC[lo*128+hi]={arr:edgeLines[key],nx:-dy/len,ny:dx/len};
  }
}
function laneF(a,b,lid){
  if(laneVer!==netVersion||laneH!==curHash)laneRefresh();
  var e=laneC[(a<b?a*128+b:b*128+a)];
  if(!e||e.arr.length<2){lx=0;ly=0;return}
  var off=(e.arr.indexOf(lid)-(e.arr.length-1)/2)*7;lx=e.nx*off;ly=e.ny*off;
}
function sampleF(leg,t){
  var pts=leg.pts,cum=leg.cum;
  if(pts.length<2){sx_=pts[0].x;sy_=pts[0].y;sseg=0;sang=0;return}
  var k=1;while(k<cum.length-1&&cum[k]<t)k++;
  var s=Math.max(0,Math.min(1,(t-cum[k-1])/Math.max(1e-6,cum[k]-cum[k-1]))),p=pts[k-1],q=pts[k];
  if(leg.vis){var sg=leg.vis[k-1],P=sg.p,C=sg.c,d=s*sg.l,m=1;while(m<C.length-1&&C[m]<d)m++;var f=Math.max(0,Math.min(1,(d-C[m-1])/Math.max(1e-6,C[m]-C[m-1])));
    var ax=P[2*m-2],ay=P[2*m-1],bx=P[2*m],by=P[2*m+1];sx_=ax+(bx-ax)*f;sy_=ay+(by-ay)*f;sseg=k;sang=Math.atan2(by-ay,bx-ax);return}
  sx_=p.x+(q.x-p.x)*s;sy_=p.y+(q.y-p.y)*s;sseg=k;sang=Math.atan2(q.y-p.y,q.x-p.x);
}
function angLerp(a,t,f){var d=t-a;d-=Math.floor((d+Math.PI)/6.283185307)*6.283185307;return a+d*f}

// --- bâtiments, parcs, eau : peinture de la couche statique ---
var BTYPE={};(function(){for(var t in TYPES){BTYPE[t]={col:TYPES[t].col,side:shade(TYPES[t].col,0.78),dark:shade(TYPES[t].col,0.66),light:shade(TYPES[t].col,1.06)}}})();
function paintPark(c,x,y,r,R){
  var n=7,pts=[],i;
  for(i=0;i<n;i++){var a=i/n*6.2832,rad=r*(0.7+R()*0.45);pts.push([x+Math.cos(a)*rad*1.25,y+Math.sin(a)*rad])}
  c.beginPath();
  for(i=0;i<n;i++){var p=pts[i],q=pts[(i+1)%n],mx=(p[0]+q[0])/2,my=(p[1]+q[1])/2;if(i===0)c.moveTo(mx,my);var p2=pts[(i+1)%n],q2=pts[(i+2)%n];c.quadraticCurveTo(p2[0],p2[1],(p2[0]+q2[0])/2,(p2[1]+q2[1])/2)}
  c.closePath();c.fillStyle='#d3e2b9';c.fill();c.lineWidth=1.2;c.strokeStyle='#c0d6a3';c.stroke();
  for(i=0;i<9;i++){
    var tx=x+(R()-.5)*r*2.1,ty=y+(R()-.5)*r*1.5,tr=1.8+R()*2;
    c.fillStyle='rgba(80,110,60,.14)';c.beginPath();c.arc(tx+1,ty+1.2,tr,0,6.2832);c.fill();
    c.fillStyle=R()<.5?'#b3cf91':'#a5c382';c.beginPath();c.arc(tx,ty,tr,0,6.2832);c.fill();
  }
}
function minDistNode(x,y){var m=1e9;for(var i=0;i<nodes.length;i++){var d=Math.hypot(nodes[i].x-x,nodes[i].y-y);if(d<m)m=d}return m}
function paintBlock(c,n,b,bi,detail){
  var R=seeded(n.i*977+bi*31+13),T=BTYPE[n.type],x=n.x+b.dx-b.w/2,y=n.y+b.dy-b.h/2,w=b.w,h=b.h,hh,i;
  hh=n.type==='off'?3+R()*3:n.type==='com'?1.6+R()*1.6:n.type==='ind'?1.4+R()*1.4:1.1+R()*1.3;
  c.fillStyle='rgba(72,60,40,.17)';rrc(c,x+hh*0.8,y+hh*1.1,w,h,2);c.fill();
  c.fillStyle=T.side;rrc(c,x,y,w,h,2);c.fill();
  var rx=x-hh*0.35,ry=y-hh*0.5;
  c.fillStyle=T.col;rrc(c,rx,ry,w,h,2);c.fill();
  c.lineWidth=0.7;c.strokeStyle=T.light;c.stroke();
  if(!detail)return;
  if(n.type==='res'){c.strokeStyle=T.dark;c.lineWidth=0.7;c.beginPath();if(w>h){c.moveTo(rx+2,ry+h/2);c.lineTo(rx+w-2,ry+h/2)}else{c.moveTo(rx+w/2,ry+2);c.lineTo(rx+w/2,ry+h-2)}c.stroke()}
  else if(n.type==='com'){c.fillStyle='rgba(255,255,255,.35)';c.fillRect(rx+1.5,ry+1.5,w-3,2);c.fillStyle='rgba(200,70,50,.55)';c.fillRect(rx+1.5,ry+3.5,w-3,1)}
  else if(n.type==='off'){c.fillStyle=T.dark;rrc(c,rx+w*0.28,ry+h*0.28,w*0.44,h*0.44,1);c.fill();c.fillStyle='rgba(255,255,255,.4)';for(i=0;i<3;i++)c.fillRect(rx+1.5+i*(w-3)/3,ry+1.2,(w-3)/3-0.8,1)}
  else{c.strokeStyle=T.dark;c.lineWidth=0.8;c.beginPath();for(i=1;i<4;i++){c.moveTo(rx+w*i/4,ry+1);c.lineTo(rx+w*i/4,ry+h-1)}c.stroke();if(R()<0.4){c.fillStyle=T.dark;c.beginPath();c.arc(rx+w-2.5,ry+2.5,1.6,0,6.2832);c.fill()}}
}
function polyPath(c,pts){c.beginPath();pts.forEach(function(p,i){i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y)})}
// fond de carte réel (src/geo.js, généré par tools/geo_build.py) : couches décodées une fois par mise en page en Path2D
var GEO=null,GEOA=null,GEOB=[],GEOBB=null,GEOL={},RGRAPH={},RCACHE={};
var ROUTE_KEYS=['r0','r1','r2','r3','rl'];
// ---- tracés réalistes : les bus et trams suivent les vraies rues, les trains les vraies voies ; le métro reste souterrain (ligne directe).
// Seul le dessin et la position affichée changent : la simulation garde ses distances (équilibrage inchangé).
function routeGraph(kind){
  if(RGRAPH[kind])return RGRAPH[kind];
  var keys=kind==='rail'?[['rl',1]]:[['r1',0.8],['r2',0.88],['r3',1],['r0',1.7]],idx={},X=[],Y=[],A=[],CELL=24,grid={};
  function v(x,y){var k=x.toFixed(2)+','+y.toFixed(2),i=idx[k];if(i===undefined){i=idx[k]=X.length;X.push(x);Y.push(y);A.push([]);var gk=Math.floor(x/CELL)+':'+Math.floor(y/CELL);(grid[gk]=grid[gk]||[]).push(i)}return i}
  keys.forEach(function(kw){(GEOL[kw[0]]||[]).forEach(function(pl){var prev=v(pl[0],pl[1]);for(var q=2;q<pl.length;q+=2){var cur=v(pl[q],pl[q+1]);if(cur!==prev){var d=Math.hypot(X[cur]-X[prev],Y[cur]-Y[prev])*kw[1];A[prev].push(cur,d);A[cur].push(prev,d)}prev=cur}})});
  var G={X:X,Y:Y,A:A,grid:grid,CELL:CELL};
  // recoud les bouts de rue qui ne se touchent pas exactement (simplification, classes de routes différentes)
  var ends=[];for(var e=0;e<X.length;e++)if(A[e].length===2)ends.push(e);
  ends.forEach(function(e){var o=A[e][0],b=nearV(G,X[e],Y[e],5,function(w){return w!==e&&w!==o});if(b>=0){var d=Math.hypot(X[b]-X[e],Y[b]-Y[e])+0.01;A[e].push(b,d);A[b].push(e,d)}});
  // composante principale : on ne s'accroche qu'au grand réseau connecté
  var comp=new Int32Array(X.length).fill(-1),nc=0,best=0,bs=0;
  for(var r=0;r<X.length;r++){if(comp[r]>=0||!A[r].length)continue;var st=[r],sz=0;comp[r]=nc;while(st.length){var u=st.pop();sz++;var a=A[u];for(var q=0;q<a.length;q+=2)if(comp[a[q]]<0){comp[a[q]]=nc;st.push(a[q])}}if(sz>bs){bs=sz;best=nc}nc++}
  G.comp=comp;G.main=best;
  return RGRAPH[kind]=G;
}
function nearV(G,x,y,maxD,ok){
  var cx=Math.floor(x/G.CELL),cy=Math.floor(y/G.CELL),best=-1,bd=maxD*maxD,r=Math.ceil(maxD/G.CELL);
  if(!ok&&G.comp)ok=function(v){return G.comp[v]===G.main};
  for(var i=-r;i<=r;i++)for(var j=-r;j<=r;j++){var c=G.grid[(cx+i)+':'+(cy+j)];if(!c)continue;for(var q=0;q<c.length;q++){var v=c[q],d=(G.X[v]-x)*(G.X[v]-x)+(G.Y[v]-y)*(G.Y[v]-y);if(d<bd&&G.A[v].length&&(!ok||ok(v))){bd=d;best=v}}}
  return best;
}
function dijkstra(G,s,t,limit){
  var dist={},prev={},h=[[0,s]];dist[s]=0;
  function push(e){h.push(e);var i=h.length-1;while(i>0){var p=(i-1)>>1;if(h[p][0]<=h[i][0])break;var tmp=h[p];h[p]=h[i];h[i]=tmp;i=p}}
  function pop(){var top=h[0],last=h.pop();if(h.length){h[0]=last;var i=0;for(;;){var l=2*i+1,r=l+1,m=i;if(l<h.length&&h[l][0]<h[m][0])m=l;if(r<h.length&&h[r][0]<h[m][0])m=r;if(m===i)break;var tmp=h[m];h[m]=h[i];h[i]=tmp;i=m}}return top}
  var n=0;
  while(h.length){var e=pop(),u=e[1];if(e[0]>dist[u])continue;if(u===t)break;if(e[0]>limit||++n>60000)return null;
    var a=G.A[u];for(var q=0;q<a.length;q+=2){var w=a[q],nd=e[0]+a[q+1];if(dist[w]===undefined||nd<dist[w]){dist[w]=nd;prev[w]=u;push([nd,w])}}}
  if(dist[t]===undefined)return null;var path=[t];while(path[0]!==s)path.unshift(prev[path[0]]);return path;
}
function routeGeom(a,b,mode){
  if(!GEO||!mode||mode==='metro')return null;
  var key=mode+':'+a+':'+b;if(key in RCACHE)return RCACHE[key];
  var rk=mode+':'+b+':'+a;if(rk in RCACHE){var r0=RCACHE[rk];if(!r0)return RCACHE[key]=null;var rv=[];for(var q=r0.length-2;q>=0;q-=2)rv.push(r0[q],r0[q+1]);return RCACHE[key]=rv}
  var G=routeGraph(mode==='train'?'rail':'road'),A=nodes[a],B=nodes[b],st=Math.hypot(B.x-A.x,B.y-A.y),rail=mode==='train',snap=rail?Math.max(30,0.8*pxKm):Math.max(14,0.35*pxKm),res=null;
  var s=nearV(G,A.x,A.y,snap),t=nearV(G,B.x,B.y,snap);
  if(s>=0&&t>=0&&s!==t){var p=dijkstra(G,s,t,st*2.6);
    if(p){var pts=[A.x,A.y],len=0,px=A.x,py=A.y;p.forEach(function(v){pts.push(G.X[v],G.Y[v])});pts.push(B.x,B.y);
      for(var q=2;q<pts.length;q+=2)len+=Math.hypot(pts[q]-pts[q-2],pts[q+1]-pts[q-1]);
      if(len<=st*(rail?2.4:2.1))res=pts}}
  return RCACHE[key]=res;
}
function geoBuild(proj){
  GEO=null;GEOBB=null;var g=window.TM_GEO&&window.TM_GEO[CITY.id];if(!g||typeof Path2D==='undefined')return;
  if(!GEOA){GEOA={};var al='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';for(var a=0;a<64;a++)GEOA[al.charCodeAt(a)]=a}
  var P={},c0=proj(g.bb[3],g.bb[0]),c1=proj(g.bb[1],g.bb[2]);GEOBB={x0:Math.min(c0.x,c1.x),y0:Math.min(c0.y,c1.y),x1:Math.max(c0.x,c1.x),y1:Math.max(c0.y,c1.y)};
  try{
    GEOB=[];
    if(g.L.b){var cur=null;geoEach(g,'b',function(la,lo,j){var p=proj(la,lo);if(!j){cur={p:[],h:10};GEOB.push(cur)}cur.p.push(p.x,p.y)},null,function(v){if(cur)cur.h=v});
      var mpm=pxKm/1000;GEOB.forEach(function(b,bi){var sx=0,sy=0,n=b.p.length/2;for(var q=0;q<n;q++){sx+=b.p[2*q];sy+=b.p[2*q+1]}b.cx=sx/n;b.cy=sy/n;
        var bd=1e9,bt='res',bz=-1;nodes.forEach(function(nd){var d=(nd.x-b.cx)*(nd.x-b.cx)+(nd.y-b.cy)*(nd.y-b.cy);if(d<bd){bd=d;bt=nd.type;bz=nd.i}});b.t=bt;b.n=bz;
        b.v=((bi*2654435761)>>>0)%1000/1000;b.e=Math.min(9,b.h*mpm*2.2)});
      GEOB.sort(function(a,b){return a.cy-b.cy});}
    GEOL={};RGRAPH={};RCACHE={};
    for(var key in g.L){if(key==='b')continue;var path=new Path2D(),keep=ROUTE_KEYS.indexOf(key)>=0,arr=keep?(GEOL[key]=[]):null,cl=null;
      geoEach(g,key,function(la,lo,j){var p=proj(la,lo);if(j)path.lineTo(p.x,p.y);else path.moveTo(p.x,p.y);if(keep){if(!j){cl=[];arr.push(cl)}cl.push(p.x,p.y)}},function(){path.closePath()});P[key]=path}
    GEO=P;
  }catch(e){GEO=null}
}
var GEO_POLY={w:1,g:1,c:1,i:1,b:1};
// parcourt une couche encodée : pt(lat,lon,index dans l'anneau) puis close() à la fin de chaque anneau de polygone ; extra(v) reçoit les valeurs propres à chaque objet (ex. hauteur des bâtiments)
function geoEach(g,key,pt,close,extra){
  if(!GEOA){GEOA={};var al='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';for(var a=0;a<64;a++)GEOA[al.charCodeAt(a)]=a}
  var str=g.L[key]||'',i=0,px=0,py=0,bb=g.bb,Q=(g.qk&&g.qk[key])||g.q,sx=(bb[2]-bb[0])/Q,sy=(bb[3]-bb[1])/Q,poly=GEO_POLY[key],ex=g.ex&&g.ex[key]|0;
  function u(){var v=0,m=1,c;do{c=GEOA[str.charCodeAt(i++)];v+=(c&31)*m;m*=32}while(c&32);return v}
  function zz(v){return v%2?-(v+1)/2:v/2}
  function ring(){var n=u();for(var j=0;j<n;j++){px+=zz(u());py+=zz(u());pt(bb[3]-py*sy,bb[0]+px*sx,j)}if(poly&&close)close()}
  while(i<str.length){if(poly){var nr=u();for(var r=0;r<nr;r++)ring();for(var e=0;e<ex;e++){var v=u();if(extra)extra(v,e)}}else ring()}
}
// vignette de la ville dessinée depuis la vraie carte (mise en cache)
var THUMB={};
function cityThumb(c,w,h){
  var key=c.id+w+'x'+h;if(THUMB[key])return THUMB[key];
  var g=window.TM_GEO&&window.TM_GEO[c.id];if(!g)return null;
  var cv2=document.createElement('canvas'),d=2;cv2.width=w*d;cv2.height=h*d;var x=cv2.getContext('2d');if(!x)return null;
  var bb=g.bb,la0=(bb[1]+bb[3])/2,kx=Math.cos(la0*Math.PI/180),bw=(bb[2]-bb[0])*kx,bh=bb[3]-bb[1];
  // cadrage sur les quartiers de la ville (centre) en remplissant la vignette
  var ns=c.nodes,lx=ns.map(function(n){return n[2]*kx}),ly=ns.map(function(n){return -n[1]}),x0=Math.min.apply(0,lx),x1=Math.max.apply(0,lx),y0=Math.min.apply(0,ly),y1=Math.max.apply(0,ly);
  var sc=Math.max(w*d/((x1-x0)*1.25||1),h*d/((y1-y0)*1.25||1)),cx=(x0+x1)/2,cy=(y0+y1)/2;
  function P(la,lo){return[(lo*kx-cx)*sc+w*d/2,(-la-cy)*sc+h*d/2]}
  x.fillStyle='#efebe2';x.fillRect(0,0,w*d,h*d);
  function layer(key,fill,stroke,lw){x.beginPath();geoEach(g,key,function(la,lo,j){var p=P(la,lo);if(j)x.lineTo(p[0],p[1]);else x.moveTo(p[0],p[1])},function(){x.closePath()});if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=lw;x.lineJoin='round';x.lineCap='round';x.stroke()}}
  layer('g','#cfe3b4');layer('w','#9ccbe6');layer('wl',null,'#9ccbe6',2*d);layer('r2',null,'#ffffff',1.2*d);layer('r1',null,'#f8dd8c',1.6*d);layer('r0',null,'#f0b064',2*d);layer('rl',null,'#a19c94',1*d);
  ns.forEach(function(n){var p=P(n[1],n[2]);x.beginPath();x.arc(p[0],p[1],3.2*d,0,6.2832);x.fillStyle='#fff';x.fill();x.lineWidth=1.6*d;x.strokeStyle=(TYPES[n[3]]||{}).col||'#888';x.stroke()});
  try{THUMB[key]=cv2.toDataURL('image/png')}catch(e){return null}
  return THUMB[key];
}
function paintGeo(c,k){
  var P=GEO,pk=pxKm,mn=function(px,mapW){return Math.max(px/k,mapW)};
  c.fillStyle='#efebe2';c.fillRect(-4000,-4000,W+8000,H+8000);
  c.fillStyle='#e7e3e8';c.fill(P.i);
  c.fillStyle='#d3e6bd';c.fill(P.g);
  c.fillStyle='#d9e3cf';c.fill(P.c);
  c.lineJoin='round';c.lineCap='round';
  c.fillStyle='#aad3ea';c.fill(P.w);
  c.strokeStyle='#aad3ea';c.lineWidth=mn(2,0.03*pk);c.stroke(P.wl);
  // routes : bordure puis chaussée, des petites rues aux autoroutes
  var R=[['r3',0.55,0.012,'#ded8cb','#ffffff'],['r2',0.9,0.018,'#d8cfb6','#fffdf4'],['r1',1.3,0.024,'#d2b56c','#fbe7a4'],['r0',1.7,0.03,'#d0904a','#f5bd74']];
  R.forEach(function(r){c.strokeStyle=r[3];c.lineWidth=mn(r[1]+0.9,r[2]*pk+0.9/k);c.stroke(P[r[0]])});
  R.forEach(function(r){c.strokeStyle=r[4];c.lineWidth=mn(r[1],r[2]*pk);c.stroke(P[r[0]])});
  // voies ferrées
  c.strokeStyle='#a19c94';c.lineWidth=mn(1.6,0.012*pk);c.stroke(P.rl);
  c.strokeStyle='#f6f3ec';c.lineWidth=mn(0.8,0.006*pk);c.setLineDash([4/k,4/k]);c.stroke(P.rl);c.setLineDash([]);
}
// bâtiments réels en relief : ombre portée, façades (côté sud-est éclairé) puis toit, teinte selon le type de quartier
var BCOL={res:['#dce6ef','#a9bccd','#8ea4b8'],com:['#f4dcb8','#d9b07a','#c3955f'],off:['#e0d6ee','#b3a1cc','#9a87b8'],ind:['#dfe0e2','#b3b6bb','#9da1a7']};
function shadeHex(h,f){var r=parseInt(h.substr(1,2),16),g=parseInt(h.substr(3,2),16),b=parseInt(h.substr(5,2),16);r=Math.round(Math.min(255,r*f));g=Math.round(Math.min(255,g*f));b=Math.round(Math.min(255,b*f));return 'rgb('+r+','+g+','+b+')'}
function paintBuildings(c,k){
  var B=GEOB,i,q,ox=-0.38,oy=-0.62,detail=k>0.7;
  // ombres
  c.fillStyle='rgba(60,50,35,.16)';c.beginPath();
  for(i=0;i<B.length;i++){var b=B[i],p=b.p,e=b.e*0.9;c.moveTo(p[0]+e*0.6,p[1]+e*0.25);for(q=2;q<p.length;q+=2)c.lineTo(p[q]+e*0.6,p[q+1]+e*0.25);c.closePath()}
  c.fill();
  c.lineJoin='round';
  for(i=0;i<B.length;i++){
    var b=B[i],p=b.p,n=p.length,e=b.e,dx=ox*e,dy=oy*e,col=BCOL[b.t]||BCOL.res,f=0.94+b.v*0.12;
    if(e>0.25){
      // façades : un quadrilatère par arête, plus sombre si l'arête regarde vers la gauche
      for(q=0;q<n;q+=2){var x1=p[q],y1=p[q+1],x2=p[(q+2)%n],y2=p[(q+3)%n],nx=y2-y1;
        c.fillStyle=shadeHex(nx>0?col[2]:col[1],f);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.lineTo(x2+dx,y2+dy);c.lineTo(x1+dx,y1+dy);c.closePath();c.fill()}
    }
    c.beginPath();c.moveTo(p[0]+dx,p[1]+dy);for(q=2;q<n;q+=2)c.lineTo(p[q]+dx,p[q+1]+dy);c.closePath();
    c.fillStyle=shadeHex(col[0],f);c.fill();
    if(detail){c.lineWidth=0.35;c.strokeStyle=shadeHex(col[1],f);c.stroke()}
  }
}
function paintWater(c,k,labelsOnly){
  var wi,names=WATER_NAMES[CITY.id]||[];
  if(!labelsOnly)water.forEach(function(w){
    if(w.fill){
      var ep=w.pts.slice(),nE=ep.length;
      if(nE>3){ep[nE-2]={x:ep[nE-2].x-4000,y:ep[nE-2].y-4000};ep[nE-1]={x:ep[nE-1].x-4000,y:ep[nE-1].y+4000}}
      polyPath(c,ep);c.closePath();c.lineJoin='round';
      c.strokeStyle='#e9e3cf';c.lineWidth=9;c.stroke();
      var mnY=1e9,mxY=-1e9;w.pts.forEach(function(p){mnY=Math.min(mnY,p.y);mxY=Math.max(mxY,p.y)});
      var g=c.createLinearGradient(0,mnY-300,0,mxY+300);g.addColorStop(0,'#c3dcea');g.addColorStop(1,'#b3d2e4');
      c.fillStyle=g;c.fill();
      c.save();c.clip();c.strokeStyle='rgba(235,246,251,.75)';c.lineWidth=8;c.stroke();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=2.4;c.stroke();c.restore();
    }else{
      polyPath(c,w.pts);c.lineCap='round';
      c.strokeStyle='#e0dac7';c.lineWidth=w.w+7;c.stroke();
      c.strokeStyle='#bcd7e6';c.lineWidth=w.w;c.stroke();
      c.strokeStyle='#cfe5f0';c.lineWidth=w.w*0.55;c.stroke();
      c.strokeStyle='rgba(255,255,255,.45)';c.lineWidth=1.2;c.setLineDash([14,18]);c.stroke();c.setLineDash([]);
    }
  });
  c.textAlign='center';c.textBaseline='middle';
  water.forEach(function(w,i){
    var nm=names[i];if(!nm)return;
    c.font='italic 600 11px '+FONT;c.fillStyle='rgba(70,115,142,.9)';
    if(w.fill){
      var sx=0,sy=0,cnt=Math.min(6,w.pts.length);for(var q=0;q<cnt;q++){sx+=w.pts[q].x;sy+=w.pts[q].y}
      var nx0=1e9,ny=0;nodes.forEach(function(q){nx0=Math.min(nx0,q.x);ny+=q.y});c.fillText(nm.toUpperCase().split('').join(' '),Math.max(90,nx0-130),Math.min(H-50,ny/nodes.length+110));
    }else{
      var tot=0,cum=[0],j;for(j=1;j<w.pts.length;j++){tot+=Math.hypot(w.pts[j].x-w.pts[j-1].x,w.pts[j].y-w.pts[j-1].y);cum.push(tot)}
      var tgt=tot*(i%2?0.35:0.58),s=1;while(s<cum.length-1&&cum[s]<tgt)s++;
      var f=(tgt-cum[s-1])/Math.max(1e-6,cum[s]-cum[s-1]),p=w.pts[s-1],r=w.pts[s],ang=Math.atan2(r.y-p.y,r.x-p.x);
      if(ang>Math.PI/2)ang-=Math.PI;else if(ang<-Math.PI/2)ang+=Math.PI;
      c.save();c.translate(p.x+(r.x-p.x)*f,p.y+(r.y-p.y)*f);c.rotate(ang);c.fillText(nm,0,0);c.restore();
    }
  });
  c.textBaseline='alphabetic';
}
// chemins des lignes (avec décalage quand elles partagent une route)
function linePath(c,l,frac){
  var tot=0,drawn=0,g,j,A,B,a,b,full=(frac===undefined||frac>=1);
  if(!full){for(var gi=0;gi<l.legs.length;gi++)tot+=l.legs[gi].len;tot*=frac}
  c.beginPath();
  for(var gi2=0;gi2<l.legs.length;gi2++){
    g=l.legs[gi2];
    for(j=1;j<g.ids.length;j++){
      laneF(g.ids[j-1],g.ids[j],l.id);
      if(g.vis){var V=g.vis[j-1],P=V.p;
        if(!full){if(drawn+V.l>tot){var rem=tot-drawn;c.moveTo(P[0]+lx,P[1]+ly);for(var q=2;q<P.length;q+=2){if(V.c[q/2]>rem){var f2=(rem-V.c[q/2-1])/Math.max(1e-6,V.c[q/2]-V.c[q/2-1]);c.lineTo(P[q-2]+(P[q]-P[q-2])*f2+lx,P[q-1]+(P[q+1]-P[q-1])*f2+ly);return}c.lineTo(P[q]+lx,P[q+1]+ly)}return}drawn+=V.l}
        c.moveTo(P[0]+lx,P[1]+ly);for(var q2=2;q2<P.length;q2+=2)c.lineTo(P[q2]+lx,P[q2+1]+ly);continue}
      var ax=g.pts[j-1].x+lx,ay=g.pts[j-1].y+ly,bx=g.pts[j].x+lx,by=g.pts[j].y+ly;
      if(!full){
        var sl=Math.hypot(bx-ax,by-ay);
        if(drawn+sl>tot){var f=Math.max(0,(tot-drawn)/(sl||1));c.moveTo(ax,ay);c.lineTo(ax+(bx-ax)*f,ay+(by-ay)*f);return}
        drawn+=sl;
      }
      c.moveTo(ax,ay);c.lineTo(bx,by);
    }
  }
}
function lineWidth(l,sel){var m=l.mode;return m==='bus'?(sel?6.5:5):m==='tram'?(sel?7:5.5):m==='metro'?(sel?6.5:5):(sel?8:7)}
function strokeLine(c,l,frac,casing){
  var sel=l.id===S.sel,w=lineWidth(l,sel);
  if(casing){
    c.lineCap='round';c.lineJoin='round';
    if(sel){linePath(c,l,frac);c.strokeStyle=l.color;c.globalAlpha=0.22;c.lineWidth=w+10;c.setLineDash([]);c.stroke();c.globalAlpha=1}
    linePath(c,l,frac);c.strokeStyle='rgba(28,38,52,.32)';c.lineWidth=w+2.4;c.setLineDash([]);c.stroke();
    return;
  }
  linePath(c,l,frac);c.strokeStyle=l.color;c.lineWidth=w;
  if(l.mode==='metro'){c.setLineDash([11,7]);c.stroke();c.setLineDash([])}
  else{
    c.setLineDash([]);c.stroke();
    if(l.mode==='tram'){c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.3;c.stroke()}
    else if(l.mode==='train'){c.strokeStyle='#fff';c.lineWidth=2.4;c.setLineDash([7,7]);c.stroke();c.setLineDash([])}
  }
}
function paintLinesBase(c,skip){
  var i,l,dim;
  for(i=0;i<S.lines.length;i++){l=S.lines[i];if(l===skip||isAnimating(l))continue;dim=S.sel&&l.id!==S.sel;c.globalAlpha=dim?0.4:1;strokeLine(c,l,1,true)}
  for(i=0;i<S.lines.length;i++){l=S.lines[i];if(isAnimating(l))continue;dim=S.sel&&l.id!==S.sel;c.globalAlpha=dim?0.4:1;strokeLine(c,l,1,false)}
  c.globalAlpha=1;
  // pastilles de numéro de ligne (milieu du plus long tronçon)
  c.textAlign='center';c.font='800 8.5px '+FONT;
  for(i=0;i<S.lines.length;i++){
    l=S.lines[i];if(isAnimating(l))continue;dim=S.sel&&l.id!==S.sel;
    var best=-1,bx=0,by=0;
    l.legs.forEach(function(g){for(var j=1;j<g.ids.length;j++){var d=Math.hypot(g.pts[j].x-g.pts[j-1].x,g.pts[j].y-g.pts[j-1].y);if(d>best){best=d;laneF(g.ids[j-1],g.ids[j],l.id);bx=(g.pts[j].x+g.pts[j-1].x)/2+lx;by=(g.pts[j].y+g.pts[j-1].y)/2+ly}}});
    if(best<0)continue;
    c.globalAlpha=dim?0.5:1;
    c.beginPath();c.arc(bx,by,6.6,0,6.2832);c.fillStyle='#fff';c.fill();c.lineWidth=2.4;c.strokeStyle=l.color;c.stroke();
    var code=lineCode(l);if(code.length>1){c.beginPath();c.arc(bx,by,8.2,0,6.2832);c.fillStyle='#fff';c.fill();c.lineWidth=2.4;c.strokeStyle=l.color;c.stroke();c.font='800 7.5px '+FONT}else c.font='800 8.5px '+FONT;
    c.fillStyle='#1f2933';c.fillText(code,bx,by+3);
  }
  c.globalAlpha=1;
}
function paintBase(k){
  var c=ctx,i,j,R,n,e;
  if(GEO){paintGeo(c,k);paintBaseTop(c,k,true);return}
  c.fillStyle='#ece7da';c.fillRect(-4000,-4000,W+8000,H+8000);
  var x0=(-bG.mx-bG.tx)/k,y0=(-bG.my-bG.ty)/k,x1=x0+bG.cssW/k,y1=y0+bG.cssH/k;
  // quadrillage léger
  c.strokeStyle='rgba(190,180,155,.20)';c.lineWidth=0.8/Math.max(1,k);c.beginPath();
  for(var gx=Math.floor(x0/48)*48;gx<=x1;gx+=48){c.moveTo(gx,y0);c.lineTo(gx,y1)}
  for(var gy=Math.floor(y0/48)*48;gy<=y1;gy+=48){c.moveTo(x0,gy);c.lineTo(x1,gy)}
  c.stroke();
  // grands parcs et bois réels (data.js : parks), puis petits squares de quartier
  R=seeded(CITY.id.length*131+nodes.length*17+7);
  geoParks.forEach(function(p){paintPark(c,p.x,p.y,p.r,R)});
  nodes.forEach(function(nd){var r=R();if(nd.type==='res'&&r<0.35){var a=R()*6.28,d=36+R()*20;paintPark(c,nd.x+Math.cos(a)*d,nd.y+Math.sin(a)*d,9+R()*6,R)}});
  // rues : petite trame orientée par quartier (dessinée sous l'eau)
  c.lineCap='round';
  [[3.2,'#e2dccb'],[1.9,'#faf7ef']].forEach(function(st){
    c.strokeStyle=st[1];c.lineWidth=st[0];c.beginPath();
    nodes.forEach(function(nd){
      var Rn=seeded(nd.i*53+5),a=Rn()*1.57,ca=Math.cos(a),sa=Math.sin(a),L=58;
      for(var q=-3;q<=3;q++){
        var o=q*15+(Rn()-.5)*4,l1=L*(1-Math.abs(q)*0.16);
        c.moveTo(nd.x+o*-sa-ca*l1,nd.y+o*ca-sa*l1);c.lineTo(nd.x+o*-sa+ca*l1,nd.y+o*ca+sa*l1);
        c.moveTo(nd.x+o*ca+sa*l1,nd.y+o*sa-ca*l1);c.lineTo(nd.x+o*ca-sa*l1,nd.y+o*sa+ca*l1);
      }
    });
    c.stroke();
  });
  paintWater(c,k);
  // lacs
  geoLakes.forEach(function(p){c.beginPath();c.ellipse(p.x,p.y,p.r*1.15,p.r*0.8,0.3,0,6.2832);c.fillStyle='#bcd7e6';c.fill();c.lineWidth=2;c.strokeStyle='#d6e8f1';c.stroke()});
  // périphérique / rocade
  if(geoRing.length>2){c.lineJoin='round';polyPath(c,geoRing);c.strokeStyle='#c9bfa6';c.lineWidth=13;c.stroke();polyPath(c,geoRing);c.strokeStyle='#f3d98f';c.lineWidth=9;c.stroke()}
  paintBaseTop(c,k,false);
}
function paintBaseTop(c,k,geo){
  if(geo)paintWater(c,k,true);
  // noms des parcs
  if(k>0.45){c.textAlign='center';c.textBaseline='middle';c.font='italic 600 10px '+FONT;c.fillStyle='rgba(74,110,52,.85)';geoParks.forEach(function(p){if(p.r>14)c.fillText(p.name,p.x,p.y+p.r*0.55)});c.textBaseline='alphabetic'}
  // routes : contours, chaussée, marquage
  c.lineJoin='round';
  if(geo){
    // couloirs possibles entre quartiers : discrets, la vraie voirie est dessous
    c.strokeStyle='rgba(90,85,75,.32)';c.lineWidth=Math.max(1.2,1.4/k);c.setLineDash([5/k,5/k]);c.beginPath();edges.forEach(function(e){var a=nodes[e.a],b=nodes[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();c.setLineDash([]);
  }else{
  c.strokeStyle='#cdc7b8';c.lineWidth=15;c.beginPath();edges.forEach(function(e){var a=nodes[e.a],b=nodes[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();
  c.strokeStyle='#fdfcf8';c.lineWidth=11;c.beginPath();edges.forEach(function(e){var a=nodes[e.a],b=nodes[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();
  c.strokeStyle='#e8dfbd';c.lineWidth=0.9;c.setLineDash([6,8]);c.beginPath();edges.forEach(function(e){var a=nodes[e.a],b=nodes[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();c.setLineDash([]);
  }
  // bâtiments
  var detail=k>0.55;
  if(geo&&GEOB.length)paintBuildings(c,k);
  else nodes.forEach(function(nd){nd.blocks.forEach(function(b,bi){paintBlock(c,nd,b,bi,detail)})});
  paintLinesBase(c,null);
}
var bc=null,bctx=null,bG={k:0,tx:0,ty:0,mx:0,my:0,cssW:0,cssH:0,cdpr:1},bK={city:'',nv:-1,sel:-2,nl:-1,anim:-1,cw:0,ch:0,dpr:0,W:0,H:0,h:0,ok:false},bV={z:0,px:0,py:0},lV={z:-1,px:0,py:0},tVC=0,baseT=0,baseDirtyFrame=false;
var animSig=0;
function isAnimating(l){return l._born>0&&nowS-l._born<1.25}
var nowS=0,seenS=null;
function nodeHash(){var m=nodes[0],q=nodes[nodes.length-1];return m.x*7+m.y*13+q.x*3+q.y}
function baseKeyOK(){
  return bK.ok&&bK.city===CITY.id&&bK.nv===netVersion&&bK.sel===S.sel&&bK.nl===S.lines.length&&bK.anim===animSig&&bK.cw===cw&&bK.ch===ch&&bK.dpr===dpr&&bK.W===W&&bK.H===H&&bK.h===curHash&&bK.S===S&&bK.zo===openCount()+(S.sandbox?100:0);
}
// hors des zones ouvertes : la carte reste visible mais floutée et voilée (aperçu de ce qu'il reste à débloquer)
var bcb=null,bcm=null;
function blurLocked(k,pw,ph,cd){
  // flou doux et sans gros pixels : réduction par paliers (÷2, ÷4, ÷8, ÷16) puis agrandissement par paliers
  if(!bcb){bcb=[];for(var q=0;q<5;q++)bcb.push(document.createElement('canvas'))}
  var lv=[],w=pw,h=ph,src=bc;
  for(var q=0;q<4;q++){w=Math.max(4,Math.ceil(w/2));h=Math.max(4,Math.ceil(h/2));var cvq=bcb[q];cvq.width=w;cvq.height=h;var x=cvq.getContext('2d');if(!x)return;x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(src,0,0,w,h);lv.push(cvq);src=cvq}
  function up(from,toIdx){for(var q=from;q>toIdx;q--){var d=lv[q-1],x=d.getContext('2d');x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.clearRect(0,0,d.width,d.height);x.drawImage(lv[q],0,0,d.width,d.height)}return lv[toIdx]}
  var strong=up(3,1);           // flou franc (niveau ÷4 lissé depuis ÷16)
  var soft=lv[0];               // flou léger (÷2)
  var bcb2=strong,bcbS=soft;
  var c=bctx,Ro=Math.max(80,1.5*pxKm),open=nodes.filter(function(n,i){return nodeOpen(i)});
  // deux anneaux : flou léger en bordure de la zone ouverte, flou franc + voile au-delà ; les cercles des quartiers ouverts sont « gommés » du calque
  if(!bcm)bcm=document.createElement('canvas');if(bcm.width!==pw||bcm.height!==ph){bcm.width=pw;bcm.height=ph}
  var m=bcm.getContext('2d');if(!m)return;
  function pass(R,img,veil){
    m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-over';m.clearRect(0,0,pw,ph);m.imageSmoothingEnabled=true;m.drawImage(img,0,0,pw,ph);
    if(veil){m.fillStyle=veil;m.fillRect(0,0,pw,ph)}
    m.globalCompositeOperation='destination-out';m.setTransform(c.getTransform());m.fillStyle='#000';m.beginPath();
    open.forEach(function(n){m.moveTo(n.x+R,n.y);m.arc(n.x,n.y,R,0,6.2832)});m.fill();
    m.globalCompositeOperation='source-over';m.setTransform(1,0,0,1,0,0);
    c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(bcm,0,0);c.restore();
  }
  pass(Ro,bcbS,'rgba(230,232,232,.12)');
  pass(Ro*1.25,bcb2,'rgba(226,229,230,.22)');
}
function renderBase(){
  var k=scale*view.z,t0=performance.now(),mx=cw*0.2,my=ch*0.2,cssW=cw+2*mx,cssH=ch+2*my;
  var cd=Math.max(0.75,Math.min(dpr,Math.sqrt(9e6/(cssW*cssH))));
  if(!bc){bc=document.createElement('canvas');bctx=bc.getContext('2d')}
  var pw=Math.ceil(cssW*cd),ph=Math.ceil(cssH*cd);
  if(bc.width!==pw||bc.height!==ph){bc.width=pw;bc.height=ph}
  bG.k=k;bG.tx=ox+view.px;bG.ty=oy+view.py;bG.mx=mx;bG.my=my;bG.cssW=cssW;bG.cssH=cssH;bG.cdpr=cd;
  var main=ctx;ctx=bctx;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,pw,ph);
  ctx.setTransform(cd*k,0,0,cd*k,cd*(bG.tx+mx),cd*(bG.ty+my));
  ctx.lineCap='round';ctx.lineJoin='round';
  paintBase(k);
  // bac à sable ou toutes les zones ouvertes : rien à flouter
  if(GEO&&!(S&&S.sandbox)&&openCount()<nZones())blurLocked(k,pw,ph,cd);
  ctx=main;
  bK.ok=true;bK.city=CITY.id;bK.nv=netVersion;bK.sel=S.sel;bK.nl=S.lines.length;bK.anim=animSig;bK.cw=cw;bK.ch=ch;bK.dpr=dpr;bK.W=W;bK.H=H;bK.h=curHash;bK.S=S;bK.zo=openCount()+(S.sandbox?100:0);
  bV.z=view.z;bV.px=view.px;bV.py=view.py;
  baseT=performance.now()-t0;baseDirtyFrame=true;
}

// --- véhicules : sprites mis en cache ---
var TIERS=[1,1.5,2,3,4,6,8,12],spriteC={},spriteN=0,shC={};
function tierOf(sr){for(var i=0;i<TIERS.length;i++)if(TIERS[i]>=sr)return i;return TIERS.length-1}
function paintVeh(c,type,color,lit,night){
  var v=VT[type],L=v.len,Wd=v.w,cars=v.cars,gap=2.2,carL=(L-(cars-1)*gap)/cars,i,ci,rad=v.mode==='train'?2.5:3.2;
  for(ci=0;ci<cars;ci++){
    var cx=L/2-(ci+1)*carL-ci*gap;
    if(ci>0){c.fillStyle='#232d38';c.fillRect(cx+carL-0.3,-Wd/2+1.8,gap+0.6,Wd-3.6);if(v.mode==='bus'||v.mode==='tram'){c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=0.4;c.beginPath();c.moveTo(cx+carL+0.7,-Wd/2+2);c.lineTo(cx+carL+0.7,Wd/2-2);c.moveTo(cx+carL+1.5,-Wd/2+2);c.lineTo(cx+carL+1.5,Wd/2-2);c.stroke()}}
    c.fillStyle=color;rrc(c,cx,-Wd/2,carL,Wd,rad);c.fill();
    if(v.mode==='train'&&ci===0){c.fillStyle='rgba(0,0,0,.28)';rrc(c,cx,-Wd/2,carL,Wd,rad);c.fill()}
    c.fillStyle='rgba(255,255,255,.16)';rrc(c,cx+0.5,-Wd/2+0.5,carL-1,Wd*0.42,rad);c.fill();
    c.fillStyle='rgba(0,0,0,.14)';rrc(c,cx+0.5,Wd*0.12,carL-1,Wd*0.36,rad);c.fill();
    c.lineWidth=0.8;c.strokeStyle='rgba(255,255,255,.88)';rrc(c,cx,-Wd/2,carL,Wd,rad);c.stroke();
    c.fillStyle='rgba(255,255,255,.32)';rrc(c,cx+2,-Wd/2+2.4,carL-4,Wd-4.8,1.6);c.fill();
    if(v.mode==='bus'){c.fillStyle='rgba(255,255,255,.55)';rrc(c,cx+carL*0.32,-Wd/2+3.2,carL*0.28,Wd-6.4,1);c.fill();if(v.elec){c.fillStyle='#8fd3b0';rrc(c,cx+carL*0.66,-Wd/2+2.6,carL*0.22,Wd-5.2,1);c.fill()}}
    if(v.mode==='metro'||v.mode==='train'){c.fillStyle='rgba(255,255,255,.5)';c.fillRect(cx+1.5,-0.7,carL-3,1.4);c.fillStyle='rgba(31,41,51,.38)';c.fillRect(cx+carL*0.33,-Wd/2+2.4,0.9,Wd-4.8);c.fillRect(cx+carL*0.67,-Wd/2+2.4,0.9,Wd-4.8)}
    var nw=Math.max(2,Math.floor((carL-4)/5)),ww=(carL-4)/nw,lt=Math.min(lit,nw);
    for(i=0;i<nw;i++){
      c.fillStyle=i<lt?'#ffe08a':(night?'#d9b85a':'#33414f');
      c.fillRect(cx+2+i*ww+0.4,-Wd/2+0.5,ww-0.8,1.5);c.fillRect(cx+2+i*ww+0.4,Wd/2-2,ww-0.8,1.5);
    }
    if(v.mode==='tram'&&ci===0){c.strokeStyle='#1f2933';c.lineWidth=0.9;c.beginPath();c.moveTo(cx+carL/2-3,-2.5);c.lineTo(cx+carL/2,0);c.lineTo(cx+carL/2-3,2.5);c.lineTo(cx+carL/2-6,0);c.closePath();c.stroke()}
    if(v.mode==='train'&&ci===0){c.strokeStyle='#1f2933';c.lineWidth=0.9;c.beginPath();c.moveTo(cx+carL/2-3,-2.5);c.lineTo(cx+carL/2,0);c.lineTo(cx+carL/2-3,2.5);c.lineTo(cx+carL/2-6,0);c.closePath();c.stroke()}
    if(ci===cars-1){c.fillStyle='#ff5a5a';c.fillRect(cx-0.2,-Wd/2+1,1,1.6);c.fillRect(cx-0.2,Wd/2-2.6,1,1.6)}
  }
  c.fillStyle=type==='metroA'?'#9cc6e4':'#1d2733';rrc(c,L/2-4.4,-Wd/2+1.3,3.2,Wd-2.6,1.2);c.fill();
  c.fillStyle='rgba(160,200,230,.5)';c.fillRect(L/2-3.9,-Wd/2+2,1,Wd-4);
  c.fillStyle='#fff3b0';c.fillRect(L/2-1.4,-Wd/2+1.1,1.5,1.9);c.fillRect(L/2-1.4,Wd/2-3,1.5,1.9);
}
function paintTaxi(c,busy){
  c.fillStyle='#f7c325';rrc(c,-7,-3.6,14,7.2,2.4);c.fill();
  c.fillStyle='rgba(255,255,255,.22)';rrc(c,-6.5,-3.2,13,2.6,1.2);c.fill();
  c.lineWidth=0.8;c.strokeStyle='#fff';rrc(c,-7,-3.6,14,7.2,2.4);c.stroke();
  c.fillStyle='#1d2733';rrc(c,1.6,-3,2.8,6,1);c.fill();rrc(c,-5.2,-2.8,1.8,5.6,0.8);c.fill();
  c.fillStyle=busy?'#d1495b':'#fff';rrc(c,-2,-1.7,3.2,3.4,0.8);c.fill();
  c.fillStyle='#1f2933';c.fillRect(-0.9,-0.6,1,1.2);
  c.fillStyle='#fff3b0';c.fillRect(6,-3.4,1.2,1.4);c.fillRect(6,2,1.2,1.4);
  c.fillStyle='#ff5a5a';c.fillRect(-7.1,-3.2,0.9,1.3);c.fillRect(-7.1,1.9,0.9,1.3);
}
function vdims(type){if(type==='taxi')return{L:14,W:7.2};var v=VT[type];return{L:v.len,W:v.w}}
function getSprite(type,color,lit,night,busy,tier,shadow){
  var key=type+'|'+color+'|'+lit+'|'+(night?1:0)+'|'+(busy?1:0)+'|'+tier+'|'+(shadow?1:0),sp=spriteC[key];
  if(sp)return sp;
  if(spriteN>140){spriteC={};spriteN=0}
  var d=vdims(type),LW=d.L+7,LH=d.W+7,t=TIERS[tier],cv2=document.createElement('canvas');
  cv2.width=Math.ceil(LW*t);cv2.height=Math.ceil(LH*t);
  var c=cv2.getContext('2d');c.setTransform(t,0,0,t,cv2.width/2,cv2.height/2);
  if(shadow){c.fillStyle='rgba(20,25,35,.22)';rrc(c,-d.L/2+0.9,-d.W/2+1.5,d.L,d.W,3.4);c.fill()}
  if(type==='taxi')paintTaxi(c,busy);
  else paintVeh(c,type,color,lit,night);
  sp={cv:cv2,w:cv2.width/t,h:cv2.height/t};spriteC[key]=sp;spriteN++;return sp;
}
var vK=1,vTX=0,vTY=0,vTier=0,darkF=0;
function drawSpriteVeh(h,type,x,y,ang,color,lf,busy,dwell,full){
  var vs=vehScale(),k2=vK*vs,ca=Math.cos(ang),sa=Math.sin(ang),d=vdims(type),dx=(x*scale*view.z+vTX)*dpr,dy=(y*scale*view.z+vTY)*dpr;
  var nw=type==='taxi'?0:Math.max(2,Math.floor(((VT[type].len-(VT[type].cars-1)*2.2)/VT[type].cars-4)/5)),lit=type==='taxi'?0:Math.round(lf*nw),night=darkF>0.35?1:0;
  var tier=tierOf(k2),sig=(((tier*12+lit)*2+night)*2+(busy?1:0))*2+(gfxLevel>0?1:0);
  if(h._sig!==sig||h._sc!==color){h._sig=sig;h._sc=color;h._spr=getSprite(type,color,lit,night,busy,tier,gfxLevel>0)}
  var sp=h._spr;
  ctx.setTransform(k2*ca,k2*sa,-k2*sa,k2*ca,dx,dy);
  ctx.drawImage(sp.cv,-sp.w/2,-sp.h/2,sp.w,sp.h);
  if(darkF>0.25&&gfxLevel>=2){
    ctx.fillStyle='rgba(255,240,170,'+(0.2*darkF).toFixed(3)+')';
    ctx.beginPath();ctx.moveTo(d.L/2,-2.6);ctx.lineTo(d.L/2+17,-8);ctx.lineTo(d.L/2+17,8);ctx.lineTo(d.L/2,2.6);ctx.closePath();ctx.fill();
  }
  if(dwell>0&&gfxLevel>=1){ctx.fillStyle='rgba(255,70,70,.9)';ctx.fillRect(-d.L/2-1,-d.W/2+0.6,1.8,1.9);ctx.fillRect(-d.L/2-1,d.W/2-2.5,1.8,1.9)}
  return full;
}
function drawVeh(type,x,y,ang,color,lf,h){drawSpriteVeh(h||{},type,x,y,ang,color,lf,false,0,lf>=0.999)}
function drawTaxi(x,y,ang,busy,h){drawSpriteVeh(h||{},'taxi',x,y,ang,'#f7c325',0,busy,0,false)}

// --- stations ---
var nInfo=[],nInfoVer=-2,selL=null;
function refreshNodeInfo(){
  nInfoVer=netVersion;nInfo=[];
  nodes.forEach(function(n){
    var modes={},cols=[];
    S.lines.forEach(function(l){if(l.stops.indexOf(n.i)>=0){modes[l.mode]=1;cols.push(l.color)}});
    var ms=Object.keys(modes),top=modes.train?'train':modes.metro?'metro':modes.tram?'tram':modes.bus?'bus':'';
    nInfo.push({mods:ms,cols:cols,top:top,nl:cols.length});
  });
}
function drawStation(n,inf,ns,inb,bi,t,k){
  var c=ctx,r=inf.nl>1?13:inf.nl?10.5:8,top=inf.top,dark='#1f2933';
  c.setTransform(K_*ns,0,0,K_*ns,(n.x*k+vTX)*dpr,(n.y*k+vTY)*dpr);
  var dk=darkF;
  if(inf.nl&&dk>0.25&&gfxLevel>=2){c.fillStyle='rgba(255,226,140,'+(0.22*dk).toFixed(3)+')';c.beginPath();c.arc(0,0,r+9,0,6.2832);c.fill()}
  if(n.boost>S.time){c.beginPath();c.arc(0,0,19+(rmotion?0:Math.sin(t*4)*2.5),0,6.2832);c.strokeStyle='#e0a100';c.lineWidth=3;c.stroke()}
  if(n.q.length>18){var al=rmotion||gfxLevel<1?0.7:0.35+0.45*(0.5+0.5*Math.sin(t*7));c.beginPath();c.arc(0,0,r+7,0,6.2832);c.strokeStyle='rgba(209,73,91,'+al.toFixed(2)+')';c.lineWidth=3;c.stroke()}
  if(trainMode_&&n.rail){c.beginPath();c.arc(0,0,18,0,6.2832);c.strokeStyle='#8e5ea2';c.lineWidth=2.5;c.setLineDash([4,4]);c.stroke();c.setLineDash([])}
  c.lineWidth=inf.nl?3.6:3;c.strokeStyle=inb?S.build.color:inf.nl?dark:'#8a8f98';c.fillStyle='#fff';
  if(inb){c.beginPath();c.arc(0,0,13,0,6.2832);c.fill();c.stroke();c.fillStyle=S.build.color;c.font='800 11px '+FONT;c.textAlign='center';c.fillText(String(bi+1),0,4);}
  else if(top==='train'){rr(-14,-8.5,28,17,4.5);c.fill();c.stroke();c.strokeStyle='#8e5ea2';c.lineWidth=1.6;c.beginPath();c.moveTo(-9,-2.6);c.lineTo(9,-2.6);c.moveTo(-9,2.6);c.lineTo(9,2.6);c.stroke();c.lineWidth=1;c.beginPath();for(var i=-8;i<=8;i+=4){c.moveTo(i,-4.4);c.lineTo(i,4.4)}c.stroke()}
  else if(top==='metro'){c.beginPath();c.arc(0,0,r+1,0,6.2832);c.fill();c.stroke();c.fillStyle=dark;c.font='800 11px '+FONT;c.textAlign='center';c.fillText('M',0,3.9)}
  else if(top==='tram'){rr(-r,-r,2*r,2*r,5);c.fill();c.stroke();c.strokeStyle=dark;c.lineWidth=1.5;c.beginPath();c.moveTo(-4.2,-r+3.4);c.lineTo(4.2,-r+3.4);c.moveTo(0,-r+3.4);c.lineTo(0,2);c.stroke();c.beginPath();c.moveTo(-4,r-3.5);c.lineTo(4,r-3.5);c.stroke()}
  else{c.beginPath();c.arc(0,0,inf.nl?r:8,0,6.2832);c.fill();c.stroke();
    if(top==='bus'){c.fillStyle=dark;rr(-3.6,-2.6,7.2,5.2,1.4);c.fill();c.fillStyle='#fff';c.fillRect(-2.6,-1.6,5.2,1.4)}}
  if(inf.nl>1||inf.cols.length>1){
    for(var q=0;q<inf.cols.length&&q<8;q++){var a=-1.57+q*6.2832/Math.max(3,inf.cols.length);c.beginPath();c.arc(Math.cos(a)*(r+4.5),Math.sin(a)*(r+4.5),2.6,0,6.2832);c.fillStyle=inf.cols[q];c.fill();c.lineWidth=1;c.strokeStyle='#fff';c.stroke()}
  }
  // badges de mode
  c.font='700 9px '+FONT;c.textAlign='center';
  for(var m=0;m<inf.mods.length;m++){
    var bx=18+m*13,by=-6;c.fillStyle=dark;rr(bx,by,12,12,3);c.fill();c.fillStyle='#fff';c.fillText(MODES[inf.mods[m]].letter,bx+6,by+9);
  }
}
var K_=1,trainMode_=false;
function offScr(n,k){var x=n.x*k+vTX,y=n.y*k+vTY;return x<-60||x>cw+60||y<-60||y>ch+60}
function drawQueue(n,ns,k){
  var q=n.q.length;if(!q)return;
  var c=ctx,bad=q>18;
  c.setTransform(K_*ns,0,0,K_*ns,(n.x*k+vTX)*dpr,(n.y*k+vTY)*dpr);
  c.beginPath();c.arc(15,-15,9.5,0,6.2832);c.fillStyle=bad?'#d1495b':'#1f2933';c.fill();
  c.beginPath();c.arc(15,-15,11.6,-1.5708,-1.5708+Math.min(1,q/30)*6.2832);c.strokeStyle=bad?'#ff9aa8':q>10?'#f5b942':'#7dd3a0';c.lineWidth=2;c.stroke();
  c.fillStyle='#fff';c.font='700 '+(q>99?8:10)+'px '+FONT;c.textAlign='center';c.fillText(String(q),15,-11.6);
}

// --- étiquettes des quartiers sans collisions ---
var twC={},lb=null;
function textW(s){var w=twC[s];if(w===undefined){w=ctx.measureText(s).width;twC[s]=w}return w}
function ensureLb(){
  if(lb&&lb.n===nodes.length)return;
  var N=nodes.length;lb={n:N,x:new Array(N),y:new Array(N),w:new Array(N),h:new Array(N),pri:new Array(N),ord:new Array(N),off:new Array(N),ox:new Array(N),oy:new Array(N),ow:new Array(N),oh:new Array(N),px:[],py:[],pw:[],ph:[],cn:0};
  for(var i=0;i<N;i++){nodes[i]._la=0;nodes[i]._lc=0;nodes[i]._lx=0;nodes[i]._ly=0}
}
function labelOverlap(L,x,y,w,h,cnt){
  for(var j=0;j<cnt;j++)if(x<L.px[j]+L.pw[j]&&x+w>L.px[j]&&y<L.py[j]+L.ph[j]&&y+h>L.py[j])return true;
  for(var i=0;i<L.n;i++)if(x<L.ox[i]+L.ow[i]&&x+w>L.ox[i]&&y<L.oy[i]+L.oh[i]&&y+h>L.oy[i])return true;
  for(var z=0;z<ZP.length;z++){var r=ZP[z];if(x<r[0]+r[2]&&x+w>r[0]&&y<r[1]+r[3]&&y+h>r[1])return true}
  return false;
}
function drawLabels(k,ns,dt){
  ensureLb();
  var L=lb,N=L.n,u=ns*k,i,j,fs=11.5,th=fs+3;
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.font='600 '+fs+'px '+FONT;ctx.textAlign='left';
  var buildStops=S.build?S.build.stops:null;
  for(i=0;i<N;i++){
    var n=nodes[i],inf=nInfo[i],sx=n.x*k+vTX,sy=n.y*k+vTY,p=0;
    if(buildStops&&buildStops.indexOf(i)>=0)p+=1200;
    if(selL&&selL.stops.indexOf(i)>=0)p+=1000;
    if(n.boost>S.time)p+=600;
    if(n.q.length>18)p+=500;
    p+=n.q.length*4+(inf.nl?120+inf.nl*20:0);
    L.pri[i]=p;L.w[i]=textW(n.name)+2;L.h[i]=th;
    var mods=inf.mods.length,q=n.q.length>0;
    L.ox[i]=sx-15*u;L.oy[i]=sy-(q?27:15)*u;L.ow[i]=(34+mods*13+(q?4:0))*u;L.oh[i]=((q?27:15)+15)*u;
    L.x[i]=sx;L.y[i]=sy;L.off[i]=(sx<-40||sx>cw+40||sy<-40||sy>ch+40||!!nodeHidden(n));if(L.off[i]){L.ow[i]=0;L.oh[i]=0}
    // tri par priorité (insertion)
    var o=i;while(o>0&&L.pri[L.ord[o-1]]<p){L.ord[o]=L.ord[o-1];o--}L.ord[o]=i;
  }
  var cnt=0,txtCol='#33404d';
  for(var oi=0;oi<N;oi++){
    i=L.ord[oi];var n2=nodes[i],w=L.w[i],h=L.h[i],sx2=L.x[i],sy2=L.y[i],tx=0,ty=0,placed=false,pass,c0=n2._lc;
    var ob=L.ox[i],ot=L.oy[i],ow=L.ow[i],oh=L.oh[i];
    if(L.off[i]){n2._la=0;continue}
    for(pass=0;pass<7&&!placed;pass++){
      var cd=pass===0?c0:(pass-1<c0?pass-1:pass);if(cd>5)continue;
      switch(cd){
        case 0:tx=sx2-w/2;ty=sy2+15*u+1;break;
        case 1:tx=sx2-w/2;ty=ot-h-1;break;
        case 2:tx=ob+ow+2;ty=sy2-h/2;break;
        case 3:tx=sx2-15*u-w-2;ty=sy2-h/2;break;
        case 4:tx=sx2-w*0.12;ty=sy2+15*u+1;break;
        default:tx=sx2-w*0.88;ty=sy2+15*u+1;
      }
      // ne pas sortir de l'écran
      if(tx<2)tx=2;if(tx+w>cw-2)tx=cw-2-w;
      if(!labelOverlap(L,tx,ty,w,h,cnt)){placed=true;n2._lc=cd}
    }
    if(!placed&&L.pri[i]>=1000){tx=sx2-w/2;ty=sy2+15*u+1;placed=true;n2._lc=0}
    if(placed){L.px[cnt]=tx;L.py[cnt]=ty;L.pw[cnt]=w;L.ph[cnt]=h;cnt++;n2._lx=tx;n2._ly=ty}
    var tg=placed?1:0;n2._la+=(tg-n2._la)*Math.min(1,dt*9);
    if(n2._la>0.03&&GFX.labels){
      ctx.globalAlpha=n2._la;
      ctx.lineWidth=3.4;ctx.strokeStyle='rgba(244,241,232,.95)';ctx.lineJoin='round';
      ctx.strokeText(n2.name,n2._lx+1,n2._ly+h-4.2);
      ctx.fillStyle=L.pri[i]>=1000?'#14202b':txtCol;ctx.fillText(n2.name,n2._lx+1,n2._ly+h-4.2);
    }
  }
  ctx.globalAlpha=1;
}

// --- trafic décoratif ---
var cars=[],carsCity='';
var CAR_COL=['#8f9aa6','#b5555a','#5d7ea3','#c9c3b4','#6c8f7a','#a58a62'];
function ensureCars(){
  if(carsCity===CITY.id+edges.length&&cars.length)return;
  carsCity=CITY.id+edges.length;cars=[];var R=seeded(edges.length*7+3);
  for(var i=0;i<20&&edges.length;i++)cars.push({e:Math.floor(R()*edges.length),t:R(),dir:R()<.5?1:-1,sp:0.5+R()*0.6,col:CAR_COL[Math.floor(R()*CAR_COL.length)]});
}
function drawCars(k,dt){
  ensureCars();
  var n=gfxLevel>=2?cars.length:0,c=ctx,i,s=Math.max(1,0.62/k);
  for(i=0;i<n;i++){
    var cr=cars[i],e=edges[cr.e],a=nodes[e.a],b=nodes[e.b];
    cr.t+=cr.dir*cr.sp*22*dt/(dist(a,b)||1);
    if(cr.t>1){cr.t=1;cr.dir=-1}else if(cr.t<0){cr.t=0;cr.dir=1}
    var dx=b.x-a.x,dy=b.y-a.y,l2=Math.hypot(dx,dy)||1,nx=-dy/l2,ny=dx/l2,off=cr.dir>0?2.6:-2.6,x=a.x+dx*cr.t+nx*off,y=a.y+dy*cr.t+ny*off;
    var al=Math.min(1,Math.min(cr.t,1-cr.t)*14);if(al<=0.02)continue;
    var ang=Math.atan2(dy,dx)+(cr.dir>0?0:Math.PI),ca=Math.cos(ang)*K_*s,sa=Math.sin(ang)*K_*s;
    c.setTransform(ca,sa,-sa,ca,(x*k+vTX)*dpr,(y*k+vTY)*dpr);
    c.globalAlpha=al*0.9;c.fillStyle=cr.col;rr(-3.2,-1.5,6.4,3,1.2);c.fill();
    c.fillStyle='rgba(255,255,255,.55)';c.fillRect(-0.8,-1,1.8,2);
    if(darkF>0.3){c.fillStyle='rgba(255,240,170,.35)';c.fillRect(3,-1.4,3.5,2.8)}
  }
  c.globalAlpha=1;
}

// --- jour / nuit ---
function darkness(){
  if(!GFX.night||gfxLevel<1)return 0;
  var ph=(S.time%CFG.dayLen)/CFG.dayLen,cc=Math.cos(6.2832*ph),d=(cc-0.3)/0.7;   // nuit ≈ 19 h – 5 h (horloge HUD = phase × 24 h)
  return d<=0?0:d>=1?1:d*d*(3-2*d);
}

// --- boucle de rendu ---
function drawBuildPreview(k,t){
  if(!(S.build&&S.build.stops.length>1))return;
  var c=ctx,q;
  c.setTransform(dpr*k,0,0,dpr*k,dpr*vTX,dpr*vTY);
  c.lineCap='round';c.lineJoin='round';
  c.strokeStyle='rgba(28,38,52,.25)';c.lineWidth=7.5;c.setLineDash([]);
  c.beginPath();
  var legs=[];
  for(q=0;q<S.build.stops.length-1;q++){var g=makeLeg(S.build.stops[q],S.build.stops[q+1],S.build.mode);legs.push(g);g.pts.forEach(function(p,i){i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y)})}
  c.stroke();
  c.strokeStyle=S.build.color;c.lineWidth=5;c.setLineDash([10,8]);c.lineDashOffset=rmotion?0:-t*14;
  c.beginPath();legs.forEach(function(g){g.pts.forEach(function(p,i){i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y)})});c.stroke();
  c.setLineDash([]);c.lineDashOffset=0;
}
function drawLive(k,t){
  var i,l,c=ctx;
  c.setTransform(dpr*k,0,0,dpr*k,dpr*vTX,dpr*vTY);c.lineCap='round';c.lineJoin='round';
  for(i=0;i<S.lines.length;i++){
    l=S.lines[i];
    if(isAnimating(l)){var p=Math.min(1,(nowS-l._born)/1.1);p=1-Math.pow(1-p,3);c.globalAlpha=1;strokeLine(c,l,p,true);strokeLine(c,l,p,false);c.globalAlpha=1}
  }
  // flux animé sur la ligne sélectionnée
  if(selL&&fxOn()){
    linePath(c,selL,1);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.8;c.setLineDash([2,12]);c.lineDashOffset=-t*20;c.stroke();c.setLineDash([]);c.lineDashOffset=0;
  }
}
function drawFx(k,dt){
  var i,c=ctx,p;
  c.setTransform(dpr,0,0,dpr,0,0);
  for(i=pings.length-1;i>=0;i--){
    p=pings[i];p.t+=dt;if(p.t>1.6){pings.splice(i,1);continue}
    var f=p.t/1.6;c.strokeStyle='rgba(224,161,0,'+(0.7*(1-f)).toFixed(2)+')';c.lineWidth=2.5;
    c.beginPath();c.arc(p.x*k+vTX,p.y*k+vTY,(12+f*40)*Math.max(1,0.75/k)*k,0,6.2832);c.stroke();
    if(f>0.25){var g=f-0.25;c.beginPath();c.arc(p.x*k+vTX,p.y*k+vTY,(12+g*40)*Math.max(1,0.75/k)*k,0,6.2832);c.stroke()}
  }
  if(pops.length){
    c.font='800 12.5px '+FONT;c.textAlign='center';c.lineJoin='round';
    for(i=pops.length-1;i>=0;i--){
      p=pops[i];p.t+=dt;if(p.t>1.25){pops.splice(i,1);continue}
      var a=p.t<0.15?p.t/0.15:Math.max(0,1-(p.t-0.7)/0.55),sx=p.x*k+vTX,sy=p.y*k+vTY-14-p.t*30,txt='+'+Math.round(p.v)+' €';
      c.globalAlpha=Math.max(0,Math.min(1,a));c.lineWidth=3.2;c.strokeStyle='rgba(255,255,255,.95)';c.strokeText(txt,sx,sy);
      c.fillStyle=p.kind?'#9a6b00':'#16844a';c.fillText(txt,sx,sy);
    }
    c.globalAlpha=1;
  }
}
function draw(){
  if(cw<1||ch<1)return;
  clampView();
  var tStart=performance.now(),i,j,k=scale*view.z;
  PR=GFX.prof||null;prT=tStart;nowS=tStart/1000;var dt=fxLast?Math.min(0.1,nowS-fxLast):0.016;fxLast=nowS;fxDt=dt;
  // nouvelles lignes : animation d'ouverture (sauf à la reprise d'une partie)
  if(seenS!==S){seenS=S;nInfoVer=-2;S.lines.forEach(function(l){l._born=-1})}
  curHash=nodeHash();animSig=0;
  for(i=0;i<S.lines.length;i++){var ln=S.lines[i];if(ln._born===undefined)ln._born=fxOn()?nowS:-1;if(isAnimating(ln)){if(fxOn())animSig+=ln.id;else ln._born=-1}}
  selL=S.sel?lineById(S.sel):null;
  darkF=darkness();trainMode_=!!(S.build&&S.build.mode==='train');
  vK=dpr*k;vTX=ox+view.px;vTY=oy+view.py;K_=dpr*k;
  // couche statique : rendu seulement si nécessaire
  if(lV.z!==view.z||lV.px!==view.px||lV.py!==view.py){lV.z=view.z;lV.px=view.px;lV.py=view.py;tVC=nowS}
  baseDirtyFrame=false;
  var vMatch=bV.z===view.z&&bV.px===view.px&&bV.py===view.py;
  // simple glissement resté dans la marge déjà dessinée (20 % autour de l'écran) : pas de redessin complet, seulement une copie décalée
  var inMargin=bV.z===view.z&&bG.mx>0&&Math.abs(view.px-bV.px)<bG.mx*0.75&&Math.abs(view.py-bV.py)<bG.my*0.75;
  if(!baseKeyOK()||(!vMatch&&!inMargin&&nowS-tVC>0.14))renderBase();
  pf('base');
  var r=k/bG.k,cvW=cv.width,cvH=cv.height;
  if(Math.abs(r-1)<1e-9&&bG.cdpr===dpr){
    // simple déplacement : copie 1:1 alignée sur les pixels (rapide, nette)
    var spx=Math.round((bG.tx+bG.mx-vTX)*dpr),spy=Math.round((bG.ty+bG.my-vTY)*dpr),
        x0=Math.max(0,spx),y0=Math.max(0,spy),x1=Math.min(bc.width,spx+cvW),y1=Math.min(bc.height,spy+cvH);
    ctx.setTransform(1,0,0,1,0,0);
    if(x0>0+spx||y0>0+spy||x1<spx+cvW||y1<spy+cvH){ctx.fillStyle='#ece7da';ctx.fillRect(0,0,cvW,cvH)}
    if(x1>x0&&y1>y0)ctx.drawImage(bc,x0,y0,x1-x0,y1-y0,x0-spx,y0-spy,x1-x0,y1-y0);
  }else{
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.fillStyle='#ece7da';ctx.fillRect(0,0,cw,ch);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(bc,vTX-(bG.tx+bG.mx)*r,vTY-(bG.ty+bG.my)*r,bG.cssW*r,bG.cssH*r);
    ctx.imageSmoothingEnabled=true;
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  pf('blit');if(nInfoVer!==netVersion||nInfo.length!==nodes.length)refreshNodeInfo();
  if(darkF>0.02){ctx.fillStyle='rgba(18,32,82,'+(0.2*darkF).toFixed(3)+')';ctx.fillRect(0,0,cw,ch)}
  var t=nowS,ns=Math.max(0.5,Math.min(1.4,Math.pow(0.8/k,0.45)));
  if(GFX.traffic&&gfxLevel>=2)drawCars(k,dt);
  if(UI.pot&&UI.pot.on)drawHeat(k);
  drawZones(k);drawLinkGoal(k,t);
  pf('night+cars');drawBuildPreview(k,t);
  drawLive(k,t);pf('live');
  // stations
  var bs=S.build?S.build.stops:null;
  for(i=0;i<nodes.length;i++){var nd=nodes[i];if(offScr(nd,k)||nodeHidden(nd))continue;drawStation(nd,nInfo[i],ns,bs?bs.indexOf(i)>=0:false,bs?bs.indexOf(i):-1,t,k)}
  pf('stations');
  // taxis
  for(i=0;i<S.taxis.length;i++){
    var tx=S.taxis[i],px,py,pa;
    if(tx.state==='idle'||!tx.leg){var nn=nodes[tx.node];px=nn.x-14+(i%4)*3;py=nn.y+9+Math.floor(i/4)*5;pa=tx._a===undefined?tx.ang:tx._a}
    else{sampleF(tx.leg,Math.min(tx.d,tx.leg.len));px=sx_;py=sy_;if(tx._a===undefined)tx._a=sang;tx._a=angLerp(tx._a,sang,Math.min(1,dt*11));pa=tx._a;tx.ang=pa}
    drawSpriteVeh(tx,'taxi',px,py,pa,'#f7c325',0,tx.state!=='idle'&&tx.phase===1,0,false);
  }
  pf('taxis');
  // véhicules
  var fulls=null;
  for(i=0;i<S.lines.length;i++){
    var l=S.lines[i];
    for(j=0;j<l.buses.length;j++){
      var b=l.buses[j],vt=VT[b.type],leg=l.legs[b.k];
      sampleF(leg,b.dir>0?b.d:leg.len-b.d);
      var X=sx_,Y=sy_,A=sang,sg=sseg;
      if(leg.ids.length>1){laneF(leg.ids[sg-1],leg.ids[sg],l.id)}else{lx=0;ly=0}
      var ta=b.dir>0?A:A+Math.PI;
      if(b._a===undefined)b._a=ta;b._a=angLerp(b._a,ta,Math.min(1,dt*(b.dwell>0?3:12)));
      var lf=b.load.length/vt.cap,full=b.load.length>=vt.cap;
      drawSpriteVeh(b,b.type,X+lx,Y+ly,b._a,l.color,lf,false,b.dwell,full);
      if(full&&gfxLevel>=1){(fulls=fulls||[]).push(X+lx,Y+ly)}
    }
  }
  if(fulls){
    var pulse=rmotion?1:0.75+0.25*Math.sin(t*8);
    for(i=0;i<fulls.length;i+=2){
      ctx.setTransform(dpr,0,0,dpr,0,0);
      var fx2=fulls[i]*k+vTX,fy2=fulls[i+1]*k+vTY-13;
      ctx.beginPath();ctx.arc(fx2,fy2,3.6*pulse+0.6,0,6.2832);ctx.fillStyle='#e5383b';ctx.fill();ctx.lineWidth=1.2;ctx.strokeStyle='#fff';ctx.stroke();
    }
  }
  pf('veh');
  // files d'attente puis étiquettes
  for(i=0;i<nodes.length;i++)if(!offScr(nodes[i],k)&&!nodeHidden(nodes[i]))drawQueue(nodes[i],ns,k);
  pf('queues');drawLabels(k,ns,dt);pf('labels');
  if(pops.length||pings.length)drawFx(k,dt);
  ctx.setTransform(dpr,0,0,dpr,0,0);
  perfTick(performance.now()-tStart,!baseDirtyFrame);
}

// ---------- interface ----------
var SVG={
  bus:'<rect x="4" y="3" width="16" height="15" rx="3"/><path d="M4 11h16M7.5 21v-3M16.5 21v-3"/><circle cx="8" cy="14.5" r=".9" fill="currentColor"/><circle cx="16" cy="14.5" r=".9" fill="currentColor"/>',
  tram:'<rect x="5" y="5" width="14" height="13" rx="3"/><path d="M5 12h14M9 21l1.5-3M15 21l-1.5-3M12 5V2.5M8 2.5h8"/><circle cx="9" cy="15" r=".9" fill="currentColor"/><circle cx="15" cy="15" r=".9" fill="currentColor"/>',
  metro:'<circle cx="12" cy="12" r="9.5"/><path d="M7 16.5V8l5 5.5L17 8v8.5"/>',
  train:'<rect x="5" y="3" width="14" height="15" rx="4"/><path d="M5 11h14M8 21l2-3M16 21l-2-3"/><circle cx="9" cy="14.5" r=".9" fill="currentColor"/><circle cx="15" cy="14.5" r=".9" fill="currentColor"/>',
  taxi:'<path d="M5 16.5v-4l1.8-5h10.4L19 12.5v4M3.5 16.5h17M10 7.5V5h4v2.5"/><circle cx="7.5" cy="17" r="1.7"/><circle cx="16.5" cy="17" r="1.7"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  minus:'<path d="M5 12h14"/>',
  route:'<circle cx="6" cy="6" r="2.2"/><circle cx="18" cy="18" r="2.2"/><path d="M8.2 6H14a3.5 3.5 0 0 1 0 7H10a3.5 3.5 0 0 0 0 7h5.8"/>',
  menu:'<path d="M4 7h16M4 12h16M4 17h16"/>',
  pause:'<path d="M9 5v14M15 5v14" stroke-width="3"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  close:'<path d="M6 6l12 12M18 6 6 18"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
  back:'<path d="M15 5l-7 7 7 7"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  star:'<path d="M12 2.8l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.7 6.1 20.8l1.2-6.5L2.5 9.7l6.6-.9z"/>',
  trophy:'<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4.5a3.5 3.5 0 0 0 3.7 4M16 6h3.5a3.5 3.5 0 0 1-3.7 4M12 14v4M8.5 20h7"/>',
  party:'<path d="M4 20l4-11 7 7zM13 4v2M18 6l-1.5 1.5M20 11h-2M15.5 9.5l-1-1"/>',
  info:'<circle cx="12" cy="12" r="9.5"/><path d="M12 11v6M12 7.5v.2"/>',
  help:'<circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.3a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.9M12 17v.2"/>',
  users:'<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M16 5.5a3 3 0 0 1 0 6M18.5 14.5c1.6.8 2.5 2.6 2.5 5.5"/>',
  euro:'<path d="M17.5 6.5A7 7 0 1 0 17.5 17.5M4 10.5h10M4 13.5h10"/>',
  target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/>',
  vol:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
  mute:'<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5"/>',
  wind:'<path d="M3 9h11a3 3 0 1 0-3-3M3 15h15a3 3 0 1 1-3 3M3 12h7"/>',
  city:'<path d="M3 21h18M5 21V9l5-3v15M10 21V4l9 4v13M13 11h3M13 15h3"/>',
  bulb:'<path d="M9 17.5h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V17h5v-1.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/>',
  alert:'<path d="M12 3l10 18H2zM12 10v5M12 17.8v.2"/>',
  zoomin:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5M11 8.5v5M8.5 11h5"/>',
  zoomout:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5M8.5 11h5"/>',
  center:'<circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  clock:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6.5V12l3.5 2"/>',
  pin:'<path d="M12 21s7-6 7-11.2A7 7 0 0 0 5 9.8C5 15 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>',
  logo:'<rect x="3" y="5" width="18" height="12" rx="3.5"/><path d="M3 11h18M7 20l1.5-3M17 20l-1.5-3"/><circle cx="7.5" cy="14" r="1" fill="currentColor"/><circle cx="16.5" cy="14" r="1" fill="currentColor"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  moon:'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>',
  up:'<path d="M12 20V5M6 11l6-6 6 6"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 2.5l1.6 2.4 2.8-.6.9 2.7 2.7.9-.6 2.8 2.1 1.9-2.1 1.9.6 2.8-2.7.9-.9 2.7-2.8-.6L12 21.5l-1.6-2.4-2.8.6-.9-2.7-2.7-.9.6-2.8L2.5 12l2.1-1.9-.6-2.8 2.7-.9.9-2.7 2.8.6z"/>',
  filter:'<path d="M3.5 4.5h17l-6.5 8v6.5l-4 2v-8.5z"/>',
  checklist:'<path d="M3.5 6l1.7 1.7L8 4.5M3.5 12l1.7 1.7L8 10.5M3.5 18l1.7 1.7L8 16.5M11.5 6.5h9M11.5 12.5h9M11.5 18.5h9"/>',
  flask:'<path d="M9 3h6M10 3v6l-5.2 9.2A2 2 0 0 0 6.5 21h11a2 2 0 0 0 1.7-2.8L14 9V3M7.5 15h9"/>',
  dollar:'<path d="M17.5 6.6A7 7 0 1 0 17.5 17.4M4.5 10.2h9M4.5 13.8h9"/>',
  bag:'<path d="M5 8h14l1 12H4zM8.5 8V6.5a3.5 3.5 0 0 1 7 0V8"/>',
  play:'<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  ff:'<path d="M2.5 5v14l9-7zM12.5 5v14l9-7z" fill="currentColor"/>',
  smile:'<path d="M7.5 13.5c1 2 2.6 3 4.5 3s3.5-1 4.5-3"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="15" cy="9" r=".9" fill="currentColor"/>',
  meh:'<path d="M8 15h8"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="15" cy="9" r=".9" fill="currentColor"/>',
  sad:'<path d="M7.5 16.5c1-2 2.6-3 4.5-3s3.5 1 4.5 3"/><circle cx="9" cy="9" r=".9" fill="currentColor"/><circle cx="15" cy="9" r=".9" fill="currentColor"/>',
  chevd:'<path d="M6 9l6 6 6-6"/>',
  chevu:'<path d="M6 15l6-6 6 6"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  chevr:'<path d="M9 5l7 7-7 7"/>',
  chevl:'<path d="M15 5l-7 7 7 7"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l5 5"/>',
  sort:'<path d="M4 7h10M4 12h7M4 17h4M17 6v12M14 15l3 3 3-3"/>',
  wallet:'<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3M4 7.5V18a2 2 0 0 0 2 2h14V8H6.5A2.5 2.5 0 0 1 4 7.5z"/><circle cx="16.5" cy="14" r="1.2" fill="currentColor"/>',
  ticket:'<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z"/><path d="M14 7v10" stroke-dasharray="2 2"/>',
  bank:'<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
  gauge:'<path d="M4 17a8.5 8.5 0 1 1 16 0"/><path d="M12 13l4-4"/>',
  pie:'<circle cx="12" cy="12" r="9"/><path d="M12 12V3M12 12l6.5 6.5"/>',
  seat:'<path d="M8 4v9h8l2 6M8 13l-1 7M6 20h4"/>',
  fuel:'<path d="M5 20V5a1 1 0 0 1 1-1h7a1 1 0 0 1 1 1v15M3.5 20h12M14 9h2.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 0 3 0V9l-2.5-2.5M7 8h4"/>',
  depot:'<path d="M4 20V10l8-5 8 5v10M4 20h16M8 20v-6h8v6"/>',
  compass:'<circle cx="12" cy="12" r="9.5"/><path d="M12 5.5l2.4 6.5H9.6z" fill="#e5483d" stroke="none"/><path d="M12 18.5l-2.4-6.5h4.8z" fill="currentColor" stroke="none" opacity=".75"/>',
  medal:'<circle cx="12" cy="15" r="5.5"/><path d="M8.5 10.5L6.5 3h4l1.5 4 1.5-4h4l-2 7.5"/>',
  bolt:'<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>',
  snow:'<path d="M12 2.5v19M3.8 7.25l16.4 9.5M20.2 7.25L3.8 16.75M9.2 3.8L12 6l2.8-2.2M9.2 20.2L12 18l2.8 2.2"/>',
  music:'<path d="M9 18V5.5l11-2V16"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  cone:'<path d="M9.6 3h4.8l4.9 17H4.7z"/><path d="M3 21h18M7.7 10h8.6M6.3 15h11.4"/>',
  flag:'<path d="M5.5 21.5V3.5M5.5 4h12l-2.5 4.5L17.5 13h-12"/>',
  flame:'<path d="M12 22c4 0 7-2.8 7-7 0-3.4-2.3-5.9-3.8-7.9-.5 1.9-1.5 2.9-3 2.9 0-3-1-5.5-3.5-8 .3 3-1.4 5.2-2.6 7A8 8 0 0 0 5 15c0 4.2 3 7 7 7z"/>',
  gift:'<rect x="3.5" y="8" width="17" height="4.5" rx="1"/><path d="M5 12.5V20.5h14v-8M12 8v12.5M12 8c-1.5-3.5-5.5-4.5-6-2s3 2 6 2zM12 8c1.5-3.5 5.5-4.5 6-2s-3 2-6 2z"/>',
  tree:'<path d="M12 2.5l4.5 6h-2.5l4 5.5h-2.5l4 5.5H4.5l4-5.5H6l4-5.5H7.5z"/><path d="M12 19.5v2.5"/>',
  share:'<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="M8.2 10.8l7.6-4.1M8.2 13.2l7.6 4.1"/>'
};
var FILLED={star:1,play:1,ff:1};
function ic(n){return '<span class="ic'+(FILLED[n]?' fill':'')+'" aria-hidden="true"><svg viewBox="0 0 24 24">'+(SVG[n]||'')+'</svg></span>'}
function icEl(n){var s=document.createElement('span');s.className='ic'+(FILLED[n]?' fill':'');s.setAttribute('aria-hidden','true');s.innerHTML='<svg viewBox="0 0 24 24">'+(SVG[n]||'')+'</svg>';return s}
var MODE_COL={bus:'#2e86ab',tram:'#17a398',metro:'#8e5ea2',train:'#c0562a',taxi:'#d9a400'};
var MODE_DESC={bus:'Souple et économique : tous les quartiers.',tram:'Rapide et capacitaire, suit les routes.',metro:'Direct sous terre : les gros flux du centre.',train:'Pôles d\u2019affaires seulement, très gros volumes.'};
var TIPS=[
  'Relie tes lignes entre elles : une correspondance augmente la demande autour de l\u2019arrêt.',
  'Un nombre rouge sur un quartier = file d\u2019attente longue. Ajoute un véhicule sur la ligne qui le dessert.',
  'Les taxis prennent les passagers des quartiers sans ligne, et ceux qui attendent trop longtemps.',
  'Si une ligne perd de l\u2019argent, retire un véhicule : tu récupères la moitié du prix.',
  'Le tarif (Menu › Bilan) : plus cher = plus de recettes par trajet, mais moins de passagers.',
  'Les événements (Soldes, Salon…) font tripler l\u2019affluence d\u2019un quartier : desserve-le vite !',
  'Le métro est direct et rapide ; le tram suit les routes. Combine-les avec des bus pour mailler la ville.',
  'Pince avec deux doigts pour zoomer, glisse pour déplacer. Le bouton cible recentre la carte.',
  'La satisfaction baisse quand les passagers attendent trop. Garde-la au-dessus de 75 %.',
  'Le train ne relie que les pôles d\u2019affaires : cher, mais énorme capacité.'
];
var UI={sheet:null,q:-1,from:-1,menuTab:'bilan',arm:null,sig:'',tut:-1,dayT:0,prevSpeed:1,tip:0,lastToast:'',lastToastT:0,sigT:0,hudC:{},focusBack:null};
var armT=0,dayCardT=0;
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=tr(txt);return e}
function clear(e){e.innerHTML=''}
function isSide(){try{return window.matchMedia('(min-aspect-ratio:1/1) and (min-width:640px)').matches}catch(e){return false}}
function fk(n){var a=Math.abs(n);return a>=1000?nfmt(Math.round(n/100)/10,{maximumFractionDigits:1})+' k€':fmt(n)}
function lcm(x){return LANG==='de'?x:x.toLowerCase()}
function modeLabel(m){return tr(MODES[m].name)}
// chaque réseau a sa propre numérotation : Bus 1, Bus 2, Tram 1, Métro 1, Train 1…
function lineNo(l){var n=0;for(var i=0;i<S.lines.length;i++){if(S.lines[i].mode===l.mode)n++;if(S.lines[i]===l)return n}return n}
var MCODE={bus:'',tram:'T',metro:'M',train:'R'};
function lineCode(l){return (MCODE[l.mode]||'')+lineNo(l)}
function lineLabel(l){return tr(MODES[l.mode].name)+' '+lineNo(l)}
var MODE_ORDER=['bus','tram','metro','train'];
var NETN={bus:'Réseau de bus',tram:'Réseau de tram',metro:'Réseau de métro',train:'Réseau ferré'};
function lineProfit(l){return lineEarly(l)?0:Math.round(l.revPrev||0)-l.wPrev-l.mPrev}
function mbtn(label,icn,cls,fn,aria){
  var b=el('button','btn '+(cls||''));b.type='button';
  if(icn)b.appendChild(icEl(icn));
  if(label!==''&&label!==null)b.appendChild(el('span','',label));
  if(aria)b.setAttribute('aria-label',tr(aria));
  if(fn)b.onclick=function(e){fn(e)};
  return b;
}
function setDisabled(b,dis){if(dis)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
function dots(n,max){var s=el('span','spd');s.setAttribute('aria-label',_t('Vitesse {n} sur {m}',{n:n,m:max}));s.style.display='inline-flex';s.style.gap='2px';for(var i=0;i<max;i++){var d=el('i');d.style.cssText='display:inline-block;width:6px;height:10px;border-radius:2px;background:'+(i<n?'var(--ink)':'#d7d1c2');s.appendChild(d)}return s}
function pill(txt,cls,icn){var p=el('span','pill '+(cls||''));if(icn)p.appendChild(icEl(icn));p.appendChild(document.createTextNode(tr(txt)));return p}
function mtile(m,size){var t=el('span','mtile');t.style.background=MODE_COL[m]||'#555';if(size){t.style.width=size+'px';t.style.height=size+'px'}t.appendChild(icEl(m));return t}
function servedCount(){return nodes.filter(function(n){return n.served}).length}

// --- notifications empilables ---
function toast(msg,kind){
  msg=tr(String(msg));var icn='info',m=msg.match(/^\s*(\u{1F3C6}|\u{1F389})/u);
  if(m){icn=m[1]==='\u{1F3C6}'?'trophy':'party'}else if(kind==='bad')icn='alert';else if(kind==='good')icn='check';
  msg=msg.replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F\u200D]/gu,'').replace(/^\s+/,'');
  var now=Date.now();if(msg===UI.lastToast&&now-UI.lastToastT<1500)return;UI.lastToast=msg;UI.lastToastT=now;
  var box=$('#toasts'),t=el('div','toast '+(kind||''));t.appendChild(icEl(icn));t.appendChild(el('span','',msg));
  box.appendChild(t);
  // sur téléphone, une seule notification à la fois pour ne pas masquer la carte
  while(box.children.length>(isSide()?2:1))box.removeChild(box.firstChild);
  setTimeout(function(){t.classList.add('out');setTimeout(function(){try{t.remove()}catch(e){}},320)},3400);
}
function clearToasts(){clear($('#toasts'))}
function err(msg){SFX.error();toast(msg,'bad')}

// --- carte « fin de journée » (non bloquante) ---
function dayCard(day,rev,wage,keep){
  var c=$('#daycard'),prof=rev-wage;clear(c);
  var h=el('div','dh');h.appendChild(icEl('clock'));h.appendChild(el('span','',_t('Jour {d} terminé',{d:day})));
  h.appendChild(pill(sgn(prof),prof>=0?'good':'bad'));
  var x=mbtn('','close','ghost sm x',function(){hideDayCard()},'Fermer le résumé');x.style.minWidth='44px';x.style.padding='0';h.appendChild(x);
  c.appendChild(h);
  var g=el('div','dg');
  [['Recettes',fmt(rev)],['Dépenses','−'+fmt(wage)],['Bénéfice',sgn(prof)]].forEach(function(r,i){var d=el('div','',r[0]);var b=el('b',i===2?(prof>=0?'pos':'neg'):'',r[1]);d.appendChild(b);g.appendChild(d)});
  c.appendChild(g);
  var worst=nodes.filter(function(n){return n.q.length>0}).sort(function(a,b){return b.q.length-a.q.length}).slice(0,3);
  var q=el('div','dq');
  if(worst.length){q.appendChild(document.createTextNode(tr('Files les plus longues : ')));worst.forEach(function(n,i){if(i)q.appendChild(document.createTextNode(' · '));var b=el('b','',n.name+' '+n.q.length);q.appendChild(b)})}
  else q.textContent=tr('Aucune file d\u2019attente. Beau travail !');
  c.appendChild(q);
  if(PROG.tips!==false&&day<=4){c.appendChild(el('div','tip',_t('Astuce : {t}',{t:tr(TIPS[UI.tip%TIPS.length])})));UI.tip++}
  UI.dc=true;c.classList.add('show');clearTimeout(dayCardT);if(!keep)dayCardT=setTimeout(hideDayCard,day<=4?8000:5000);
}
function hideDayCard(){UI.dc=false;clearTimeout(dayCardT);$('#daycard').classList.remove('show')}

// --- fenêtres (accueil, victoire, défaite) ---
function showOverlay(t,p,b,fn,b2,fn2){
  var c=$('#ovBody');clear(c);c.appendChild(el('h2','',t));c.appendChild(el('p','',p));
  var col=el('div','col');
  var btn=mbtn(b,null,'pri',function(){unlockAudio();fn()});col.appendChild(btn);
  if(b2)col.appendChild(mbtn(b2,null,'',fn2));
  c.appendChild(col);openOv();
}
function openOv(){
  UI.ov=true;$('#overlay').classList.add('show');if(S)S.ovl=true;
  UI.focusBack=document.activeElement;
  var f=$('#ovBody').querySelector('button');if(f)try{f.focus({preventScroll:true})}catch(e){}
}
function hideOverlay(){UI.ov=false;$('#overlay').classList.remove('show');if(S)S.ovl=false}
var MENTION=['','Mention bien','Mention très bien','Mention excellence'];
function starsEl(n,big){var s=el(big?'div':'span',big?'bigstars':'stars');n=n|0;if(n>0){s.classList.add('mention','m'+n);s.appendChild(icEl('medal'));s.appendChild(document.createTextNode(tr(MENTION[Math.min(3,n)])))}return s}
function stars(id){return PROG.stars[id]||0}
function statGrid(rows){var g=el('div','stg');rows.forEach(function(r){var d=el('div');d.appendChild(el('small','',r[0]));d.appendChild(el('b',r[2]||'',r[1]));g.appendChild(d)});return g}
function showWin(st,next){
  var c=$('#ovBody');clear(c);
  var hero=el('div','hero win');var lg=el('div','logo');lg.appendChild(icEl('trophy'));hero.appendChild(lg);
  hero.appendChild(el('h2','','Plan de mobilité réalisé !'));
  hero.appendChild(el('p','',_t('{c} est entièrement desservie, en {d} jour{d#|s}.',{c:CITY.name,d:S.day})));
  hero.appendChild(starsEl(st,true));
  hero.appendChild(el('p','note',st<3?_t('Mention excellence en {d} jours ou moins.',{d:CITY.par}):'Mention excellence : performance parfaite !'));
  hero.appendChild(statGrid([['Passagers',nfmt(S.served)],['Lignes',String(S.lines.length)],['Taxis',String(S.taxis.length)],['Satisfaction',Math.round(S.sat*100)+' %']]));

  c.appendChild(hero);
  var col=el('div','col');
  col.appendChild(mbtn(next?_t('Aller à {c}',{c:next.name}):'Continuer','','pri',function(){unlockAudio();hideOverlay();if(next)startCity(next.id)}));
  if(next)col.appendChild(mbtn('Continuer ici','','',function(){hideOverlay()}));
  col.appendChild(mbtn('Choisir une ville','city','',function(){hideOverlay();openHome()}));
  c.appendChild(col);openOv();
}
function showLose(){
  var c=$('#ovBody');clear(c);
  var hero=el('div','hero lose');var lg=el('div','logo');lg.appendChild(icEl('alert'));hero.appendChild(lg);
  hero.appendChild(el('h2','','Faillite'));
  hero.appendChild(el('p','',_t('Ta compagnie n\u2019a plus un sou à {c}. Les salaires ont dépassé les recettes.',{c:CITY.name})));
  hero.appendChild(statGrid([['Jours tenus',String(S.day)],['Passagers',nfmt(S.served)],['Lignes ouvertes',String(S.lines.length)],['Passagers perdus',nfmt(S.lost)]]));
  hero.appendChild(el('p','note','Conseil : ne multiplie pas les véhicules avant que la ligne ne soit rentable.'));
  c.appendChild(hero);
  var col=el('div','col');
  col.appendChild(mbtn(_t('Rejouer {c}',{c:CITY.name}),'','pri',function(){unlockAudio();clearToasts();newGame();hideOverlay()}));
  col.appendChild(mbtn('Choisir une ville','city','',function(){hideOverlay();UI.menuTab='villes';openMenu()}));
  c.appendChild(col);openOv();
}
function savedInfo(id,sb){
  try{var j=localStorage.getItem('tm4-'+id+(sb?'-sb':''));if(!j)return null;var o=JSON.parse(j);if(!o||typeof o!=='object')return null;if((o.d|0)<=1&&!(Array.isArray(o.lines)&&o.lines.length)&&!(Array.isArray(o.taxis)&&o.taxis.length))return null;return{day:o.d|0,money:+o.m||0}}catch(e){return null}
}
function openHome(v){
  UI.home=true;UI.hv=v||'main';S.ovl=true;var h=$('#home');h.classList.add('show');showHome();
  var f=h.querySelector('.hcont')||h.querySelector('.hhead button')||h.querySelector('button');if(f)try{f.focus({preventScroll:true})}catch(e){}
}
function closeHome(){UI.home=false;var h=$('#home');if(h)h.classList.remove('show');if(S&&!UI.ov)S.ovl=false}
function setLang(l){
  if(LANGS.indexOf(l)<0)return;LANG=l;PROG.lang=l;saveProg();setDocLang();
  applyStatic();UI.hudC={};NF={};
  if(UI.home)showHome();
  if(S.modal&&typeof renderMenu==='function')renderMenu();
  refreshUI();if(UI.card==='obj')renderObj();if(UI.pot&&UI.pot.on)renderPot();
  if(UI.tut>=0&&$('#coach').classList.contains('show'))tutStep();
}
function applyStatic(){
  document.querySelectorAll('[data-i18n]').forEach(function(e){e.textContent=tr(e.getAttribute('data-i18n'))});
  document.querySelectorAll('[data-i18n-aria]').forEach(function(e){e.setAttribute('aria-label',tr(e.getAttribute('data-i18n-aria')))});
  document.querySelectorAll('[data-i18n-title]').forEach(function(e){e.setAttribute('title',tr(e.getAttribute('data-i18n-title')))});
  document.title=tr('Urbanis · gestion de transports');
}
function langRow(){
  var r=el('div','hlang');r.setAttribute('role','group');r.setAttribute('aria-label',tr('Langue'));
  LANGS.forEach(function(l){var b=el('button','hl2'+(l===LANG?' on':''),LNAME[l]);b.type='button';b.lang=l;b.setAttribute('aria-pressed',l===LANG?'true':'false');b.onclick=function(){SFX.click();setLang(l)};r.appendChild(b)});
  return r;
}
function hdiff(i){return Math.max(1,Math.min(5,i+1))}
var DIFFN=['Débutant','Facile','Moyen','Difficile','Expert'];
function cityPreview(c){
  var NS='http://www.w3.org/2000/svg',s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 120 84');s.setAttribute('aria-hidden','true');s.setAttribute('class','cprev');
  var ns=c.nodes||[];if(!ns.length)return s;var la0=ns.reduce(function(a,n){return a+n[1]},0)/ns.length,kx=Math.cos(la0*Math.PI/180);
  var xs=ns.map(function(n){return n[2]*kx}),ys=ns.map(function(n){return -n[1]}),x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys),
      sc=Math.min(104/((x1-x0)||1),68/((y1-y0)||1)),ox2=(120-(x1-x0)*sc)/2,oy2=(84-(y1-y0)*sc)/2;
  function P(la,lo){return [ox2+(lo*kx-x0)*sc,oy2+(-la-y0)*sc]}
  function mk(tag,at){var e=document.createElementNS(NS,tag);for(var k in at)e.setAttribute(k,at[k]);s.appendChild(e);return e}
  (c.water||[]).forEach(function(w){var d=w.pts.map(function(p,i){var q=P(p[0],p[1]);return (i?'L':'M')+q[0].toFixed(1)+' '+q[1].toFixed(1)}).join('');mk('path',{d:d,fill:'none',stroke:'#7fb4d8','stroke-width':4,'stroke-linecap':'round','stroke-linejoin':'round',opacity:.8})});
  ns.forEach(function(n){var q=P(n[1],n[2]),col=(TYPES[n[3]]||{}).col||'#aaa';mk('circle',{cx:q[0].toFixed(1),cy:q[1].toFixed(1),r:(2+(n[4]||1)*1.5).toFixed(1),fill:col,stroke:'#1b2321','stroke-width':1})});
  return s;
}
function homeBack(to,title){
  var h=el('div','hhead');var b=el('button','bigx');b.type='button';b.setAttribute('aria-label',tr('Retour'));b.appendChild(icEl('chevl'));b.onclick=function(){SFX.click();UI.hv=to||'main';showHome()};h.appendChild(b);h.appendChild(el('h2','',title));return h;
}
function toggleRowH(box,label,sub,on,fn){
  var b=el('button','tog');b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',on?'true':'false');
  var tt=el('span','t',label);if(sub)tt.appendChild(el('small','',sub));b.appendChild(tt);b.appendChild(el('span','sw'));b.onclick=fn;box.appendChild(b);
}
function homeCredits(b){
  b.appendChild(homeBack('main','Crédits'));
  var c=el('div','hcred');
  [['Urbanis','Jeu de gestion de transports en commun.'],['Conception et développement','Équipe Urbanis'],['Cartes','Fond de carte © contributeurs OpenStreetMap, licence ODbL (données Overture Maps). Quartiers et réseau simplifiés pour le jeu.'],['Sons et graphismes','Générés dans le jeu, aucune ressource externe.']].forEach(function(r){var d=el('div','cr');d.appendChild(el('b','',r[0]));d.appendChild(el('span','',r[1]));c.appendChild(d)});
  b.appendChild(c);b.appendChild(el('div','hver','Urbanis · v1.9'));
}
function showHome(){
  var b=$('#homeBody');clear(b);var v=UI.hv||'main';
  if(v==='credits')return homeCredits(b);
  if(v==='career')return homeCareer(b);
  b.appendChild(langRow());
  var lg=el('div','hlogo sm');
  lg.innerHTML='<svg viewBox="0 0 300 40" aria-hidden="true"><path d="M8 24H92a10 10 0 0 0 10-10V8h80" fill="none" stroke="#3fb56d" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 34h120l14-14h110" fill="none" stroke="#4aa3e0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="24" r="5" fill="#fff"/><circle cx="182" cy="8" r="5" fill="#fff"/><circle cx="30" cy="34" r="5" fill="#fff"/><circle cx="274" cy="20" r="5" fill="#fff"/></svg>';
  lg.appendChild(el('h1','','Urbanis'));lg.appendChild(el('p','','Réseaux de transports · 5 villes de France'));b.appendChild(lg);
  homeXmas(b);homeDaily(b);homeCareerRow(b);
  // reprendre la dernière partie
  var running=S&&!S.daily&&(S.day>1||S.lines.length||S.taxis.length),inf=running?{day:S.day,money:S.money}:null;
  if(inf){
    var cc=el('button','hcont');cc.type='button';var c1=el('span','hc1');
    c1.appendChild(el('small','','Continuer'));c1.appendChild(el('b','',CITY.name+(S.sandbox?' · '+tr('bac à sable'):'')));
    var m=el('span','hm2'),d=el('span');d.appendChild(icEl('clock'));d.appendChild(document.createTextNode(_t('Jour {d}',{d:inf.day})));m.appendChild(d);
    if(!S.sandbox){var e=el('span');e.appendChild(icEl('euro'));e.appendChild(document.createTextNode(fmt(inf.money)));m.appendChild(e)}
    c1.appendChild(m);cc.appendChild(c1);var ch=icEl('chevr');ch.classList.add('ch');cc.appendChild(ch);
    cc.onclick=function(){unlockAudio();SFX.click();PROG.seen=true;saveProg();closeHome()};b.appendChild(cc);
  }
  b.appendChild(el('h2','hsec','Choisis ta ville'));
  var pick=!!UI.hsb;if(UI.hguide===undefined)UI.hguide=!PROG.seen;
  var g=el('div','hcities2');
  CITIES.forEach(function(c,i){
    var inf2=savedInfo(c.id,pick),cur=!!(running&&c.id===CITY.id&&!!S.sandbox===pick);
    if(cur)inf2={day:S.day,money:S.money};
    var card=el('div','hcity2'),main=el('button','hcm');main.type='button';
    var pv=el('div','hpv2'),src=cityThumb(c,320,150);
    if(src){var im=document.createElement('img');im.src=src;im.alt='';pv.appendChild(im)}else pv.appendChild(cityPreview(c));
    var tag=el('span','hdf2');tag.appendChild(document.createTextNode(tr(DIFFN[hdiff(i)-1])+' '));var dd=el('span','hdd');for(var k=0;k<5;k++)dd.appendChild(el('i',k<hdiff(i)?'f':''));tag.appendChild(dd);pv.appendChild(tag);
    if(!pick&&stars(c.id)){var ms=starsEl(stars(c.id),false);ms.classList.add('hms');pv.appendChild(ms)}
    main.appendChild(pv);
    var r=el('div','hct2');var tl=el('div','htl');tl.appendChild(el('b','',c.name));
    var go=el('span','hgo',inf2?'Reprendre':'Jouer');go.appendChild(icEl('chevr'));tl.appendChild(go);r.appendChild(tl);
    r.appendChild(el('small','',c.sub));
    var mt=el('div','hmeta');
    if(inf2){var a=el('span','hcur');a.appendChild(icEl('clock'));a.appendChild(document.createTextNode(_t('Partie en cours · jour {d}',{d:inf2.day})));mt.appendChild(a)}
    else if(pick)mt.appendChild(el('span','','Sans objectif · construis librement'));
    else{var o=el('span');o.appendChild(icEl('city'));o.appendChild(document.createTextNode(_t('{z} zones à ouvrir',{z:(c.zones||[]).length||1})));mt.appendChild(o);
      if(PROG.best[c.id]){var rb=el('span');rb.appendChild(icEl('trophy'));rb.appendChild(document.createTextNode(_t('Record : {d} j',{d:PROG.best[c.id]})));mt.appendChild(rb)}}
    r.appendChild(mt);main.appendChild(r);
    main.setAttribute('aria-label',c.name+' · '+tr(inf2?'Reprendre':'Jouer'));
    main.onclick=function(){
      unlockAudio();SFX.click();var guide=UI.hguide&&!pick&&!inf2;PROG.seen=true;saveProg();
      if(cur){closeHome();return}
      startCity(c.id,pick,false);if(guide)startTutorial();
    };
    card.appendChild(main);
    if(inf2){
      var armed=UI.harm===c.id+pick,rs=el('button','hrs'+(armed?' arm':''));rs.type='button';rs.appendChild(icEl('refresh'));
      rs.appendChild(document.createTextNode(tr(armed?'Confirmer : effacer la partie en cours ?':'Recommencer à zéro')));
      rs.onclick=function(){SFX.click();if(!armed){UI.harm=c.id+pick;showHome();return}UI.harm=null;var guide=UI.hguide&&!pick;PROG.seen=true;saveProg();startCity(c.id,pick,true);if(guide)startTutorial()};
      card.appendChild(rs);
    }
    g.appendChild(card);
  });
  b.appendChild(g);
  var op=el('div','hopts');
  toggleRowH(op,tr('Guide pas à pas'),tr('Pour une nouvelle partie : te montre comment tracer ta première ligne'),!!UI.hguide,function(){SFX.click();UI.hguide=!UI.hguide;showHome()});
  toggleRowH(op,tr('Bac à sable'),tr('Argent illimité, sans objectif ni faillite · toutes les zones ouvertes'),pick,function(){SFX.click();UI.hsb=!pick;showHome()});
  b.appendChild(op);
  var r4=el('div','hrow4');
  [['Succès','medal',function(){UI.menuTab='scores';UI.achFocus=1;openMenu()}],['Scores','trophy',function(){UI.menuTab='scores';openMenu()}],['Paramètres','gear',function(){UI.menuTab='reglages';openMenu()}],['Crédits','users',function(){UI.hv='credits';showHome()}]].forEach(function(x){var q=el('button');q.type='button';q.appendChild(icEl(x[1]));q.appendChild(el('span','',x[0]));q.onclick=function(){unlockAudio();SFX.click();x[2]()};r4.appendChild(q)});
  b.appendChild(r4);
  b.appendChild(el('div','hver','Urbanis · v1.9'));
}
function showWelcome(){openHome()}

// ---------- défi du jour : interface ----------
var DKIND={noel:'gift',match:'trophy',greve:'alert',neige:'snow',sante:'plus',concert:'music',travaux:'cone',fete:'party',rentree:'users',gare:'train',port:'pin',plage:'sun',salon:'bag',marathon:'flag'};
function startDaily(n){
  var df=dailyDef(n||dailyNo());if(!df)return false;var c=dailyCity(df.s);if(!c)return false;
  if(S&&CITY&&!S.daily)save();
  SB=false;CITY=c;KEY='tm4-daily';scaleMissions();
  S=null;genCity(c);newGame();resetView();dailyInit(df);
  UI.hudC={};closeMenu();hideOverlay();closeHome();uiReset();refreshUI();updateSpeedUI();
  dailyBrief();return true;
}
function dailyRules(s){
  var r=[['users',_t('Départ : {l}',{l:s.f.join(', ')})],['target',_t('Destination : {l}',{l:s.to.join(', ')})],['euro',_t('Budget : {m}',{m:fmt(s.b)})],['clock',_t('Heure de pointe : {a} h – {b} h',{a:s.h,b:(s.h+2)%24})]];
  (s.ban||[]).forEach(function(m){r.push(['alert',_t('{m} indisponible',{m:modeLabel(m)})])});
  if(s.slow&&s.slow<1)r.push(['alert',_t('Bus ralentis : vitesse −{p} %',{p:Math.round((1-s.slow)*100)})]);
  r.push(['alert','Pas de taxis pendant le défi du jour']);
  return r;
}
function dsq(sc){var q=el('span','dsq'),f=Math.round(sc/20);q.setAttribute('aria-hidden','true');for(var i=0;i<5;i++)q.appendChild(el('i',i<f?'f':''));return q}
function xpBar(ci){var w=el('div','xpw'),b=el('div','xpb'),i=el('i');i.style.width=Math.round(Math.max(0,Math.min(1,ci.pct))*100)+'%';b.appendChild(i);w.appendChild(b);
  w.appendChild(el('small','',ci.max?_t('{x} XP · niveau maximal',{x:nfmt(ci.xp)}):_t('{x} / {y} XP',{x:nfmt(ci.xp),y:nfmt(ci.to)})));return w}
function dailyBrief(){
  var D=S&&S.daily;if(!D)return;var s=DAILY[D.i],c=$('#ovBody');clear(c);
  var hero=el('div','hero dly');var lg=el('div','logo');lg.appendChild(icEl(DKIND[s.k]||'bolt'));hero.appendChild(lg);
  hero.appendChild(el('p','sub',_t('Défi n°{n} · {c}',{n:D.n,c:CITY.name})));
  hero.appendChild(el('h2','',s.t));
  hero.appendChild(el('p','dlyd',s.d));
  var ul=el('ul','dlyr');dailyRules(s).forEach(function(r){var li=el('li');li.appendChild(icEl(r[0]));li.appendChild(el('span','',r[1]));ul.appendChild(li)});hero.appendChild(ul);
  if(DAILY[D.i].x){var xr=el('p','dxr');xr.appendChild(icEl('gift'));xr.appendChild(el('span','','Défi de Noël : termine-le pour gagner la livrée « Noël » et le badge « Esprit de Noël ».'));hero.appendChild(xr)}
  hero.appendChild(el('p','note','Trace tes lignes et achète tes véhicules, puis lance l\u2019heure de pointe. Le score compte d\u2019abord les voyageurs arrivés à destination, puis la satisfaction et l\u2019argent restant.'));
  c.appendChild(hero);
  var col=el('div','col');
  col.appendChild(mbtn(D.ph==='build'?'Préparer le réseau':'Reprendre','route','pri',function(){unlockAudio();hideOverlay();refreshUI()}));
  col.appendChild(mbtn('Retour à l\u2019accueil','city','',function(){hideOverlay();openHome()}));
  c.appendChild(col);openOv();
}
function dailyLaunch(){
  unlockAudio();
  if(!S.lines.length){err(tr('Trace au moins une ligne avant de lancer l\u2019heure de pointe'));return}
  if(S.build){err(tr('Valide ou annule la ligne en cours de tracé'));return}
  if(dailyGo()){SFX.click();toast(tr('C\u2019est parti : l\u2019heure de pointe commence !'),'good');updateSpeedUI();refreshUI()}
}
// barre du défi (préparation : bouton de lancement ; pointe : flux servi et temps restant)
function dailyBar(){
  var b=$('#dlybar');if(!b)return;var D=S&&S.daily;
  if(!D||D.ph==='done'){if(b.dataset.v){b.dataset.v='';clear(b);b.classList.remove('show');dailyRefit()}return}
  var s=DAILY[D.i];
  if(D.ph==='build'){
    if(b.dataset.v!=='b'+D.n+LANG){b.dataset.v='b'+D.n+LANG;clear(b);
      var t=el('button','dbt');t.type='button';t.appendChild(icEl(DKIND[s.k]||'bolt'));var tx=el('span','dtx');tx.appendChild(el('b','',_t('Défi n°{n} · préparation',{n:D.n})));tx.appendChild(el('small','',s.t));t.appendChild(tx);
      t.setAttribute('aria-label',tr('Revoir le défi'));t.onclick=function(){SFX.click();dailyBrief()};b.appendChild(t);
      b.appendChild(mbtn('Lancer la pointe','play','pri sm dgo',dailyLaunch,'Lancer l\u2019heure de pointe'));
    }
  }else{
    var e=Math.min(1,(S.time-D.t0)/DLY.dur),pc=D.gen?Math.round(100*D.ok/D.gen):0,key='r'+D.n+LANG;
    if(b.dataset.v!==key){b.dataset.v=key;clear(b);
      var h=el('div','drun');var l1=el('div','dl1');l1.appendChild(icEl(DKIND[s.k]||'bolt'));l1.appendChild(el('b','dpc'));l1.appendChild(el('span','dcnt'));h.appendChild(l1);
      var bar=el('div','dpb');bar.appendChild(el('i'));h.appendChild(bar);b.appendChild(h);b.setAttribute('aria-label',tr('Heure de pointe en cours'))}
    var pcs=_t('Flux servi : {p} %',{p:pc}),cnt=_t('{a} / {b} voyageurs',{a:D.ok,b:D.gen}),q=b.querySelector('.dpc');
    if(q.textContent!==pcs)q.textContent=pcs;q=b.querySelector('.dcnt');if(q.textContent!==cnt)q.textContent=cnt;
    var w=(e*100).toFixed(1)+'%',bi=b.querySelector('.dpb i');if(bi.style.width!==w)bi.style.width=w;
  }
  if(!b.classList.contains('show')){b.classList.add('show');dailyRefit()}
}
function dailyRefit(){fit();if(!UI.moved){UI.vt=null;UI.fit=false;resetView()}}
// repères sur la carte : départs du flux (vert) et destinations (rose)
var dmk=[];
function dailyMarks(box,k){
  var D=S.daily,list=D&&D.ph!=='done'&&!S.modal?D.from.map(function(i){return[i,'o']}).concat(D.to.map(function(i){return[i,'d']})):[],i;
  for(i=0;i<list.length;i++){
    var m=dmk[i];if(!m){m=el('div','dlm');box.appendChild(m);dmk[i]=m}
    var cls='dlm '+list[i][1];if(m.className!==cls){m.className=cls;clear(m);m.appendChild(icEl(list[i][1]==='o'?'users':'target'))}
    var n=nodes[list[i][0]],w=0;if(list[i][1]==='o'){n.q.forEach(function(p){if(p.ev)w++})}
    var lb=w?String(w):'';if(m.dataset.w!==lb){m.dataset.w=lb;var sp=m.querySelector('b');if(lb){if(!sp){sp=el('b');m.appendChild(sp)}sp.textContent=lb}else if(sp)sp.remove()}
    m.style.display='';m.style.transform='translate('+(ox+view.px+n.x*k).toFixed(1)+'px,'+(oy+view.py+n.y*k).toFixed(1)+'px)';
  }
  for(;i<dmk.length;i++)dmk[i].style.display='none';
}
function showDailyResult(){
  var D=S&&S.daily;if(!D||!D.res)return;var r=D.res,x=D.rec||{},c=$('#ovBody');clear(c);clearToasts();
  var hero=el('div','hero dly done');
  hero.appendChild(el('p','sub',_t('Défi n°{n} · {c}',{n:D.n,c:CITY.name})));
  hero.appendChild(el('h2','',dailyRate(r.score)));
  var big=el('div','dsc');big.appendChild(el('b','',r.score+' %'));big.appendChild(dsq(r.score));hero.appendChild(big);
  if(!x.first&&x.prev>=0)hero.appendChild(el('p','note',r.score>x.prev?_t('Nouveau record du jour (avant : {p} %)',{p:x.prev}):_t('Ton meilleur score du jour reste {p} %',{p:x.best})));
  hero.appendChild(statGrid([['Flux servi',nfmt(r.ok)+' / '+nfmt(r.gen)],['Satisfaction',Math.round(r.sat*100)+' %'],['Caisse',fmt(r.money)],['Lignes',String(r.lines)]]));
  var ci=carInfo(),cr=el('div','dxp');
  var top=el('div','dxt');top.appendChild(el('b','',x.xp?'+'+nfmt(x.xp)+' XP':tr('Pas d\u2019XP en plus')));top.appendChild(el('span','',_t('Niveau {n} · {t}',{n:ci.lv,t:tr(ci.title)})));cr.appendChild(top);
  cr.appendChild(xpBar(ci));
  var st=el('div','dst');st.appendChild(icEl('flame'));st.appendChild(el('span','',_t('Série : {d} jour{d#|s} d\u2019affilée',{d:streakNow()})));cr.appendChild(st);
  if(x.up)cr.appendChild(el('p','dup',_t('Niveau supérieur : {t} !',{t:tr(ci.title)})));
  if((x.badges||[]).indexOf('noel')>=0){var lv=el('p','dup');lv.textContent=tr('Livrée « Noël » débloquée : choisis-la dans ta carrière.');cr.appendChild(lv)}
  (x.badges||[]).forEach(function(id){var b=BADGES.filter(function(q){return q[0]===id})[0];if(b){var p=el('p','dbd');p.appendChild(icEl(b[3]));p.appendChild(el('span','',_t('Badge obtenu : {b}',{b:tr(b[1])})));cr.appendChild(p)}});
  hero.appendChild(cr);c.appendChild(hero);
  var col=el('div','col');
  col.appendChild(mbtn('Partager le résultat','share','pri',function(){dailyShare(D.n,col)}));
  col.appendChild(mbtn('Rejouer le défi','refresh','',function(){hideOverlay();startDaily(D.n)}));
  col.appendChild(mbtn('Retour à l\u2019accueil','city','',function(){hideOverlay();openHome()}));
  c.appendChild(col);openOv();
}
// partage : feuille de partage du téléphone, sinon presse-papiers, sinon texte à sélectionner (aucun accès réseau)
function dailyShare(n,box){
  var t=dailyShareText(n);if(!t)return;try{SFX.click()}catch(e){}
  function shown(){var ta=box.querySelector('textarea.dsh');if(!ta){ta=document.createElement('textarea');ta.className='dsh';ta.readOnly=true;ta.rows=4;ta.setAttribute('aria-label',tr('Résultat à partager'));box.appendChild(ta)}ta.value=t;try{ta.focus();ta.select()}catch(e){}toast(tr('Sélectionne le texte pour le copier'))}
  function copied(){toast(tr('Résultat copié : colle-le dans tes messages'),'good')}
  function copy(){try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(copied,shown);return}}catch(e){}shown()}
  try{if(navigator.share&&('ontouchstart' in window)){navigator.share({text:t}).catch(function(e){if(!e||e.name!=='AbortError')copy()});return}}catch(e){}
  copy();
}
function untilMidnight(){var d=new Date(),m=new Date(d.getFullYear(),d.getMonth(),d.getDate()+1),s=Math.max(1,Math.ceil((m-d)/60000)),h=Math.floor(s/60),mi=s%60;return h?_t('{h} h {m} min',{h:h,m:mi}):_t('{m} min',{m:mi})}
function homeXmas(b){
  if(!xmasOn())return;carInit();
  var got=!!PROG.car.bd.noel,e=xmasEnd(),d='';try{d=e.toLocaleDateString(LANG,{day:'numeric',month:'long'})}catch(x){d='6/1'}
  var bx=el('section','hxm');bx.setAttribute('aria-label',tr('Événement de Noël'));
  var ic=el('span','hxi');ic.appendChild(icEl('tree'));bx.appendChild(ic);
  var t=el('div','hxt');t.appendChild(el('b','','Événement de Noël'));
  t.appendChild(el('small','',_t('Jusqu\u2019au {d} : défis de fêtes dans les 5 villes, neige sur les cartes et une livrée exclusive.',{d:d})));
  var g=el('span','hxg'+(got?' ok':''));g.appendChild(icEl(got?'check':'gift'));g.appendChild(document.createTextNode(tr(got?'Livrée « Noël » gagnée : choisis-la dans ta carrière':'Termine le défi de Noël pour gagner la livrée « Noël »')));t.appendChild(g);
  bx.appendChild(t);b.appendChild(bx);
}
function homeDaily(b){
  var n=dailyNo(),df=dailyDef(n);if(!df)return;carInit();
  var s=df.s,c=dailyCity(s),r=PROG.dly.res[n],cur=!!(S&&S.daily&&S.daily.n===n&&S.daily.ph!=='done');
  var card=el('section','hdly'+(df.x?' xm':''));card.setAttribute('aria-label',_t('Défi du jour · n°{n}',{n:n}));
  var top=el('div','hdt');var k=el('span','hdk');k.appendChild(icEl(DKIND[s.k]||'bolt'));k.appendChild(document.createTextNode(df.x?_t('Défi de Noël · n°{n}',{n:n}):_t('Défi du jour · n°{n}',{n:n})));top.appendChild(k);
  var sk=streakNow(),se=el('span','hds'+(sk?' on':''));se.appendChild(icEl('flame'));se.appendChild(document.createTextNode(_t('{d} jour{d#|s}',{d:sk})));se.title=_t('Série : {d} jour{d#|s} d\u2019affilée',{d:sk});top.appendChild(se);card.appendChild(top);
  card.appendChild(el('b','hdn',s.t));
  var cc=el('small','hdc');cc.appendChild(el('b','',c?c.name:''));cc.appendChild(document.createTextNode(' · '+tr(s.d)));card.appendChild(cc);
  if(r){var rs=el('div','hdr');rs.appendChild(el('b','',r.s+' %'));rs.appendChild(dsq(r.s));rs.appendChild(el('span','',dailyRate(r.s)));card.appendChild(rs)}
  var row=el('div','hdb');
  row.appendChild(mbtn(cur?'Reprendre le défi':r?'Rejouer':'Jouer le défi',cur||!r?'play':'refresh',r&&!cur?'':'pri',function(){unlockAudio();PROG.seen=true;saveProg();if(cur){closeHome();if(S.daily.ph==='build'&&!S.lines.length)dailyBrief();return}startDaily(n)}));
  if(r)row.appendChild(mbtn('Partager','share','pri',function(){dailyShare(n,card)}));
  card.appendChild(row);
  card.appendChild(el('small','hdnx',r?_t('Prochain défi dans {t}',{t:untilMidnight()}):_t('Encore {t} pour le jouer',{t:untilMidnight()})));
  b.appendChild(card);
}
function homeCareerRow(b){
  var ci=carInfo(),co=PROG.car.co,bt=el('button','hcar');bt.type='button';
  bt.appendChild(el('span','hlv',String(ci.lv)));
  var tx=el('span','hct');var tl=el('b');tl.textContent=(co?co+' · ':'')+tr(ci.title);tx.appendChild(tl);tx.appendChild(xpBar(ci));bt.appendChild(tx);
  var ch=icEl('chevr');ch.classList.add('ch');bt.appendChild(ch);
  bt.setAttribute('aria-label',_t('Carrière : niveau {n}, {t}',{n:ci.lv,t:tr(ci.title)}));
  bt.onclick=function(){SFX.click();UI.hv='career';showHome()};b.appendChild(bt);
}
function calendarEl(){
  var now=new Date(),y=now.getFullYear(),m=now.getMonth(),first=new Date(y,m,1),days=new Date(y,m+1,0).getDate(),off=(first.getDay()+6)%7,w=el('div','cal'),i,t='';
  try{t=first.toLocaleDateString(LANG,{month:'long',year:'numeric'})}catch(e){t=(m+1)+'/'+y}
  w.appendChild(el('div','calh',t.charAt(0).toUpperCase()+t.slice(1)));
  var g=el('div','calg');
  for(i=0;i<7;i++){var wd='';try{wd=new Date(2024,0,1+i).toLocaleDateString(LANG,{weekday:'narrow'})}catch(e){wd='LMMJVSD'.charAt(i)}g.appendChild(el('span','cwd',wd))}
  for(i=0;i<off;i++)g.appendChild(el('span','cd e'));
  for(var d=1;d<=days;d++){
    var dt=new Date(y,m,d),n=dailyNo(dt,true),r=n>0?PROG.dly.res[n]:null,cls='cd'+(r?' s'+Math.max(1,Math.round(r.s/20)):'')+(d===now.getDate()?' t':'')+(d>now.getDate()?' f':'');
    var c=el('span',cls,String(d));if(r){c.title=_t('Défi n°{n} : {s} %',{n:n,s:r.s});c.setAttribute('aria-label',d+' · '+r.s+' %')}g.appendChild(c);
  }
  w.appendChild(g);return w;
}
function homeCareer(b){
  b.appendChild(homeBack('main','Carrière'));
  var ci=carInfo(),c=carInit(),d=PROG.dly,box=el('div','hcarv');
  var lv=el('div','cvl');lv.appendChild(el('span','hlv big',String(ci.lv)));var t=el('div','cvt');t.appendChild(el('b','',ci.title));t.appendChild(xpBar(ci));
  t.appendChild(el('small','',ci.max?tr('Niveau maximal atteint'):_t('Encore {a} XP pour devenir {t}',{a:nfmt(ci.to-ci.xp),t:lcm(tr(LVN[ci.lv]))})));lv.appendChild(t);box.appendChild(lv);
  var lb=el('label','cvn');lb.appendChild(el('span','','Nom de ta compagnie'));var inp=document.createElement('input');inp.type='text';inp.maxLength=24;inp.value=c.co;inp.placeholder=tr('Ex. : Transports du Vieux-Port');inp.autocomplete='off';inp.spellcheck=false;
  inp.oninput=function(){c.co=cleanName(inp.value);saveProg()};lb.appendChild(inp);box.appendChild(lb);
  var keys=Object.keys(d.res),avg=keys.length?Math.round(keys.reduce(function(a,k){return a+d.res[k].s},0)/keys.length):0;
  box.appendChild(statGrid([['Défis joués',String(keys.length)],['Série actuelle',_t('{d} j',{d:streakNow()})],['Meilleure série',_t('{d} j',{d:d.bs|0})],['Score moyen',keys.length?avg+' %':'\u2013']]));
  box.appendChild(el('h3','','Calendrier des défis'));box.appendChild(calendarEl());
  box.appendChild(el('h3','','Livrées'));box.appendChild(el('p','note','La livrée donne ses couleurs à tes nouvelles lignes, dans toutes les villes.'));
  var lg=el('div','livg'),cur=LIV.filter(function(v){return v.id===c.liv&&livOk(v)})[0]||LIV[0];
  LIV.forEach(function(v){
    var lock=!livOk(v),on=v===cur,bt=el('button','liv'+(on?' on':'')+(lock?' locked':''));bt.type='button';
    var sw=el('span','lsw');v.c.slice(0,6).forEach(function(col){var i=el('i');i.style.background=col;sw.appendChild(i)});bt.appendChild(sw);
    bt.appendChild(el('b','',v.nm));bt.appendChild(el('small','',lock?(v.ev?tr('Événement de Noël'):_t('Niveau {n}',{n:v.lv})):on?tr('Utilisée'):tr('Choisir')));
    bt.setAttribute('aria-pressed',on?'true':'false');
    bt.onclick=function(){if(lock){err(v.ev?tr('Termine un défi de Noël pour gagner cette livrée'):_t('Se débloque au niveau {n}',{n:v.lv}));return}SFX.click();setLivery(v.id);showHome()};lg.appendChild(bt);
  });
  box.appendChild(lg);
  box.appendChild(el('h3','',tr('Badges')+' · '+Object.keys(c.bd).length+'/'+BADGES.length));
  var g=el('div','achg');BADGES.forEach(function(x){var on=!!c.bd[x[0]],e=el('div','ach'+(on?' on':''));var ic=el('span','ai');ic.appendChild(icEl(on?x[3]:'lock'));e.appendChild(ic);e.appendChild(el('b','',x[1]));e.appendChild(el('small','',x[2]));e.setAttribute('aria-label',tr(x[1])+' · '+tr(on?'débloqué':'verrouillé'));g.appendChild(e)});
  box.appendChild(g);
  box.appendChild(el('h3','','Gagner de l\u2019expérience'));
  var ul=el('ul','tipl');[['bolt',_t('Défi du jour : {a} XP + ton score, avec un bonus de série',{a:XPR.daily})],['contract',_t('Mode Ville : {a} XP par contrat rempli',{a:XPR.contract})],['trophy',_t('Mode Ville : {a} XP par plan de mobilité réalisé',{a:XPR.win})],['euro',_t('Mode Ville : {a} XP par journée bénéficiaire',{a:XPR.day})]].forEach(function(r){var li=el('li');li.appendChild(icEl(r[0]));li.appendChild(el('span','',r[1]));ul.appendChild(li)});
  box.appendChild(ul);b.appendChild(box);
}


// --- didacticiel guidé ---
// chaque étape attend une action réelle du joueur (w) ; les étapes sans w avancent avec « Suivant »
var TUT=[
  {t:'Bienvenue à {c}',p:function(){return S.sandbox?'Mode bac à sable : construis librement, sans objectif ni faillite.':'Tu diriges les transports de la ville. Un seul fil conducteur : les contrats municipaux. Chaque contrat rempli ouvre une nouvelle zone de la ville et rapporte une prime. Tout s\u2019achète en euros.'},hl:'#zonesP'},
  {t:'Ouvre les lignes',p:function(){return 'Touche le bouton « Lignes » à droite.'},hl:'#bLines',w:function(){return UI.sheet==='lines'||UI.sheet==='build'||!!S.build||S.lines.length>0}},
  {t:'Choisis le bus',p:function(){return 'Touche « Nouvelle ligne », puis « Bus » : le moins cher, idéal pour débuter.'},hl:'#sheet',w:function(){return !!S.build||S.lines.length>0}},
  {t:'Pose les arrêts',mini:1,p:function(){return 'Touche 3 quartiers voisins sur la carte, dans l\u2019ordre (glisse pour déplacer la carte).'},w:function(){return S.lines.length>0||!!(S.build&&S.build.stops.length>=3)}},
  {t:'Valide la ligne',p:function(){return 'Touche « Valider » : le premier bus part aussitôt.'},hl:'#sheet',w:function(){return S.lines.length>0}},
  {t:'Suis ton contrat',p:function(){return 'Le bouton Objectifs (en haut à droite) montre le contrat en cours et ses conditions. Ajoute des véhicules quand les voyageurs s\u2019entassent aux arrêts.'},hl:'#bObj'}
];
function startTutorial(){UI.tut=0;tutStep()}
function clearHl(){document.querySelectorAll('.hl').forEach(function(e){e.classList.remove('hl')})}
function tutStep(){
  var c=$('#coach'),b=$('#coachBody'),s=TUT[UI.tut];clear(b);clearHl();
  if(!s){endTutorial();return}
  var h=$('#hud').getBoundingClientRect();c.style.paddingTop=(h.bottom+10)+'px';
  c.classList.toggle('mini',!!s.mini);b.appendChild(el('h4','',_t(s.t,{c:CITY.name})));b.appendChild(el('p','',tr(s.p())));
  var row=el('div','row'),dots=el('div','dots');TUT.forEach(function(x,i){dots.appendChild(el('i',i===UI.tut?'on':''))});row.appendChild(dots);
  row.appendChild(mbtn('Passer','','ghost',endTutorial));
  var last=UI.tut===TUT.length-1;
  var nx=s.w?null:mbtn(last?'C\u2019est parti':'Suivant','','',function(){SFX.click();UI.tut++;tutStep()});if(nx)row.appendChild(nx);
  b.appendChild(row);c.classList.add('show');
  var t=document.querySelector(s.hl);if(t)t.classList.add('hl');
  if(nx)try{nx.focus({preventScroll:true})}catch(e){}
}
// alertes : le problème le plus urgent du réseau, cliquable, qui ouvre le bon écran
var alertT=0,alertSig='';
function alertsList(){
  var A=[];if(!S||S.over||S.won)return A;
  S.lines.forEach(function(l){
    var go=function(){S.sel=l.id;UI.sheet='lines';refreshUI()},q=0,cap=0;
    q=lineWait(l);cap=lineCap(l);
    if(q>Math.max(30,cap*1.3))A.push({k:'s'+l.id,p:3,ic:'users',l:l,t:_t('{l} saturée : {n} voyageurs attendent',{l:lineLabel(l),n:q}),go:go});
    else if(wornN(l))A.push({k:'w'+l.id,p:2,ic:'gear',l:l,t:_t('{l} : {n} véhicule{n#|s} usé{n#|s} à renouveler',{l:lineLabel(l),n:wornN(l)}),go:go});
    else if(S.day>2&&!lineEarly(l)&&l.revPrev>0&&lineProfit(l)<0)A.push({k:'p'+l.id,p:1,ic:'alert',l:l,t:_t('{l} perd {m} par jour',{l:lineLabel(l),m:fmt(-lineProfit(l))}),go:go});
  });
  if(!A.length&&S.day>=3&&S.lines.length){
    var best=null;nodes.forEach(function(n,i){if(!n.served&&nodeOpen(i)&&(!best||n.rate*(n.mult||1)>best.rate*(best.mult||1)))best=n});
    if(best){var bi=nodes.indexOf(best);A.push({k:'u'+bi,p:0,ic:'pin',t:_t('{q} n\u2019est pas desservi',{q:best.name}),go:function(){UI.q=bi;UI.sheet='quartier';S.sel=null;centerOn(bi);refreshUI()}})}
  }
  return A.sort(function(a,b){return b.p-a.p});
}
function alertFrame(){
  var now=performance.now();if(now-alertT<900)return;alertT=now;
  var e=$('#alert');if(!e)return;
  var A=(UI.tut>=0||S.build||S.modal||UI.ov)?[]:alertsList();
  var a=A[0];if(a&&UI.sheet==='lines'&&a.l&&S.sel===a.l.id)a=null;if(a&&a.p===0&&UI.sheet)a=null;
  var sig=a?a.k+'|'+a.t+'|'+A.length+'|'+LANG:'';if(sig===alertSig)return;alertSig=sig;
  clear(e);if(!a){e.hidden=true;return}
  e.hidden=false;e.className='alert p'+a.p;var ic=el('span','aic');ic.appendChild(icEl(a.ic));e.appendChild(ic);
  if(a.l){var d=el('span','dot');d.style.background=a.l.color;e.appendChild(d)}
  e.appendChild(el('span','atx',a.t));if(A.length>1)e.appendChild(el('span','acn','+'+(A.length-1)));e.appendChild(icEl('chevr'));
  e.onclick=function(){SFX.click();a.go();alertSig=''};
}
function tutTick(){if(UI.tut<0)return;var s=TUT[UI.tut];if(s&&s.w&&s.w()){UI.tut++;SFX.click();tutStep()}else if(s&&s.hl==='#sheet'){var t=$('#sheet');if(t&&!t.classList.contains('hl'))t.classList.add('hl')}}
function endTutorial(){
  UI.tut=-1;$('#coach').classList.remove('show');clearHl();
  refreshUI();
}

// --- onglets & feuille ---
function curTab(){return S.build?'lines':(UI.sheet==='quartier'?null:UI.sheet)}
function renderTabs(){updateFloat()}
var SHEETS={build:1,lines:1,veh:1,fin:1,con:1,filter:1,taxis:1};
function openTab(id){
  if(id==='menu'){openMenu();return}
  if(S.build){if(id!=='build'&&id!=='lines'){err('Termine ou annule la ligne en cours.')}return}
  var side=isSide(),was=UI.sheet||(side?'lines':null);
  if(was===id&&!side){UI.sheet=null}else{UI.sheet=id}
  if(UI.sheet&&!side&&UI.card){UI.card=null;updateCardBtns();var oc=$('#objCard');if(oc)oc.hidden=true}
  if(id!=='lines')S.sel=null;
  UI.q=-1;UI.arm=null;refreshUI();
}
function closeSheet(){if(UI.sheet||S.sel){UI.sheet=null;S.sel=null;UI.q=-1;refreshUI()}}
function viewNow(){
  if(S.build)return 'buildp';
  var v=UI.sheet;if(!v&&isSide())v='lines';
  return v;
}
function startBuild(m){
  var lk0=modeLock(m);if(lk0){err(lockText(lk0));if(zonesRaw()&&!lk0.ban){UI.sheet='con';refreshUI()}return}
  var min=MODES[m].stop*2+firstCost(m);
  if(S.lines.length>=CFG.maxLines){err(_t('{n} lignes maximum',{n:CFG.maxLines}));return}
  if(S.money<min){err(_t('Il manque {m} pour une ligne de {t}',{m:fmt(min-S.money),t:lcm(modeLabel(m))}));return}
  var stops=[];if(UI.from>=0&&(!MODES[m].rail||nodes[UI.from].rail))stops.push(UI.from);
  UI.berr=null;UI.from=-1;S.build={mode:m,color:usedColor(),stops:stops};S.sel=null;UI.sheet='build';SFX.click();refreshUI();
}
// message d'erreur d'achat : texte de la logique (TM_X.errText) traduit ; affiché en toast et dans la feuille en cours
function xerrText(code){var x=window.TM_X;return tr(x&&x.errText?x.errText(code):String(code))}
function buildErr(code,txt){var m=txt||xerrText(code);UI.berr=m;err(m);if(UI.sheet==='build'||S.build)renderSheet();
  clearTimeout(buildErr.t);buildErr.t=setTimeout(function(){UI.berr=null;if(UI.sheet==='build'||S.build)renderSheet()},5000)}
// raison d'un achat de véhicule refusé (buyVehicle ne renvoie qu'un booléen)
function vehErr(l,type){
  if(!VT[type]||(l&&VT[type].mode!==l.mode))return 'mode';
  if(!vtOk(type))return 'locked';if(!depFree(1))return 'depot';if(!canPay(vcost(type)))return 'money';return 'mode';
}
function cancelBuild(){UI.berr=null;S.build=null;UI.sheet='lines';S.sel=null;SFX.click();refreshUI()}
function confirmBuild(){
  var b=S.build,n=b.stops.length,cost=buildCost();
  if(n<2){buildErr('stops');return}
  var r=buildLine(b.mode,b.stops.slice());
  if(!r.ok){
    if(r.err==='money')buildErr('money',_t('Il manque {m}',{m:fmt(Math.max(0,cost-S.money))}));else buildErr(r.err);
    return}
  if(b.color&&r.line)r.line.color=b.color;
  S.sel=r.line.id;S.build=null;UI.sheet='lines';refreshUI();
  toast(_t('Ligne de {t} ouverte !',{t:lcm(modeLabel(b.mode))}),'good');SFX.build();save();
}
function firstCost(mode){return vcost(MODES[mode].first)}
function buildCost(){return S.build?S.build.stops.length*MODES[S.build.mode].stop+firstCost(S.build.mode):0}
function sheetHead(box,title,sub,mode,right){
  shHead(box,title,right,sub);
  if(mode){var h=box.lastChild;h.insertBefore(mtile(mode,36),h.firstChild);h.firstChild.style.marginRight='10px'}
}
function modesPanel(box){
  var full=S.lines.length>=CFG.maxLines;
  sheetHead(box,'Construire une ligne',UI.from>=0?_t('Départ : {n}',{n:nodes[UI.from].name}):_t('Choisis un mode de transport ({a}/{b} lignes)',{a:S.lines.length,b:CFG.maxLines}));
  var g=el('div','modes');
  MODE_ORDER.forEach(function(m){
    var md=MODES[m],vt=VT[md.first],min=md.stop*2+firstCost(m),short=min-S.money,lk=modeLock(m),dis=full||short>0||!!lk;
    var c=el('button','mode');c.type='button';setDisabled(c,dis);
    c.setAttribute('aria-label',tr(md.name)+', '+_t('dès {m}',{m:fmt(min)})+(short>0?', '+_t('Il manque {m}',{m:fmt(short)}):''));
    var hd=el('div','mh');hd.appendChild(mtile(m,34));hd.appendChild(el('b','',md.name));c.appendChild(hd);
    c.appendChild(el('div','ds',MODE_DESC[m]));
    var st=el('div','st');st.appendChild(pill(vt.cap+(m==='bus'?'–'+VT.art.cap:'')+' pl.','',null));
    var sp=el('span','pill');sp.appendChild(el('span','','Vitesse '));sp.appendChild(dots(Math.max(1,Math.round(md.speed/2.2*4)),4));st.appendChild(sp);
    c.appendChild(st);
    var pr=el('div','pr',_t('dès {m}',{m:fmt(min)}));pr.appendChild(el('small','',' · '+_t('arrêt {m}',{m:fmt(md.stop)})));c.appendChild(pr);
    if(lk){c.classList.add('locked');c.appendChild(el('div','why lk',lockText(lk)));c.removeAttribute('aria-disabled');c.setAttribute('aria-label',md.name+', '+lockText(lk))}
    else if(full)c.appendChild(el('div','why','Maximum de lignes atteint'));
    else if(short>0)c.appendChild(el('div','why',_t('Il manque {m}',{m:fmt(short)})));
    c.onclick=function(){startBuild(m)};if(lk)c.setAttribute('aria-disabled','true');
    g.appendChild(c);
  });
  box.appendChild(g);
  box.appendChild(el('p','note','Les lignes de train ne desservent que les pôles d\u2019affaires. Un quartier desservi par plusieurs modes génère plus de passagers.'));
}
function buildPanel(box){
  var b=S.build,md=MODES[b.mode],n=b.stops.length,cost=buildCost(),short=cost-S.money,chk=n>=2?lineCheck(b.mode,b.stops):{ok:true};
  sheetHead(box,_t('Nouvelle ligne de {t}',{t:lcm(modeLabel(b.mode))}),_t('{n} arrêt{n#|s} posé{n#|s}',{n:n}),b.mode);
  var row=el('div','row scroll');row.setAttribute('role','list');
  if(!n){var e=el('div','note','Touche un quartier sur la carte pour poser le premier arrêt.');e.style.margin='6px 0';row.appendChild(e)}
  b.stops.forEach(function(s,i){var c=el('span','chipn');c.setAttribute('role','listitem');var nb=el('i','',String(i+1));nb.style.background=b.color;c.appendChild(nb);c.appendChild(document.createTextNode(nodes[s].name));row.appendChild(c)});
  box.appendChild(row);
  var cl=el('div','kv');cl.style.marginTop='6px';
  cl.appendChild(el('span','',_t('{n} × {s} (arrêts) + {v} {c}',{n:n,s:fmt(md.stop),v:lcm(tr(VT[md.first].lab)),c:fmt(firstCost(b.mode))})));
  cl.appendChild(el('b',short>0?'neg':'',fmt(cost)));box.appendChild(cl);
  var ac=el('div','row wrap');ac.style.marginTop='8px';
  ac.appendChild(mbtn('Annuler','close','',cancelBuild));
  var u=mbtn('Retirer','undo','',function(){if(n){b.stops.pop();SFX.click();refreshUI()}},'Retirer le dernier arrêt');setDisabled(u,n===0);ac.appendChild(u);
  var v=mbtn(_t('Valider · {m}',{m:fmt(cost)}),'check','ok grow',confirmBuild);v.style.flex='1';setDisabled(v,n<2||short>0||(!chk.ok&&chk.err!=='money'));ac.appendChild(v);
  box.appendChild(ac);
  if(n<2)box.appendChild(el('div','note',md.rail?'Choisis au moins 2 pôles d\u2019affaires (cercles violets). Touche le dernier arrêt pour le retirer.':'Pose au moins 2 arrêts. Touche le dernier arrêt pour le retirer. Passe par un arrêt déjà desservi pour créer une correspondance.'));
  else if(UI.berr)box.appendChild(el('div','why',UI.berr));
  else if(short>0)box.appendChild(el('div','why',_t('Il manque {m} pour valider.',{m:fmt(short)})));
  else if(!chk.ok&&chk.err!=='money')box.appendChild(el('div','why',xerrText(chk.err)));
  else box.appendChild(el('div','note','Prêt ! Ajoute d\u2019autres arrêts ou valide la ligne.'));
}
function linesPanel(box){
  var add=mbtn('Nouvelle','plus','sm',function(){SFX.click();UI.sheet='build';refreshUI()},'Nouvelle ligne');
  sheetHead(box,'Mes lignes',_t('{a}/{b} lignes · salaires {m}/jour',{a:S.lines.length,b:CFG.maxLines,m:fmt(S.lines.reduce(function(a,l){return a+wagesOf(l)},0)+S.taxis.length*taxiWage())}),null,add);
  if(!S.lines.length){box.appendChild(el('p','note','Aucune ligne pour l\u2019instant. Ouvre l\u2019onglet Construire pour tracer ta première ligne.'));return}
  S.lines.forEach(function(l){
    var r=el('button','lrow');r.type='button';r.style.setProperty('--lc',l.color);
    r.appendChild(mtile(l.mode,36));
    var t=el('div','lt');t.appendChild(el('b','',lineLabel(l)));t.appendChild(el('small','',nodes[l.stops[0]].name+' ⇄ '+nodes[l.stops[l.stops.length-1]].name+' · '+_t('{n} arrêts',{n:l.stops.length})));r.appendChild(t);
    var p=lineProfit(l),early=lineEarly(l),rt=el('div','rt');rt.appendChild(el('b',early?'':p>=0?'pos':'neg',early?'— /j':sgn(p)+'/j'));rt.appendChild(document.createTextNode(_t('{n} véhicule{n#|s}',{n:l.buses.length})));r.appendChild(rt);
    r.onclick=function(){SFX.click();S.sel=l.id;refreshUI()};
    box.appendChild(r);
  });
}
function linePanel(box,l){
  var back=mbtn('','back','ghost sm',function(){SFX.click();S.sel=null;UI.arm=null;refreshUI()},'Retour à la liste des lignes');back.style.padding='0 6px';back.style.minWidth='44px';
  box.appendChild(el('div','grab'));
  var h=el('div','sh');h.appendChild(back);h.appendChild(mtile(l.mode,36));
  var t=el('div');var tt=el('h2','',lineLabel(l));var dt=el('span','dot');dt.style.background=l.color;dt.style.marginLeft='8px';tt.appendChild(dt);t.appendChild(tt);
  t.appendChild(el('div','sub',nodes[l.stops[0]].name+' ⇄ '+nodes[l.stops[l.stops.length-1]].name));h.appendChild(t);var cx=el('button','bigx');cx.type='button';cx.setAttribute('aria-label',tr('Fermer'));cx.style.marginLeft='auto';cx.appendChild(icEl('close'));cx.onclick=function(){SFX.click();closeSheet()};h.appendChild(cx);box.appendChild(h);
  var p=lineProfit(l),wg=wagesOf(l),early=lineEarly(l);
  var g=el('div','grid3');
  [['Véhicules',String(l.buses.length)],['Recettes hier',fmt(l.revPrev||0)],['Bénéfice/j',early?'—':sgn(p)]].forEach(function(r,i){var d=el('div');d.appendChild(el('small','',r[0]));d.appendChild(el('b',i===2&&!early?(p>=0?'pos':'neg'):'',r[1]));g.appendChild(d)});
  box.appendChild(g);
  var badge=early?pill('Trop tôt pour juger','warn','clock'):p>=0?pill('Rentable','good','check'):pill('Déficitaire','bad','alert');
  var row=el('div','row wrap');row.style.marginBottom='8px';row.appendChild(badge);row.appendChild(pill(_t('Salaires {m}/jour',{m:fmt(wg)})));row.appendChild(pill(_t('Entretien {m}/jour',{m:fmt(upkeepOf(l))})));row.appendChild(pill(_t('Aujourd\u2019hui {m}',{m:sgn(l.rev||0)})));row.appendChild(pill(_t('{n} passagers',{n:nfmt(l.pax)}),'',null));box.appendChild(row);
  box.appendChild(el('div','sect','Arrêts · passagers en attente'));
  var sg=el('div','stops'),hot=0;
  l.stops.forEach(function(s,i){var n=nodes[s],wq=waitAt(l,s),sp=el('span','stp'+(wq>18?' hot':''));if(wq>18)hot++;sp.textContent=(i+1)+'. '+n.name+(wq?' · '+wq:'');sg.appendChild(sp)});
  box.appendChild(sg);
  var adv=hot&&p>=0?'Files longues : ajoute un véhicule pour désengorger la ligne.':(!early&&p<0&&l.buses.length>1)?'La ligne perd de l\u2019argent : retire un véhicule ou relie-la à d\u2019autres lignes.':(!early&&p<0)?'Relie cette ligne à d\u2019autres pour attirer plus de voyageurs.':'';
  if(adv){var a=el('div','note',adv);a.style.marginTop='0';a.style.marginBottom='8px';box.appendChild(a)}
  analysisUI(box,l);
  box.appendChild(el('div','sect','Véhicules'));
  simTable(box,l);
  var SM={},SMB=null;MODES[l.mode].veh.filter(vtOk).forEach(function(k){SM[k]=buySim(l,k);if(SM[k].rec==='yes'&&(!SMB||SM[k].dNet>SMB.dNet))SMB=SM[k]});
  MODES[l.mode].veh.forEach(function(k){
    var vt=VT[k],short=vcost(k)-S.money,rw=el('div','vcard'+(vtOk(k)?'':' locked')),hd=el('div','vch');
    hd.appendChild(vehSide(k,l.color,112,44));var ti=el('div','vct');ti.appendChild(el('b','',vt.lab));ti.appendChild(el('small','',_t('{n} places · salaire {m}/jour',{n:vt.cap,m:fmt(wageOf(k))})));
    if(SM[k]){var Rk=REC[SM[k].rec],isB=SM[k]===SMB;ti.appendChild(isB?pill(tr('Meilleur choix'),'good','check'):pill(tr(Rk[0]),Rk[1],Rk[2]));if(isB)rw.classList.add('best')}hd.appendChild(ti);rw.appendChild(hd);
    if(!vtOk(k)){rw.appendChild(el('div','why lk',modelLock(k)));box.appendChild(rw);return}
    var b=mbtn(_t('Acheter : {v} · {m}',{v:tr(vt.lab),m:fmt(vcost(k))}),'plus','pri block',function(){
      if(!buyVehicle(l,k)){var e=vehErr(l,k);err(e==='money'?_t('Il manque {m}',{m:fmt(Math.max(0,vcost(k)-S.money))}):xerrText(e));return}
      SFX.build();refreshUI();save();
    });setDisabled(b,short>0||!vtOk(k));rw.appendChild(b);
    if(!depFree(1))rw.appendChild(el('div','why',xerrText('depot')));else if(short>0)rw.appendChild(el('div','why',_t('Il manque {m}',{m:fmt(short)})));
    box.appendChild(rw);
  });
  var wn=wornN(l);
  if(wn){
    var rc=renewCost(l),wb=el('div','cat');wb.appendChild(el('h4','',_t('{n} véhicule{n#|s} usé{n#|s}',{n:wn})));
    wb.appendChild(el('p','note',_t('Un véhicule s\u2019use après {d} jours : il roule 12 % moins vite et coûte des réparations.',{d:VLIFE[l.buses[0].type]})));
    var rb=mbtn(_t('Renouveler · {m}',{m:fmt(rc)}),'gear','pri block',function(){if(!renewLine(l)){err(_t('Il manque {m}',{m:fmt(Math.max(0,renewCost(l)-S.money))}));return}SFX.build();toast(tr('Véhicules renouvelés'),'good');refreshUI();save()});
    setDisabled(rb,!canPay(rc));wb.appendChild(rb);box.appendChild(wb);
  }else if(l.buses.length){var yo=Math.max.apply(null,l.buses.map(function(b){return b.age|0})),lf=VLIFE[l.buses[0].type];box.appendChild(el('div','note',_t('Usure : le plus ancien véhicule a {a} jour{a#|s} sur {d}.',{a:yo,d:lf})))}
  upgradeUI(box,l);
  var rm=null;l.buses.forEach(function(b){if(!rm||b.load.length<rm.load.length)rm=b});var refund=rm?VT[rm.type].cost/2:0;
  var rr=mbtn(_t('Retirer un véhicule · +{m}',{m:fmt(refund)}),'minus','block',function(){
    if(l.buses.length<2){err('Une ligne garde au moins 1 véhicule');return}
    if(!sellVehicle(l)){err('Une ligne garde au moins 1 véhicule');return}
    SFX.click();refreshUI();save();
  });setDisabled(rr,l.buses.length<2);rr.style.marginBottom='8px';box.appendChild(rr);
  var armed=UI.arm==='del'+l.id;
  var del=mbtn(armed?'Confirmer : supprimer la ligne ?':'Supprimer la ligne','trash','warn block'+(armed?' arm':''),function(){
    if(!armed){UI.arm='del'+l.id;clearTimeout(armT);armT=setTimeout(function(){UI.arm=null;if(S.sel===l.id)renderSheet()},4000);SFX.click();renderSheet();return}
    clearTimeout(armT);UI.arm=null;removeLine(l.id);S.sel=null;SFX.click();refreshUI();save();toast('Ligne supprimée');
  });
  box.appendChild(del);
  box.appendChild(el('div','note',armed?'Touche encore pour confirmer (aucun remboursement, les passagers à bord sont perdus).':'Suppression définitive, sans remboursement.'));
}
var ROLE={main:['Ligne principale','Transporte à elle seule une grande part des voyageurs du réseau.'],feeder:['Ligne de rabattement','Une grande partie de ses voyageurs changent de ligne : elle remplit les autres lignes.'],second:['Ligne secondaire','Complète le réseau sur son secteur.'],local:['Ligne de desserte locale','Dessert un secteur avec peu d\u2019échanges vers le reste du réseau.']};
function analysisUI(box,l){
  var A=lineAnalysis(l),H=A.days,t=A.tot;
  box.appendChild(el('div','sect',H.length?_t('Analyse · {n} dernier{n#|s} jour{n#|s}',{n:H.length}):tr('Analyse')));
  if(!H.length){box.appendChild(el('p','note','L\u2019historique de la ligne apparaîtra à la fin de sa première journée.'));return}
  // graphique du bénéfice quotidien
  var mx=1;H.forEach(function(h){mx=Math.max(mx,Math.abs(h.net))});
  var ch=el('div','lhc');ch.setAttribute('role','img');ch.setAttribute('aria-label',tr('Bénéfice des derniers jours'));
  H.forEach(function(h){var c=el('div','lhb'),bar=el('i',h.net>=0?'pos':'neg');bar.style.height=Math.max(3,Math.round(Math.abs(h.net)/mx*46))+'px';c.appendChild(el('small','',sgnK(h.net)));c.appendChild(bar);c.appendChild(el('span','',_t('J{d}',{d:h.d})));ch.appendChild(c)});
  box.appendChild(ch);
  // tableau jour par jour
  var tb=el('table','simt lht'),hd=el('tr');var cap=el('caption','',tr('Montants en euros'));tb.appendChild(cap);['Jour','Recettes','Dépenses','Bénéfice','Rempl.','Refusés'].forEach(function(x,i){hd.appendChild(el('th',i?'':'lb',x))});tb.appendChild(hd);
  H.slice().reverse().forEach(function(h){var r=el('tr');r.appendChild(el('td','lb',_t('J{d}',{d:h.d})));r.appendChild(el('td','',nfmt(h.rev)));r.appendChild(el('td','',nfmt(h.wage+h.maint)));r.appendChild(el('td',h.net>=0?'pos':'neg',sgnN(h.net)));r.appendChild(el('td','',Math.round(h.fill*100)+' %'));r.appendChild(el('td',h.ref?'neg':'',String(h.ref)));tb.appendChild(r)});
  var w=el('div','simw');w.appendChild(tb);box.appendChild(w);
  // détail cumulé
  var g=el('div','kvs');
  [['Recettes (billets)',fmt(t.rev)],['Salaires',sgn(-t.wage)],['Entretien',sgn(-t.maint)],['Bénéfice de la ligne',sgn(t.net)],['Voyageurs transportés',nfmt(t.pax)],['Remplissage moyen',Math.round(t.fill*100)+' %'],['Refusés faute de place',nfmt(t.ref)],['Correspondances entrantes',nfmt(t.xin)],['Correspondances sortantes',nfmt(t.xout)]].forEach(function(r,i){var k=el('div','kv');k.appendChild(el('span','',r[0]));k.appendChild(el('b',i===3?(t.net>=0?'pos':'neg'):i===6&&t.ref?'neg':'',r[1]));g.appendChild(k)});
  box.appendChild(g);
  // rôle dans le réseau
  var R0=ROLE[A.role],rc=el('div','simrec');rc.appendChild(pill(tr(R0[0]),A.role==='main'?'good':'','route'));
  rc.appendChild(el('div','note',tr(R0[1])+' '+_t('{p} % des voyageurs du réseau, {x} % de ses voyageurs en correspondance.',{p:Math.round(A.share*100),x:Math.round(A.xr*100)})));
  if(A.partners.length){var pl=el('div','stops');pl.style.marginTop='6px';A.partners.forEach(function(e){var sp=el('span','stp');var d=el('span','dot');d.style.background=e.l.color;sp.appendChild(d);sp.appendChild(document.createTextNode(' '+lineLabel(e.l)+' · '+_t('{n} échanges',{n:nfmt(e.n)})));pl.appendChild(sp)});rc.appendChild(el('div','note','Lignes partenaires principales :'));rc.appendChild(pl)}
  var k2=el('div','kv');k2.style.marginTop='6px';k2.appendChild(el('span','','Recettes apportées aux autres lignes'));k2.appendChild(el('b','',fmt(A.feed)));rc.appendChild(k2);
  var k3=el('div','kv');k3.appendChild(el('span','','Contribution totale au réseau'));k3.appendChild(el('b',A.contrib>=0?'pos':'neg',sgn(A.contrib)));rc.appendChild(k3);
  if(t.net<0&&A.contrib>=0)rc.appendChild(el('div','note',_t('Seule, cette ligne perd {m}, mais les voyageurs qu\u2019elle amène rapportent {f} aux autres lignes : la supprimer ferait perdre de l\u2019argent au réseau.',{m:fmt(-t.net),f:fmt(A.feed)})));
  else if(t.net<0)rc.appendChild(el('div','note',_t('Même en comptant les correspondances ({f}), la ligne reste déficitaire : réduis sa flotte ou relie-la à des quartiers plus fréquentés.',{f:fmt(A.feed)})));
  box.appendChild(rc);
}
function sgnN(n){return (n>=0?'+':'−')+nfmt(Math.abs(Math.round(n)))}
function sgnK(n){var a=Math.abs(n);return (n>=0?'+':'−')+(a>=1000?nfmt(Math.round(a/100)/10,{maximumFractionDigits:1})+'k':String(Math.round(a)))}
// comparatif avant achat : flotte actuelle et +1 véhicule de chaque type (buySim)
var REC={yes:['Recommandé','good','check'],risk:['Risqué','warn','alert'],no:['Déconseillé','bad','alert'],wait:['À évaluer','','clock']};
function modelLock(k){var n=unlockNeed(k);return _t('Se débloque avec {n} zones ouvertes',{n:n})}
function simTable(box,l){
  var F=fleetNow(l),T=MODES[l.mode].veh.filter(vtOk).map(function(k){return buySim(l,k)});if(!T.length)return;
  var best=null;T.forEach(function(x){if(x.rec==='yes'&&(!best||x.dNet>best.dNet))best=x});
  var w=el('div','simw'),tb=el('table','simt'),hd=el('tr');hd.appendChild(el('th',''));hd.appendChild(el('th','','Actuel'));
  T.forEach(function(x){var th=el('th',x===best?'best':'');th.appendChild(vehSide(x.type,l.color,58,24));th.appendChild(el('div','',tr(VT[x.type].lab)));hd.appendChild(th)});tb.appendChild(hd);
  function row(lab,cur,f,cls){var r=el('tr');r.appendChild(el('td','lb',lab));r.appendChild(el('td','',cur));T.forEach(function(x){var v=f(x),c=cls?cls(x):'';r.appendChild(el('td',(x===best?'best ':'')+c,v))});tb.appendChild(r)}
  var pos=function(v){return v>0?'pos':v<0?'neg':''};
  row('Véhicules',String(F.veh),function(){return String(F.veh+1)});
  row('Prix d’achat','—',function(x){return fmt(x.cost)});
  row('Trésorerie restante',fmt(S.money),function(x){return fmt(x.cashAfter)},function(x){return x.cashAfter<0?'neg':''});
  row('Places',String(F.cap),function(x){return '+'+x.cap});
  row('Capacité/jour',_t('{n} voy.',{n:nfmt(F.capDay)}),function(x){return '+'+nfmt(x.addPax)});
  row('Charges/jour',fmt(F.wage),function(x){return '+'+fmt(x.dWage)});
  row('Voyageurs gagnés/jour',_t('{n} hier',{n:nfmt(F.pax)}),function(x){return '+'+x.gain});
  row('Rentabilité/jour',F.net===null?'—':sgn(F.net),function(x){return sgn(x.dNet)},function(x){return pos(x.dNet)});
  row('Voyageurs nécessaires/jour','—',function(x){return String(x.needPax)});
  row('Seuil de rentabilité','—',function(x){return x.payback?_t('{d} j',{d:x.payback}):tr('jamais')});
  w.appendChild(tb);box.appendChild(w);
  var f=el('div','note');f.style.marginTop='4px';f.textContent=_t('Hier : remplissage moyen {f} %, {r} voyageur{r#|s} refusé{r#|s} faute de place. Recette moyenne : {m} par voyageur.',{f:Math.round(F.fill*100),r:F.ref,m:fmt2(T[0].fare)});box.appendChild(f);
  T.forEach(function(x){var R=REC[x.rec],c=el('div','simrec');c.appendChild(pill(_t('{v} : {r}',{v:tr(VT[x.type].lab),r:tr(R[0])}),R[1],R[2]));c.appendChild(el('div','note',x.why));
    c.appendChild(el('div','note',_t('Seuil : {n} voyageurs/jour pour payer le salaire, {k} pour amortir l’achat en {d} jours de vie. Usé après {d} jours : +{m}/jour d’entretien.',{n:x.needPax,k:x.needLife,d:x.life,m:fmt(x.maintLater)})));box.appendChild(c)});
}
function fmt2(v){return nfmt(v,{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2})}
// améliorations de véhicules : interface générique, active seulement si window.TM_UPG expose upgradeList(line) et buyUpgrade(line,id)
function upgList(l){try{var U=window.TM_UPG;if(U&&typeof U.upgradeList==='function'&&typeof U.buyUpgrade==='function'){var a=U.upgradeList(l);return Array.isArray(a)?a:[]}}catch(e){}return[]}
function upgradeUI(box,l){
  var L=upgList(l);if(!L.length)return;
  var open=UI.upg===l.id,b=mbtn('Améliorer','up','block',function(){UI.upg=open?null:l.id;SFX.click();renderSheet()});b.setAttribute('aria-expanded',open?'true':'false');b.style.marginBottom='8px';box.appendChild(b);
  if(!open)return;
  L.forEach(function(u){
    var cost=+(u.cost!==undefined?u.cost:u.price)||0,done=!!(u.owned||u.done||u.bought),c=el('div','upc'+(done?' done':''));
    var t=el('div','ut');t.appendChild(el('b','',tr(u.name||String(u.id))));t.appendChild(el('small','',tr(u.effect||u.desc||'')));c.appendChild(t);
    if(done)c.appendChild(pill('Installé','good','check'));
    else{
      var short=cost-S.money,bt=mbtn(fmt(cost),'','pri sm',function(){
        if(S.money<cost){err(_t('Il manque {m}',{m:fmt(cost-S.money)}));return}
        var r;try{r=window.TM_UPG.buyUpgrade(l,u.id)}catch(e){r=false}
        if(r===false||typeof r==='string'){err(typeof r==='string'?r:'Amélioration impossible');return}
        SFX.build();refreshUI();save();
      });setDisabled(bt,short>0);c.appendChild(bt);
    }
    box.appendChild(c);
  });
}
// panneau Assistant : constats triés par gravité, explication, solution chiffrée, action
var advC={t:-1,n:0};
function advCount(){var now=performance.now();if(now-advC.t>1500){advC.t=now;advC.n=advisor().filter(function(a){return a.sev>=2}).length}return advC.n}
var SEVL=[['Info','','info'],['Conseil','','bulb'],['Important','warn','alert'],['Urgent','bad','alert']];
function assistSheet(box){
  var A=advisor();
  sheetHead(box,'Assistant',A.length?_t('{n} point{n#|s} à examiner',{n:A.length}):tr('Rien à signaler'),'bulb');
  if(!S.lines.length){box.appendChild(el('p','note','Crée une première ligne : l’assistant analysera ensuite ton réseau chaque jour.'));return}
  if(!A.length){box.appendChild(el('p','note','Ton réseau tourne bien : aucune ligne déficitaire, surchargée ou sous-utilisée.'));return}
  A.forEach(function(a){
    var c=el('div','adv s'+a.sev),hd=el('div','advh');var L=SEVL[a.sev];
    hd.appendChild(pill(tr(L[0]),L[1],L[2]));hd.appendChild(el('span','advc',ADV_CAT[a.cat]));
    if(a.l){var d=el('span','dot');d.style.background=a.l.color;hd.appendChild(d)}
    c.appendChild(hd);c.appendChild(el('b','advt',a.t));c.appendChild(el('p','note',a.why));
    var f=el('p','advf');f.appendChild(icEl('chevr'));f.appendChild(el('span','',a.fix));c.appendChild(f);
    if(a.act){var b=mbtn(a.act.lab,'','sm',function(){SFX.click();a.act.fn()});c.appendChild(b)}
    box.appendChild(c);
  });
  box.appendChild(el('p','note','Les montants sont estimés à partir des résultats d’hier et des règles du jeu.'));
}
function taxisPanel(box){
  var nT=S.taxis.length;
  sheetHead(box,'Taxis',_t('{a}/{b} en service',{a:nT,b:TAXI.max}),'taxi');
  var g=el('div','grid3');
  [['En service',String(nT)],['Courses',String(S.taxiTrips)],['Recettes',fmt(S.taxiRev)]].forEach(function(r){var d=el('div');d.appendChild(el('small','',r[0]));d.appendChild(el('b','',r[1]));g.appendChild(d)});
  box.appendChild(g);
  box.appendChild(el('p','note',_t('Les taxis roulent sans ligne : ils vont chercher les passagers des quartiers non desservis ou qui attendent trop longtemps. Salaire : {m}/jour et par taxi.',{m:fmt(taxiWage())})));
  var short=TAXI.cost-S.money,full=nT>=TAXI.max;
  var a=mbtn(_t('Ajouter un taxi · {m}',{m:fmt(TAXI.cost)}),'plus','pri block',function(){
    if(full){err(_t('{n} taxis maximum',{n:TAXI.max}));return}
    if(!buyTaxi()){err(S.daily?tr('Pas de taxis pendant le défi du jour'):!canPay(TAXI.cost)?_t('Il manque {m}',{m:fmt(Math.max(0,TAXI.cost-S.money))}):_t('{n} taxis maximum',{n:TAXI.max}));return}
    SFX.honk();refreshUI();save();
  });setDisabled(a,full||short>0);a.style.marginTop='8px';box.appendChild(a);
  if(full)box.appendChild(el('div','why','Flotte au maximum.'));else if(short>0)box.appendChild(el('div','why',_t('Il manque {m}',{m:fmt(short)})));
  var r=mbtn(_t('Retirer un taxi · +{m}',{m:fmt(TAXI.cost/2)}),'minus','block',function(){if(!sellTaxi())return;SFX.click();refreshUI();save()});
  setDisabled(r,!nT);r.style.marginTop='8px';box.appendChild(r);
}
function popLabel(n){return Math.round(n.pop*12)*1000}
function quartierPanel(box){
  var n=nodes[UI.q];if(!n){return}
  var close=mbtn('','close','ghost sm',function(){SFX.click();closeSheet()},'Fermer la fiche du quartier');
  box.appendChild(el('div','grab'));
  var h=el('div','sh');var tl=el('span','mtile');tl.style.background=TYPES[n.type].col;tl.style.color='#1f2933';tl.appendChild(icEl(n.rail?'train':'pin'));h.appendChild(tl);
  var t=el('div');t.appendChild(el('h2','',n.name));t.appendChild(el('div','sub',tr(TYPES[n.type].lab)+(n.rail?' · '+tr('pôle ferroviaire'):'')));h.appendChild(t);
  var r=el('div','sp');r.appendChild(close);h.appendChild(r);box.appendChild(h);
  var row=el('div','row wrap');row.style.marginBottom='8px';
  row.appendChild(pill(_t('≈ {n} habitants',{n:nfmt(popLabel(n))}),'',null));
  row.appendChild(pill(n.served?'Desservi':'Non desservi',n.served?'good':'warn'));
  if(n.boost>S.time)row.appendChild(pill(EVT[n.type]+' · ×3 · '+Math.ceil(n.boost-S.time)+' s','warn','bolt'));
  box.appendChild(row);
  var w=n.q.length;
  var kv1=el('div','kv');kv1.appendChild(el('span','','Passagers en attente'));kv1.appendChild(el('b',w>18?'neg':'',w+' / 30'));box.appendChild(kv1);
  var mt=el('div','meter'+(w>18?' bad':''));var mi=el('i');mi.style.width=Math.min(100,w/30*100)+'%';mt.appendChild(mi);box.appendChild(mt);
  var tally={};n.q.forEach(function(p){tally[p.dest]=(tally[p.dest]||0)+1});
  var tops=Object.keys(tally).map(function(k){return[+k,tally[k]]}).sort(function(a,b){return b[1]-a[1]}).slice(0,3),title='Destinations demandées';
  if(!tops.length){title='Destinations les plus attractives';tops=nodes.filter(function(x){return x.i!==n.i}).sort(function(a,b){return b.att*(b.boost>S.time?2:1)-a.att*(a.boost>S.time?2:1)}).slice(0,3).map(function(x){return[x.i,0]})}
  box.appendChild(el('div','sect',title));
  var dr=el('div','stops');tops.forEach(function(d){dr.appendChild(el('span','stp','→ '+nodes[d[0]].name+(d[1]?' · '+d[1]:'')))});box.appendChild(dr);
  box.appendChild(el('div','sect','Lignes qui le desservent'));
  var ls=S.lines.filter(function(l){return l.stops.indexOf(n.i)>=0});
  if(ls.length){var lr=el('div','row wrap');ls.forEach(function(l){var c=el('button','chipn');c.type='button';var nb=el('i');nb.style.background=l.color;nb.appendChild(icEl(l.mode));nb.firstChild.style.width='16px';nb.firstChild.style.height='16px';c.appendChild(nb);c.appendChild(document.createTextNode(lineLabel(l)));c.style.minHeight='44px';c.onclick=function(){SFX.click();UI.sheet='lines';S.sel=l.id;UI.q=-1;refreshUI()};lr.appendChild(c)});box.appendChild(lr)}
  else{box.appendChild(el('p','note',S.taxis.length?'Aucune ligne. Seuls tes taxis peuvent le desservir.':'Aucune ligne ne passe ici.'))}
  var go=mbtn('Tracer une ligne depuis ici','plus','block',function(){SFX.click();UI.from=n.i;UI.sheet='build';UI.q=-1;refreshUI()});go.style.marginTop='10px';box.appendChild(go);
}
function isDefView(){var v=homeView(0);return Math.abs(view.z-v.z)<0.02&&Math.abs(view.px-v.px)<3&&Math.abs(view.py-v.py)<3}
function autoFit(){
  var v=viewNow(),h=(v&&!isSide())?$('#sheet').offsetHeight:0;
  if(typeof h!=='number'||typeof ch!=='number')return;
  if(h>0){
    if(!UI.fit&&!isDefView())return;
    UI.vt=homeView(h);UI.fit=true;
  }else if(UI.fit){UI.vt=homeView(0);UI.fit=false}
}
function userMoved(){UI.vt=null;UI.fit=false;UI.moved=true}
function renderSheet(){
  var sh=$('#sheet'),v=viewNow(),side=isSide(),keep=sh.dataset.v===v?sh.scrollTop:0;
  clear(sh);
  var ap=$('#app');if(ap)ap.classList.toggle('sheet-open',!!v);
  if(!v){sh.classList.remove('open');sh.dataset.v='';autoFit();return}
  if(v==='buildp')buildPanel(sh);
  else if(v==='build')modesPanel(sh);
  else if(v==='lines'){var l=S.sel&&lineById(S.sel);if(l)linePanel(sh,l);else{S.sel=null;linesSheet(sh)}}
  else if(v==='veh')vehiclesSheet(sh);
  else if(v==='fin')financesSheet(sh);
  else if(v==='ast')assistSheet(sh);
  else if(v==='con')contractsSheet(sh);
  else if(v==='filter')filterSheet(sh);
  else if(v==='taxis')taxisPanel(sh);
  else if(v==='quartier')quartierPanel(sh);
  sh.dataset.v=v;sh.classList.add('open');sh.scrollTop=keep;UI.sig=sheetSig();autoFit();
}
function sheetSig(){
  var v=viewNow();if(!v)return'';
  var f=function(c){return S.money>=c?1:0};
  if(v==='buildp'){var b=S.build;return v+b.stops.length+f(buildCost())}
  if(v==='build')return v+MODE_ORDER.map(function(m){return f(MODES[m].stop*2+firstCost(m))}).join('')+S.lines.length;
  if(v==='lines'){var l=S.sel&&lineById(S.sel);if(!l)return v+(UI.lt||'')+S.day+S.lines.map(function(x){return x.buses.length+':'+Math.round(lineProfit(x)/10)+':'+Math.round(lineFill(x)*20)}).join(',')+(UI.lt==='stops'?nodes.map(function(n){return n.q.length>>1}).join(''):'');
    return v+l.id+l.buses.length+'w'+lineWait(l)+(l.lh?l.lh.length:0)+(UI.upg===l.id?'u'+upgList(l).map(function(u){return (u.owned||u.done||u.bought?1:0)+(S.money>=(u.cost!==undefined?u.cost:u.price)?'y':'n')}).join(''):'')+S.day+f(VT.std.cost)+f(VT.art.cost)+f(VT.tram.cost)+f(VT.metro.cost)+f(VT.train.cost)+Math.floor((l.rev||0)/20)+l.stops.map(function(s){return nodes[s].q.length>18?1:0}).join('')}
  if(v==='taxis')return v+S.taxis.length+f(TAXI.cost)+S.taxiTrips;
  if(v==='veh')return v+S.lines.length+S.taxis.length+S.lines.reduce(function(a,l){return a+l.buses.length},0)+(UI.vtab||'')+Math.floor(S.money/500);
  if(v==='ast')return v+S.day+advisor().map(function(a){return a.k+a.t}).join('|');
  if(v==='fin')return v+S.day+S.hist.length+Math.floor(S.dayRev/200)+S.lines.length;
  if(v==='con'){var zl=zonesRaw();return v+(zl?zl.map(function(z){return (z.open?1:0)+':'+Math.round(pctOf(z.contract&&z.contract.pct))}).join(','):'')}
  if(v==='filter')return v;
  if(v==='quartier'){var n=nodes[UI.q];return n?v+n.q.length+(n.boost>S.time?1:0)+(n.served?1:0)+S.lines.length:v}
  return v;
}
function renderHint(){
  var h=$('#hint'),txt='';
  if(UI.tut>=0)txt='';
  else if(S.build){var md=MODES[S.build.mode],n=S.build.stops.length;
    txt=n<2?tr('Touche les quartiers dans l\u2019ordre pour poser les arrêts.')+(md.rail?' '+tr('Pôles d\u2019affaires uniquement (cercles violets).'):md.road?'':' '+tr('Tracé direct, sous terre.')):tr('Continue de toucher des quartiers, ou valide la ligne.')}
  else if(S.daily&&S.daily.ph==='build'&&!S.lines.length)txt=tr('Relie les départs (repères verts) aux destinations (repères roses), puis lance la pointe.');
  else if(S.daily)txt='';
  else if(!S.lines.length&&!S.taxis.length)txt=(S.sandbox?CITY.name+' · '+tr('bac à sable, argent illimité.')+' ':'')+tr('Touche « Lignes » puis « Nouvelle ligne » pour tracer ta première ligne.');
  h.textContent=txt;h.classList.toggle('show',!!txt);
}
function refreshUI(){renderTabs();renderSheet();renderHint();var q=$('#pausepill');if(q)updateSpeedUI()}
// --- menu ---
function openMenu(){
  S.modal=true;UI.focusBack=document.activeElement;renderMenu();UI.mo=true;$('#modal').classList.add('show');
  var f=$('#mbody').querySelector('button');if(f)try{f.focus({preventScroll:true})}catch(e){}
}
function closeMenu(){
  if(S)S.modal=false;var m=$('#modal'),was=UI.mo;UI.mo=false;m.classList.remove('show');UI.arm=null;
  if(was&&UI.focusBack&&UI.focusBack.focus)try{UI.focusBack.focus({preventScroll:true})}catch(e){}
}
var MENU_TABS=[['bilan','Bilan','euro'],['missions','Missions','trophy'],['villes','Villes','city'],['scores','Scores','trophy'],['reglages','Réglages','menu'],['aide','Aide','help']];
function renderMenu(){
  var m=$('#mbody');clear(m);
  var hd=el('div','mhead');var h2=el('h2','',CITY.name+' · Urbanis');if(S.sandbox){h2.appendChild(document.createTextNode(' '));var bb=el('span','sbbadge','Bac à sable');h2.appendChild(bb)}hd.appendChild(h2);
  hd.appendChild(mbtn('','close','ghost',closeMenu,'Fermer le menu'));m.appendChild(hd);
  var sg=el('div','seg');sg.setAttribute('role','tablist');
  MENU_TABS.forEach(function(t){var b=el('button',UI.menuTab===t[0]?'on':'');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',UI.menuTab===t[0]?'true':'false');b.appendChild(el('span','',t[1]));b.onclick=function(){SFX.click();UI.menuTab=t[0];UI.arm=null;renderMenu()};sg.appendChild(b);if(UI.menuTab===t[0])setTimeout(function(){try{b.scrollIntoView({inline:'center',block:'nearest'})}catch(e){}},0)});
  m.appendChild(sg);
  var body=el('div');m.appendChild(body);
  if(UI.menuTab==='missions')menuMissions(body);else if(UI.menuTab==='villes')menuCities(body);else if(UI.menuTab==='scores')menuScores(body);else if(UI.menuTab==='reglages')menuSettings(body);else if(UI.menuTab==='aide')menuHelp(body);else menuBilan(body);
}
function kv(box,k,v,cls){var r=el('div','kv');r.appendChild(el('span','',k));r.appendChild(el('b',cls||'',v));box.appendChild(r)}
function menuBilan(m){
  var pc=Math.max(0,Math.min(100,S.money/CITY.goal*100));
  kv(m,_t('Objectif ({p} %)',{p:Math.round(pc)}),fmt(S.money)+' / '+fmt(CITY.goal));
  var mt=el('div','meter');var mi=el('i');mi.style.width=pc+'%';mi.style.background='var(--good)';mt.appendChild(mi);m.appendChild(mt);
  m.appendChild(el('h3','','Finances'));
  var wtot=S.lines.reduce(function(a,l){return a+wagesOf(l)},0)+S.taxis.length*taxiWage(),hy=S.hist[S.hist.length-1];
  var tb=el('table','fin');var th=el('thead');var trh=el('tr');['','Recettes','Dépenses','Bénéfice'].forEach(function(x,i){trh.appendChild(el('th',i?'n':'',x))});th.appendChild(trh);tb.appendChild(th);
  var bd=el('tbody');
  function frow(lab,a,b,c,cls){var r=el('tr',cls||'');r.appendChild(el('td','',lab));r.appendChild(el('td','n',a));r.appendChild(el('td','n',b));var cc=el('td','n '+(c.charAt(0)==='+'?'pos':c.charAt(0)==='−'?'neg':''),c);r.appendChild(cc);bd.appendChild(r)}
  frow('Aujourd\u2019hui',fmt(S.dayRev),'—','—');
  // hier : bilan complet (billets + subvention − salaires − entretien − intérêts), identique au journal des finances
  if(hy)frow('Hier',fmt(hy.rev+(hy.sub|0)),sgn(-(hy.wage+(hy.maint|0)+(hy.interest|0))),sgn(hy.net),'tot');else frow('Hier',fmt(0),fmt(0),fmt(0),'tot');
  tb.appendChild(bd);m.appendChild(tb);
  kv(m,'Salaires prévus par jour','−'+fmt(wtot));
  kv(m,'Passagers transportés',nfmt(S.served));
  kv(m,'Passagers perdus',nfmt(S.lost),S.lost>S.served?'neg':'');
  if(S.taxis.length||S.taxiTrips)kv(m,_t('Taxis : {n} courses',{n:S.taxiTrips}),fmt(S.taxiRev));
  m.appendChild(el('h3','','Lignes'));
  if(!S.lines.length)m.appendChild(el('p','note','Aucune ligne pour l\u2019instant.'));
  else{
    var t2=el('table','fin');var h2=el('thead'),r2=el('tr');['Ligne','Véh.','Pass.','Bénéf./j'].forEach(function(x,i){r2.appendChild(el('th',i?'n':'',x))});h2.appendChild(r2);t2.appendChild(h2);var b2=el('tbody');
    S.lines.forEach(function(l){var r=el('tr');var c=el('td');var d=el('span','dot');d.style.background=l.color;c.appendChild(d);c.appendChild(document.createTextNode(lineLabel(l)));r.appendChild(c);r.appendChild(el('td','n',String(l.buses.length)));r.appendChild(el('td','n',nfmt(l.pax)));var p=lineProfit(l);r.appendChild(el('td','n '+(p>=0?'pos':'neg'),sgn(p)));b2.appendChild(r)});
    t2.appendChild(b2);m.appendChild(t2);
  }
  m.appendChild(el('h3','','Tarif des billets'));
  var lab=el('div','kv'),val=el('b','','×'+S.price.toFixed(1));lab.appendChild(el('span','','Plus cher = plus de recettes par trajet, mais moins de passagers.'));lab.appendChild(val);m.appendChild(lab);
  var sl=document.createElement('input');sl.type='range';sl.min='0.5';sl.max='2';sl.step='0.1';sl.value=S.price;sl.setAttribute('aria-label',tr('Tarif des billets'));
  sl.oninput=function(){S.price=parseFloat(sl.value);val.textContent='×'+S.price.toFixed(1)};
  sl.onchange=function(){save()};m.appendChild(sl);
  var row=el('div','row');row.style.marginTop='12px';row.appendChild(mbtn('Reprendre la partie','','pri grow',closeMenu));row.firstChild.style.flex='1';m.appendChild(row);
}
var MPROG={
  m1:function(){return[Math.min(1,S.lines.length),1]},
  m2:function(){return[Math.min(8,servedCount()),8]},
  m3:function(){return[Math.min(300,S.served),300]},
  m4:function(){return[nodes.some(function(n){return S.lines.filter(function(l){return l.stops.indexOf(n.i)>=0}).length>=2})?1:0,1]},
  m9:function(){return[Math.min(3,S.taxis.length),3]},
  m5:function(){return[Math.min(75,Math.round(S.sat*100)),75,'%',S.day<5?_t('dès le jour 5 (jour {d})',{d:S.day}):'']},
  m10:function(){return[S.lines.some(function(l){return l.mode==='tram'})?1:0,1]},
  m6:function(){var m=MISSIONS.filter(function(x){return x.id==='m6'})[0],g=m&&m.goal||20000;return[Math.max(0,Math.min(g,S.money)),g,'€']},
  m11:function(){return[S.lines.some(function(l){return l.mode==='metro'})?1:0,1]},
  m7:function(){return[Math.min(2000,S.served),2000]},
  m12:function(){return[S.lines.some(function(l){return l.mode==='train'})?1:0,1]},
  m8:function(){return[servedCount(),nodes.length]}
};
function menuMissions(m){
  var nd=MISSIONS.filter(function(x){return S.done[x.id]}).length,gain=MISSIONS.reduce(function(a,x){return a+(S.done[x.id]?x.rew:0)},0);
  var s=el('div','row wrap');s.style.marginBottom='6px';s.appendChild(pill(_t('{a} / {b} accomplies',{a:nd,b:MISSIONS.length}),'good','trophy'));s.appendChild(pill(_t('{m} gagnés',{m:fmt(gain)})));m.appendChild(s);
  MISSIONS.slice().sort(function(a,b){return (S.done[a.id]?1:0)-(S.done[b.id]?1:0)}).forEach(function(x){
    var d=!!S.done[x.id],r=el('div','mis'+(d?' done':'')),i=el('span','mi');i.appendChild(icEl(d?'check':'target'));r.appendChild(i);
    var t=el('div','mt');t.appendChild(el('div','',x.txt));
    if(!d&&MPROG[x.id]){var pg=MPROG[x.id](),cur=pg[0],mx=pg[1];
      var lab=pg[2]==='€'?fmt(cur)+' / '+fmt(mx):pg[2]==='%'?cur+' % / '+mx+' %':cur+' / '+mx;
      t.appendChild(el('small','',lab+(pg[3]?' · '+pg[3]:'')));
      var mt=el('div','meter');var mi=el('i');mi.style.width=Math.min(100,cur/mx*100)+'%';mt.appendChild(mi);t.appendChild(mt)}
    else if(d)t.appendChild(el('small','','Accomplie'));
    r.appendChild(t);r.appendChild(el('span','mr','+'+fmt(x.rew)));m.appendChild(r);
  });
}
function menuCities(m){
  m.appendChild(el('p','note','Toutes les villes sont ouvertes. Chaque ville garde sa propre partie.'));
  var pick=UI.sbPick===undefined?!!S.sandbox:UI.sbPick;
  var sr=el('div','sbrow');toggleRow(sr,'Bac à sable','Argent illimité, sans objectif ni faillite · toutes les villes ouvertes',pick,function(){UI.sbPick=!pick});sr.firstChild.style.border='0';sr.firstChild.style.minHeight='40px';sr.firstChild.style.padding='0';m.appendChild(sr);
  CITIES.forEach(function(c,i){
    var locked=i>=PROG.unlocked&&!pick,cur=c.id===CITY.id&&!!S.sandbox===pick,b=el('button','city'+(cur?' cur':''));b.type='button';if(locked)b.disabled=true;
    b.appendChild(el('span','cn',String(i+1)));
    var left=el('span');left.appendChild(el('b','',c.name));left.appendChild(el('small','',c.sub));
    left.appendChild(el('small','',pick?'Sans objectif · construis librement':_t('Objectif {m}',{m:fmt(c.goal)})+' · '+_t('Excellence en {d} j',{d:c.par})+(PROG.best[c.id]?' · '+_t('Record : {d} j',{d:PROG.best[c.id]}):'')));
    b.appendChild(left);
    var st=el('span','st');
    if(locked){st.appendChild(icEl('lock'));st.appendChild(el('div','',_t('Termine {c}',{c:CITIES[i-1].name})))}
    else{if(!pick)st.appendChild(starsEl(stars(c.id),false));st.appendChild(el('div','',cur?'En cours':pick?'Bac à sable':'Jouer'))}
    b.appendChild(st);
    b.onclick=function(){SFX.click();startCity(c.id,pick)};m.appendChild(b);
  });
}
function menuScores(m){
  m.appendChild(el('h3','','Meilleurs scores'));
  CITIES.forEach(function(c,i){
    var r=el('div','scrow');r.appendChild(el('span','cn',String(i+1)));
    var x=el('span','sx');x.appendChild(el('b','',c.name));x.appendChild(el('small','',i>=PROG.unlocked?'Verrouillée':PROG.best[c.id]?_t('Plan de mobilité réalisé en {d} jour{d#|s}',{d:PROG.best[c.id]}):tr('Plan de mobilité pas encore réalisé')));r.appendChild(x);
    var y=el('span','sr2');if(i>=PROG.unlocked)y.appendChild(icEl('lock'));else{y.appendChild(starsEl(stars(c.id),false));y.appendChild(el('div','',_t('Excellence en {d} j',{d:c.par})))}
    r.appendChild(y);m.appendChild(r);
  });
  var L=achList(),n=0;L.forEach(function(a){if(PROG.ach&&PROG.ach[a.id])n++});
  var ah=el('h3','',tr('Succès')+(L.length?' · '+n+'/'+L.length:''));m.appendChild(ah);
  // bouton « Succès » de l'accueil : on arrive directement sur la liste des succès
  if(UI.achFocus){UI.achFocus=0;setTimeout(function(){try{ah.scrollIntoView({block:'start'})}catch(e){}},60)}
  if(!L.length){m.appendChild(el('p','note','Les succès arrivent bientôt.'));return}
  var g=el('div','achg');
  L.forEach(function(a){
    var on=!!(PROG.ach&&PROG.ach[a.id]),d=el('div','ach'+(on?' on':''));
    var ic=el('span','ai');if(on)ic.appendChild(icEl(SVG[a.icon]?a.icon:'trophy'));else ic.appendChild(icEl('lock'));d.appendChild(ic);
    d.appendChild(el('b','',tr(a.name||a.id)));d.appendChild(el('small','',on||!a.hidden?tr(a.desc||''):'???'));
    d.setAttribute('aria-label',tr(a.name||a.id)+(on?' · '+tr('débloqué'):' · '+tr('verrouillé')));g.appendChild(d);
  });
  m.appendChild(g);
}
function renderCities(){UI.menuTab='villes';renderMenu()}
function toggleRow(box,label,sub,on,fn){
  var b=el('button','tog');b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',on?'true':'false');
  var t=el('span','t',label);if(sub)t.appendChild(el('small','',sub));b.appendChild(t);b.appendChild(el('span','sw'));
  b.onclick=function(){fn();renderMenu()};box.appendChild(b);
}
function applySettings(){$('#app').classList.toggle('calm',!!PROG.calm)}
function menuSettings(m){
  m.appendChild(el('h3','','Langue'));var lr=langRow();lr.style.justifyContent='flex-start';m.appendChild(lr);
  m.appendChild(mbtn('Écran d\u2019accueil','city','block',function(){closeMenu();openHome()}));
  toggleRow(m,'Son','Effets sonores',soundOn,function(){soundOn=!soundOn;PROG.sound=soundOn;saveProg();if(soundOn){unlockAudio();SFX.click()}});
  toggleRow(m,'Animations réduites','Moins de mouvements dans l\u2019interface',!!PROG.calm,function(){PROG.calm=!PROG.calm;saveProg();applySettings()});
  toggleRow(m,'Astuces','Conseils dans le résumé de fin de journée',PROG.tips!==false,function(){PROG.tips=PROG.tips===false;saveProg()});
  m.appendChild(el('h3','','Partie'));
  var armed=UI.arm==='reset';
  if(S.daily){var dr=mbtn('Recommencer le défi','refresh','warn block',function(){closeMenu();startDaily(S.daily.n)});m.appendChild(dr);m.appendChild(el('p','note','Le défi repart de zéro, avec le même budget. Ta partie en mode Ville n\u2019est pas touchée.'));return}
  var rst=mbtn(armed?_t('Confirmer : tout effacer à {c} ?',{c:CITY.name}):_t('Recommencer {c}',{c:CITY.name}),'trash','warn block'+(armed?' arm':''),function(){
    if(!armed){UI.arm='reset';clearTimeout(armT);armT=setTimeout(function(){UI.arm=null;if(S.modal&&UI.menuTab==='reglages')renderMenu()},5000);renderMenu();return}
    clearTimeout(armT);UI.arm=null;if(S.daily){closeMenu();startDaily(S.daily.n);return}clearSave();closeMenu();newGame();UI.sheet=null;refreshUI();toast(_t('Nouvelle partie à {c}',{c:CITY.name}))
  });m.appendChild(rst);
  m.appendChild(el('p','note',armed?'Touche encore pour confirmer : la partie de cette ville sera perdue (tes mentions et records sont conservés).':'Efface la partie en cours de cette ville. Les autres villes, tes mentions et tes records sont conservés.'));
}
function menuHelp(m){
  var b=mbtn('Revoir le guide rapide','help','pri block',function(){closeMenu();startTutorial()});m.appendChild(b);
  m.appendChild(el('h3','','Astuces'));
  var ul=el('ul','tipl');TIPS.forEach(function(t){var li=el('li');li.appendChild(icEl('bulb'));li.appendChild(el('span','',t));ul.appendChild(li)});m.appendChild(ul);
  if(!('ontouchstart' in window)){
    m.appendChild(el('h3','','Raccourcis clavier'));
    [['Espace','Pause / reprendre'],['1 · 2 · 3','Vitesse du jeu'],['Échap','Fermer / annuler'],['C','Construire'],['L','Lignes'],['T','Taxis'],['M','Menu']].forEach(function(r){var k=el('div','kv');var a=el('span');a.appendChild(el('kbd','',r[0]));k.appendChild(a);k.appendChild(el('span','',r[1]));m.appendChild(k)});
  }
}
// --- carte & gestes ---
function pointerNode(cx,cy){
  var r=cv.getBoundingClientRect(),k=scale*view.z,x=(cx-r.left-ox-view.px)/k,y=(cy-r.top-oy-view.py)/k,best=-1,bd=34/k;
  nodes.forEach(function(n){var d=Math.hypot(n.x-x,n.y-y);if(d<bd){bd=d;best=n.i}});
  return best;
}
function nodeScreen(i){var k=scale*view.z,n=nodes[i],r=cv.getBoundingClientRect();return{x:ox+view.px+n.x*k,y:oy+view.py+n.y*k,cx:r.left+ox+view.px+n.x*k,cy:r.top+oy+view.py+n.y*k}}
function tap(cx,cy){
  if(S.modal||S.ovl)return;
  var i=pointerNode(cx,cy);
  if(i<0){if(!S.build)closeSheet();return}
  if(nodeLocked(i)){lockedTap(i);return}
  if(S.build){
    var s=S.build.stops,li=s.indexOf(i);
    if(li>=0){if(li===s.length-1){s.pop();SFX.click();refreshUI()}else err('Arrêt déjà sur cette ligne');return}
    if(MODES[S.build.mode].rail&&!nodes[i].rail){err('Le train ne dessert que les pôles d\u2019affaires (cercles violets)');return}
    s.push(i);SFX.click();refreshUI();
  }else{
    UI.q=i;UI.sheet='quartier';S.sel=null;SFX.click();refreshUI();
  }
}
var ptrs={},nptr=0,moved=false,start=null,pinch0=null;
function pinchState(){
  var ids=Object.keys(ptrs),a=ptrs[ids[0]],b=ptrs[ids[1]];
  return{cx:(a.x+b.x)/2,cy:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)||1};
}
cv.addEventListener('pointerdown',function(e){
  unlockAudio();try{cv.setPointerCapture(e.pointerId)}catch(x){}
  if(!ptrs[e.pointerId])nptr++;
  ptrs[e.pointerId]={x:e.clientX,y:e.clientY};
  if(nptr===1){start={x:e.clientX,y:e.clientY};moved=false}else if(nptr===2){moved=true;pinch0=pinchState()}
});
cv.addEventListener('pointermove',function(e){
  var p=ptrs[e.pointerId];if(!p)return;
  var dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
  if(nptr===1){
    if(!moved&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)moved=true;
    if(moved){view.px+=dx;view.py+=dy;userMoved()}
  }else if(nptr===2&&pinch0){
    var st=pinchState(),r=cv.getBoundingClientRect();
    view.px+=st.cx-pinch0.cx;view.py+=st.cy-pinch0.cy;
    zoomAt(st.cx-r.left,st.cy-r.top,st.d/pinch0.d);pinch0=st;userMoved();
  }
});
function endPtr(e){
  if(!ptrs[e.pointerId])return;
  var wasTap=nptr===1&&!moved&&e.type==='pointerup';
  delete ptrs[e.pointerId];nptr=Object.keys(ptrs).length;pinch0=null;
  if(wasTap)tap(e.clientX,e.clientY);
}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('wheel',function(e){e.preventDefault();userMoved();var r=cv.getBoundingClientRect();zoomAt(e.clientX-r.left,e.clientY-r.top,e.deltaY<0?1.15:0.87)},{passive:false});
// --- vitesse, HUD, clavier ---
function setSpeed(v){
  if(v>0)UI.prevSpeed=v;S.speed=v;SFX.click();updateSpeedUI();
}
// pointe / jour-nuit dans le HUD
function hudExtra(c){
  var pm=S.daily?(S.daily.ph==='run'?1.5:1):peakMult(),lv=pm>1.35?2:pm>1.02?1:0,nt=darkness()>0.5?1:0;
  if(c.pk!==lv){c.pk=lv;var p=$('#peak');p.hidden=!lv;p.textContent=tr('Pointe');p.classList.toggle('hi',lv===2);p.title=_t('Heure de pointe : affluence ×{x}',{x:nfmt(pm,{maximumFractionDigits:1})});p.setAttribute('aria-label',tr('Heure de pointe'))}
  if(c.nt!==nt){c.nt=nt;var f=$('#phi');clear(f);f.appendChild(icEl(nt?'moon':'sun'));f.classList.toggle('night',!!nt);f.title=nt?'Nuit':'Jour'}
}
// succès (liste définie côté simulation : window.TM_ACH = [{id,name,desc,icon}], débloqués dans PROG.ach)
function achList(){var a=window.TM_ACH;return Array.isArray(a)?a:[]}
function achToast(id){
  UI.achShown=UI.achShown||{};if(UI.achShown[id])return;UI.achShown[id]=1;
  var a=achList().filter(function(x){return x.id===id})[0];
  toast(_t('Succès débloqué : {a}',{a:a&&a.name?tr(a.name):String(id)}),'ach');try{SFX.mission()}catch(e){}
}
window.achToast=achToast;
function achScan(){var o=PROG.ach;if(!o||typeof o!=='object')return;for(var k in o)if(o[k]&&!(UI.achShown&&UI.achShown[k]))achToast(k)}
function achPrime(){UI.achShown={};var o=PROG.ach;if(o&&typeof o==='object')for(var k in o)if(o[k])UI.achShown[k]=1}
// événements : bannière au démarrage + pastille sur le quartier (uniquement si S.evt.kind est défini)
var evEl=null;
function evLabel(ev){
  if(!ev)return '';var k=ev.kind||ev.type,nm=function(i){return nodes[i]?nodes[i].name:''},l=ev.line!=null?lineById(ev.line):null;
  switch(k){
    case 'pic':return _t('{e} à {n} : affluence ×3',{e:xmasOn()&&ev.type==='com'?tr('Marché de Noël'):tid('evt.'+ev.type,tr(EVT[ev.type]||'Événement')),n:nm(ev.node)});
    case 'match':return ev.ph?_t('Fin du match à {n} : retour massif vers {d}',{n:nm(ev.node),d:nm(ev.dest)}):_t('Match au stade de {n} : afflux de supporters',{n:nm(ev.node)});
    case 'greve':return _t('Grève : {l} à l\u2019arrêt',{l:l?lineLabel(l):String(ev.line)});
    case 'travaux':return _t('Travaux entre {a} et {b} : vitesse /2',{a:nm(ev.a),b:nm(ev.b)});
    case 'panne':{var b=l&&l.buses[ev.vi];return _t('Panne sur {l} : un véhicule immobilisé ({v})',{v:b?lcm(tr(VT[b.type].lab)):tr('véhicule'),l:l?lineLabel(l):String(ev.line)})}
    case 'meteo':return _t('Pluie : taxis très demandés, bus plus lents');
  }
  return tr(ev.label||'Événement');
}
function evFrame(k){
  var ev=S.evt;
  if(ev&&ev.kind&&nodes[ev.node]){
    var key=ev.node+':'+ev.until+':'+ev.kind;
    if(UI.evK!==key){UI.evK=key}
    if(!evEl){evEl=el('div','evb');evEl.appendChild(icEl('bolt'));evEl.appendChild(el('span'));$('#marks').appendChild(evEl)}
    var n=nodes[ev.node],rem=Math.max(0,Math.ceil(ev.until-S.time)),t=rem+' s';
    if(evEl.dataset.t!==t){evEl.dataset.t=t;evEl.lastChild.textContent=t}
    evEl.title=evLabel(ev);evEl.style.display='';evEl.style.transform='translate('+(ox+view.px+n.x*k).toFixed(1)+'px,'+(oy+view.py+n.y*k).toFixed(1)+'px)';
  }else{if(ev===null||!ev||!ev.kind)UI.evK='';if(evEl)evEl.style.display='none'}
}
var markEls=[],ringEl=null;
function uiFrame(){
  var box=$('#marks'),k=scale*view.z,list=[],i;
  if(S.build&&!S.modal)S.build.stops.forEach(function(s,j){list.push([s,j+1])});
  for(i=0;i<list.length;i++){
    var m=markEls[i];if(!m){m=el('div','nb');box.appendChild(m);markEls[i]=m}
    var n=nodes[list[i][0]],x=ox+view.px+n.x*k,y=oy+view.py+n.y*k;
    if(m.dataset.t!==String(list[i][1])){m.textContent=list[i][1];m.dataset.t=list[i][1]}
    m.style.background=S.build.color;m.style.display='';m.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';
  }
  for(;i<markEls.length;i++)markEls[i].style.display='none';
  if(UI.q>=0&&UI.sheet==='quartier'&&!S.build){
    if(!ringEl){ringEl=el('div','qring');box.appendChild(ringEl)}
    var q=nodes[UI.q];ringEl.style.display='';ringEl.style.transform='translate('+(ox+view.px+q.x*k).toFixed(1)+'px,'+(oy+view.py+q.y*k).toFixed(1)+'px)';
  }else if(ringEl)ringEl.style.display='none';
  if(UI.vt){
    var T=UI.vt,calm=PROG.calm;
    if(calm||(Math.abs(T.z-view.z)<0.004&&Math.abs(T.px-view.px)<0.6&&Math.abs(T.py-view.py)<0.6)){view.z=T.z;view.px=T.px;view.py=T.py;UI.vt=null}
    else{view.z+=(T.z-view.z)*0.25;view.px+=(T.px-view.px)*0.25;view.py+=(T.py-view.py)*0.25}
  }
  evFrame(k);dailyMarks(box,k);dailyBar();tutTick();alertFrame();
  UI.sigT+=1;
  if(UI.sigT>=15){UI.sigT=0;achScan();var ae=document.activeElement,typing=ae&&ae.tagName==='INPUT'&&ae.type==='search';if(!typing&&(!S.modal&&!S.ovl||UI.tut>=0)){var s=sheetSig();if(s!==UI.sig)renderSheet()}var bal=UI.sheet==='fin'&&!S.sandbox&&document.querySelector('#sheet .bal');if(bal){var bt=fmt(S.money);if(bal.textContent!==bt)bal.textContent=bt}updateSpeedUI();if(UI.card==='obj'&&(UI.objT=(UI.objT|0)+1)%6===0)renderObj()}
}
function uiReset(){
  UI.sheet=null;UI.q=-1;UI.from=-1;UI.arm=null;UI.sig='';UI.vt=null;UI.fit=false;UI.moved=false;clearToasts();hideDayCard();var s=$('#sheet');if(s)s.dataset.v='';
  if(UI.tut>=0)endTutorial();
}
function anyDialog(){return !!(UI.ov||UI.mo||UI.home)}
function bindUI(){
  $('#zin').appendChild(icEl('zoomin'));$('#zout').appendChild(icEl('zoomout'));
  $('#zin').onclick=function(){userMoved();zoomAt(cw/2,ch/2,1.3);SFX.click()};
  $('#zout').onclick=function(){userMoved();zoomAt(cw/2,ch/2,0.77);SFX.click()};
  $('#rz').appendChild(icEl('compass'));$('#rz').onclick=function(){UI.vt=null;UI.fit=false;resetView();UI.moved=false;autoFit();SFX.click()};
  [['#gear','gear'],['#mPlus','plus'],['#bPot','target'],['#bFil','filter'],['#bObj','checklist'],['#bCon','contract'],['#bLines','route'],['#bVeh','bus'],['#bFin','dollar'],['#bAst','bulb'],['#zonesP','lock']].forEach(function(x){var e=$(x[0]);if(e)e.appendChild(icEl(x[1]))});
  $('#gear').onclick=function(){SFX.click();openMenu()};
  $('#mPlus').onclick=function(){SFX.click();openTab('fin')};$('#zonesP').onclick=function(){SFX.click();openTab('con')};
  $('#bPot').onclick=function(){toggleCard('pot')};$('#bObj').onclick=function(){toggleCard('obj')};
  $('#bFil').onclick=function(){SFX.click();openTab('filter')};
  ['con','lines','veh','fin','ast'].forEach(function(id){$('#b'+id.charAt(0).toUpperCase()+id.slice(1)).onclick=function(){SFX.click();openTab(id)}});
  var sb=document.querySelectorAll('#speed button');
  if(!sb.length)return;
  sb[0].appendChild(icEl('pause'));sb[1].appendChild(icEl('play'));sb[2].appendChild(icEl('ff'));
  sb[0].onclick=function(){setSpeed(0)};sb[1].onclick=function(){setSpeed(1)};sb[2].onclick=function(){setSpeed(S.speed===2?3:2)};
  document.addEventListener('pointerup',function(e){if(e.pointerType==='mouse'){var a=document.activeElement;if(a&&a.tagName==='BUTTON'&&a.blur)a.blur()}});
  document.addEventListener('keydown',function(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    var k=e.key,tg=e.target&&e.target.tagName;
    if(k==='Tab'&&anyDialog()){
      var box=UI.mo?$('#mbody'):(UI.home&&!UI.ov?$('#homeBody'):$('#ovBody')),f=[].slice.call(box.querySelectorAll('button:not([disabled]),input'));
      if(f.length){var i=f.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();f[f.length-1].focus()}else if(!e.shiftKey&&(i<0||i===f.length-1)){e.preventDefault();f[0].focus()}}
      return;
    }
    if(k==='Escape'){
      if(UI.tut>=0)endTutorial();
      else if(UI.mo)closeMenu();
      else if(UI.ov){}
      else if(S.build)cancelBuild();
      else if(UI.dc)hideDayCard();
      else closeSheet();
      return;
    }
    if(tg==='INPUT'||anyDialog()||UI.tut>=0)return;
    if(k===' '||k==='Spacebar'){e.preventDefault();setSpeed(S.speed===0?(UI.prevSpeed||1):0)}
    else if(k==='1'||k==='2'||k==='3')setSpeed(+k);
    else if(k==='0')setSpeed(0);
    else if(k==='c'||k==='C')openTab('build');
    else if(k==='l'||k==='L')openTab('lines');
    else if(k==='t'||k==='T')openTab('taxis');
    else if(k==='m'||k==='M')openMenu();
    else if(k==='v'||k==='V')openTab('veh');else if(k==='f'||k==='F')openTab('fin');else if(k==='k'||k==='K')openTab('con');
  });
  document.querySelectorAll('.ov').forEach(function(o){o.addEventListener('pointerdown',function(e){if(e.target===o&&o.id==='modal')closeMenu()})});
}

// =====================================================================
// NOUVELLE UI (thème sombre) : HUD, boutons flottants, cartes, feuilles
// Tout est UI : les systèmes absents (window.TM_X.*) masquent leur section.
// =====================================================================
function X(){var x=window.TM_X;return x&&typeof x==='object'?x:null}
function xget(path){var o=X(),p=path.split('.');for(var i=0;o&&i<p.length;i++)o=o[p[i]];return o}
function xcall(path,def){
  try{var o=X(),p=path.split('.'),i;for(i=0;o&&i<p.length-1;i++)o=o[p[i]];var f=o&&o[p[p.length-1]];
    return typeof f==='function'?f.apply(o,[].slice.call(arguments,2)):def}catch(e){return def}
}
function faceOf(v){return v>=65?['smile','']:v>=40?['meh','mid']:['sad','low']}
function faceEl(v,cls){var f=faceOf(v),s=el('span',(cls||'fc')+(f[1]?' '+f[1]:''));s.appendChild(icEl(f[0]));return s}
function gmClock(){var m=Math.floor(dayPhase()*1440)%1440;return ('0'+Math.floor(m/60)).slice(-2)+':'+('0'+(m%60)).slice(-2)}
function lblEl(l,cls){var s=el('span','lbl'+(cls?' '+cls:''),lineLabel(l));s.style.background=l.color;s.style.textShadow='0 1px 1px rgba(0,0,0,.35)';return s}
function lineFill(l){var t=0,c=0;l.buses.forEach(function(b){t+=b.load.length;c+=capOf(l,b)});return c?t/c:0}
function stopSat(n){return Math.round(Math.max(0,Math.min(1,1-n.q.length/30))*100)}
function lineSatV(l){var w=lineWait(l);return Math.round(Math.max(0,Math.min(1,1-w/l.stops.length/30))*100)}
function lineFreq(l){
  var len=0;l.legs.forEach(function(g){len+=g.len});var sp=MODES[l.mode].speed*pxKm||1;
  var T=2*len/sp+2*l.stops.length*MODES[l.mode].dwell,iv=T/Math.max(1,l.buses.length);
  return Math.max(1,Math.round(iv));
}
function lineBad(l){var early=lineEarly(l);return(!early&&lineProfit(l)<0)||lineFill(l)>0.92||lineSatV(l)<40}
function servedNode(n){return S.lines.some(function(l){return l.stops.indexOf(n.i)>=0})}
function stopLines(n){return S.lines.filter(function(l){return l.stops.indexOf(n.i)>=0})}
function centerOn(i){
  var n=nodes[i];if(!n)return;var z=Math.max(view.z,1.5);UI.moved=true;UI.fit=false;
  UI.vt={z:z,px:cw/2-ox-n.x*scale*z,py:ch*0.32-oy-n.y*scale*z};
}
function shHead(box,title,right,sub){
  var g=el('div','grab');box.appendChild(g);
  var y0=null;g.style.touchAction='none';g.style.padding='6px 0';g.style.backgroundClip='content-box';
  g.onpointerdown=function(e){y0=e.clientY;try{g.setPointerCapture(e.pointerId)}catch(x){}};
  g.onpointermove=function(e){if(y0!==null&&e.clientY-y0>50){y0=null;closeSheet()}};
  g.onpointerup=function(){y0=null};
  var h=el('div','sh'),t=el('div');t.appendChild(el('h2','',title));if(sub)t.appendChild(el('div','sub',sub));h.appendChild(t);
  var r=el('div','sp');if(right)r.appendChild(right);
  var x=el('button','bigx');x.type='button';x.setAttribute('aria-label',tr('Fermer'));x.appendChild(icEl('close'));x.onclick=function(){SFX.click();closeSheet()};r.appendChild(x);
  h.appendChild(r);box.appendChild(h);
}
function seg2(box,items,cur,fn){
  var g=el('div','seg2');g.setAttribute('role','tablist');
  items.forEach(function(t){var b=el('button',cur===t[0]?'on':'');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',cur===t[0]?'true':'false');
    if(t[2])b.appendChild(icEl(t[2]));b.appendChild(el('span','',t[1]));if(t[3])b.appendChild(el('small','',t[3]));
    b.onclick=function(){SFX.click();fn(t[0])};g.appendChild(b)});
  box.appendChild(g);return g;
}
function emptyEl(txt){return el('div','empty',txt)}
function chipE(txt,cls,icn){var c=el('span','chp'+(cls?' '+cls:''));c.appendChild(document.createTextNode(tr(txt)));if(icn)c.appendChild(icEl(icn));return c}
function vehCanvas(type,color,w,h){
  var c=document.createElement('canvas'),d=2;c.width=w*d;c.height=h*d;c.style.width=w+'px';c.style.height=h+'px';
  try{var g=c.getContext('2d');g.scale(d,d);g.translate(w/2,h/2);
    var L=type==='taxi'?14:VT[type].len,Wd=type==='taxi'?7.2:VT[type].w,k=Math.min((w-4)/L,(h-4)/(Wd*1.0));g.scale(k,k);
    if(type==='taxi')paintTaxi(g,false);else{
      paintVeh(g,type,color,0,false)}
  }catch(e){}
  return c;
}

// illustration de profil d'un modèle (SVG dessiné par le jeu, aucune image externe)
function safeCol(c){return typeof c==='string'&&/^#[0-9a-fA-F]{3,8}$/.test(c)?c:'#3b82c4'}
function sideSVG(type,color){
  var col=safeCol(color),o=[];
  if(type==='taxi'){
    return '<svg viewBox="0 0 120 56" xmlns="http://www.w3.org/2000/svg"><ellipse cx="60" cy="50" rx="50" ry="3.5" fill="rgba(0,0,0,.18)"/>'+
      '<path d="M10 40 L12 28 Q14 24 22 24 L36 24 L46 12 Q48 10 54 10 L76 10 Q82 10 86 14 L96 24 L104 25 Q110 26 110 32 L110 40 Z" fill="#f7c325"/>'+
      '<path d="M50 14 L74 14 Q78 14 80 17 L86 24 L42 24 Z" fill="#cfe6f5" stroke="#1f2933" stroke-width="1"/><path d="M63 14 L63 24" stroke="#1f2933" stroke-width="1.6"/>'+
      '<rect x="52" y="5" width="14" height="5" rx="1.5" fill="#1f2933"/><rect x="12" y="32" width="98" height="3" fill="rgba(0,0,0,.15)"/>'+
      '<circle cx="32" cy="42" r="7" fill="#1d2329"/><circle cx="32" cy="42" r="3" fill="#9aa3ab"/><circle cx="90" cy="42" r="7" fill="#1d2329"/><circle cx="90" cy="42" r="3" fill="#9aa3ab"/>'+
      '<rect x="105" y="29" width="5" height="3" rx="1" fill="#fff3b0"/></svg>';
  }
  var v=VT[type],d=v.sd||{h:28},rail=v.mode!=='bus',n=v.cars,Lp=Math.round(v.len*4),H=d.h,wr=rail?4.2:Math.min(6.2,H*0.23),top=8+(d.roof?6:0),gy=top+H+wr+1,gap=4,carL=(Lp-(n-1)*gap)/n,X0=8,W=Lp+16,VH=gy+wr+5;
  o.push('<svg viewBox="0 0 '+W+' '+VH+'" xmlns="http://www.w3.org/2000/svg">');
  o.push('<ellipse cx="'+(W/2)+'" cy="'+(gy+wr+1)+'" rx="'+(Lp/2+4)+'" ry="3.2" fill="rgba(0,0,0,.18)"/>');
  var rx=d.nose==='round'||d.nose==='pano'?9:d.nose==='van'?6:d.nose==='train'?6:4;
  for(var i=n-1;i>=0;i--){
    var x0=X0+(n-1-i)*(carL+gap),x1=x0+carL,front=i===0,y0=top,y1=top+H;
    if(i<n-1)o.push('<rect x="'+(x0-gap-0.5)+'" y="'+(y0+4)+'" width="'+(gap+1)+'" height="'+(H-7)+'" fill="#2a333c"/>');
    // caisse
    if(front&&d.nose==='train')o.push('<path d="M'+x0+' '+(y0+rx)+' Q'+x0+' '+y0+' '+(x0+rx)+' '+y0+' L'+(x1-22)+' '+y0+' Q'+(x1-6)+' '+y0+' '+x1+' '+(y0+H*0.55)+' L'+x1+' '+y1+' L'+x0+' '+y1+' Z" fill="'+col+'"/>');
    else if(front&&d.nose==='van')o.push('<path d="M'+x0+' '+(y0+rx)+' Q'+x0+' '+y0+' '+(x0+rx)+' '+y0+' L'+(x1-14)+' '+y0+' L'+x1+' '+(y0+H*0.42)+' L'+x1+' '+y1+' L'+x0+' '+y1+' Z" fill="'+col+'"/>');
    else o.push('<rect x="'+x0+'" y="'+y0+'" width="'+carL+'" height="'+H+'" rx="'+(front||i===n-1?rx:3)+'" fill="'+col+'"/>');
    o.push('<rect x="'+(x0+1)+'" y="'+(y0+1)+'" width="'+(carL-2)+'" height="'+(H*0.12)+'" rx="2" fill="rgba(255,255,255,.28)"/>');
    o.push('<rect x="'+x0+'" y="'+(y1-H*0.2)+'" width="'+carL+'" height="'+(H*0.2)+'" fill="rgba(0,0,0,.2)"/>');
    // vitres (1 ou 2 niveaux) et portes
    var fw=front?(d.nose==='pano'?22:14):4,rows=d.dk===2?[[0.12,0.27],[0.5,0.27]]:[[0.17,0.36]],wx0=x0+5,wx1=x1-fw-2,nw=Math.max(2,Math.floor((wx1-wx0)/12)),ww=(wx1-wx0)/nw;
    rows.forEach(function(r){for(var q=0;q<nw;q++)o.push('<rect x="'+(wx0+q*ww+1).toFixed(1)+'" y="'+(y0+H*r[0]).toFixed(1)+'" width="'+(ww-2).toFixed(1)+'" height="'+(H*r[1]).toFixed(1)+'" rx="1.6" fill="#cfe6f5" stroke="rgba(0,0,0,.35)" stroke-width=".6"/>')});
    var doors=carL>70?[0.3,0.66]:[0.42];if(v.mode==='bus'&&front)doors=carL>70?[0.25,0.62]:[0.18,0.62];
    doors.forEach(function(f){var dx=x0+carL*f;o.push('<rect x="'+dx.toFixed(1)+'" y="'+(y0+H*0.15).toFixed(1)+'" width="9" height="'+(H*0.82).toFixed(1)+'" rx="1.2" fill="rgba(20,28,36,.55)"/><rect x="'+(dx+1.2).toFixed(1)+'" y="'+(y0+H*0.19).toFixed(1)+'" width="6.6" height="'+(H*0.36).toFixed(1)+'" fill="#b7d6ec"/><path d="M'+(dx+4.5).toFixed(1)+' '+(y0+H*0.15).toFixed(1)+'V'+(y0+H*0.97).toFixed(1)+'" stroke="rgba(0,0,0,.4)" stroke-width=".7"/>')});
    if(front){
      if(d.nose==='pano')o.push('<rect x="'+(x1-21)+'" y="'+(y0+H*0.12)+'" width="19" height="'+(H*0.5)+'" rx="7" fill="#9cc6e4" stroke="rgba(0,0,0,.35)" stroke-width=".6"/>');
      else if(d.nose==='train')o.push('<path d="M'+(x1-20)+' '+(y0+H*0.14)+' L'+(x1-10)+' '+(y0+H*0.14)+' Q'+(x1-4)+' '+(y0+H*0.2)+' '+(x1-2)+' '+(y0+H*0.48)+' L'+(x1-20)+' '+(y0+H*0.48)+' Z" fill="#1f2a35"/>');
      else if(d.nose==='van')o.push('<path d="M'+(x1-13)+' '+(y0+H*0.12)+' L'+(x1-3)+' '+(y0+H*0.46)+' L'+(x1-13)+' '+(y0+H*0.46)+' Z" fill="#1f2a35"/>');
      else o.push('<rect x="'+(x1-12)+'" y="'+(y0+H*0.1)+'" width="10" height="'+(H*(d.nose==='bus'?0.62:0.5))+'" rx="2.5" fill="#1f2a35"/>');
      o.push('<rect x="'+(x1-4)+'" y="'+(y1-H*0.3)+'" width="3.5" height="3" rx="1" fill="#fff3b0"/>');
      if(v.mode==='bus')o.push('<rect x="'+(x1-16)+'" y="'+(y0+2)+'" width="13" height="4" rx="1" fill="#1f2933"/><rect x="'+(x1-15)+'" y="'+(y0+3)+'" width="11" height="2" fill="#ffb347"/>');
    }
    if(i===n-1)o.push('<rect x="'+(x0+0.5)+'" y="'+(y1-H*0.3)+'" width="3" height="3" rx="1" fill="#ff5a5a"/>');
    // roues ou bogies
    if(rail){[0.17,0.83].forEach(function(f){var bx=x0+carL*f;o.push('<rect x="'+(bx-9)+'" y="'+(y1-1)+'" width="18" height="4" rx="1.5" fill="#2a333c"/><circle cx="'+(bx-5)+'" cy="'+gy+'" r="'+wr+'" fill="#1d2329"/><circle cx="'+(bx+5)+'" cy="'+gy+'" r="'+wr+'" fill="#1d2329"/><circle cx="'+(bx-5)+'" cy="'+gy+'" r="1.5" fill="#9aa3ab"/><circle cx="'+(bx+5)+'" cy="'+gy+'" r="1.5" fill="#9aa3ab"/>')})}
    else{var wf=n>1&&i===n-1?[0.78]:n>1?[0.2,0.8]:[0.2,0.78];wf.forEach(function(f){var bx=x0+carL*f;o.push('<circle cx="'+bx.toFixed(1)+'" cy="'+gy+'" r="'+(wr+1.2)+'" fill="'+col+'"/><circle cx="'+bx.toFixed(1)+'" cy="'+gy+'" r="'+wr+'" fill="#1d2329"/><circle cx="'+bx.toFixed(1)+'" cy="'+gy+'" r="2.4" fill="#9aa3ab"/>')})}
    // toit
    if(d.roof==='batt')o.push('<rect x="'+(x0+carL*0.2)+'" y="'+(y0-5)+'" width="'+(carL*0.5)+'" height="5" rx="2" fill="#d7dde2" stroke="rgba(0,0,0,.25)" stroke-width=".6"/><path d="M'+(x0+carL*0.47)+' '+(y0-4.4)+' l-2 2.4 h2 l-1.2 2.2 3.2-3.1 h-2 l1.2-1.5z" fill="#2fa36b"/>');
    if(d.roof==='pant'&&i===(n>2?1:0)){var px=x0+carL*0.5;o.push('<rect x="'+(px-8)+'" y="'+(y0-2)+'" width="16" height="2" fill="#7d8792"/><path d="M'+(px-6)+' '+(y0-2)+' L'+(px+2)+' '+(y0-7)+' L'+(px-3)+' '+(y0-11)+' M'+(px-8)+' '+(y0-11)+' H'+(px+4)+'" stroke="#9aa4ae" stroke-width="1.4" fill="none"/>')}
  }
  if(rail)o.push('<rect x="2" y="'+(gy+wr)+'" width="'+(W-4)+'" height="1.6" fill="#8a8f96"/>');
  o.push('</svg>');return o.join('');
}
function vehSide(type,color,w,h){var e=el('span','vimg');e.style.width=w+'px';e.style.height=h+'px';e.innerHTML=sideSVG(type,color);var sv=e.firstChild;if(sv){sv.setAttribute('width','100%');sv.setAttribute('height','100%');sv.setAttribute('role','img');sv.setAttribute('aria-label',type==='taxi'?tr('Taxi'):tr(VT[type].lab))}return e}
// ---------- HUD ----------
function hudNew(){
  var c=UI.hudC,t,sb=!!S.sandbox;
  t=gmClock();if(c.ck!==t){c.ck=t;$('#clock').textContent=t}
  t=sb?'\u221E':fmt(S.money);if(c.m!==t){c.m=t;var m=$('#money');m.textContent=t;m.classList.toggle('neg',!sb&&S.money<0)}
  t=sb?_t('Bac à sable · J{d}',{d:S.day}):S.daily?_t('Défi n°{n}',{n:S.daily.n}):_t('Jour {d}',{d:S.day});if(c.d!==t){c.d=t;$('#dayLbl').textContent=t}
  var df=S.daily?(S.daily.ph==='build'?0:Math.min(1,(S.time-S.daily.t0)/DLY.dur)):Math.max(0,Math.min(1,dayPhase())),dp=Math.round(df*200)/2;if(c.dp!==dp){c.dp=dp;$('#dayBar').style.width=dp+'%'}
  var sp=Math.round(S.sat*100);
  if(c.s!==sp){c.s=sp;var f=faceOf(sp),sf=$('#satf');clear(sf);sf.appendChild(icEl(f[0]));sf.className='satf '+f[1];var se=$('#sat');se.textContent=sp+' %';se.className=sp>=65?'good':sp>=40?'mid':'low'}
  var zl=zonesRaw(),zc=zl?zl.filter(function(z){return z.open}).length+'/'+zl.length:'',zp=$('#zonesP');
  if(c.zp!==zc){c.zp=zc;zp.hidden=!zl;clear(zp);if(zl){zp.appendChild(icEl('lock'));zp.appendChild(document.createTextNode(' '+zc));zp.setAttribute('aria-label',_t('Zones ouvertes : {z}',{z:zc}))}}
  zoneWatch();
  hudExtra(c);
  var xm=xmasOn()&&!PROG.calm&&GFX.fx!==false;if(c.xm!==xm){c.xm=xm;$('#app').classList.toggle('xmas',xm)}
  var dl=!!S.daily,db=!!(S.daily&&S.daily.ph==='build');if(c.dl!==dl||c.db!==db){c.dl=dl;c.db=db;var ap=$('#app');ap.classList.toggle('daily',dl);ap.classList.toggle('dbuild',db)}
  if(c.ob!==S.sandbox){c.ob=S.sandbox;var bo=$('#bObj');bo.classList.toggle('sbx',!!S.sandbox)}
}
function updateSpeedUI(){
  var b=document.querySelectorAll('#speed button');
  b.forEach(function(x){var v=+x.dataset.s,on=v===0?S.speed===0:v===1?S.speed===1:S.speed>=2;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
  if(b.length>2){var lab=b[2].querySelector('.x3');if(S.speed===3){if(!lab){lab=el('span','x3','3');b[2].appendChild(lab)}}else if(lab)lab.remove()}
  var p=$('#pausepill');if(p){var show=S.speed===0&&!S.modal&&!S.ovl&&!UI.home&&!(UI.sheet&&!isSide());if(show&&!p.firstChild){p.appendChild(icEl('pause'));p.appendChild(el('span','','En pause'))}p.classList.toggle('show',show)}
}

// ---------- boutons flottants & cartes ----------
function updateFloat(){
  var cur=S.build?'lines':(UI.sheet==='quartier'?null:(UI.sheet==='build'?'lines':UI.sheet)),side=isSide();if(side&&!cur)cur='lines';
  ['con','lines','veh','fin','ast'].forEach(function(id){
    var b=$('#b'+id.charAt(0).toUpperCase()+id.slice(1));if(!b||!b.classList)return;b.classList.toggle('on',cur===id);b.setAttribute('aria-pressed',cur===id?'true':'false');
    var n=id==='con'?((zonesRaw()||[]).filter(function(z){return !z.open}).length):id==='lines'?S.lines.length:id==='veh'?S.lines.reduce(function(a,l){return a+l.buses.length},0)+S.taxis.length:id==='ast'?advCount():0,bd=b.querySelector('.bd');
    if(n){if(!bd){bd=el('span','bd');b.appendChild(bd)}bd.textContent=String(n)}else if(bd)bd.remove();
  });
  var f=$('#bFil');if(f&&f.classList){f.classList.toggle('on',cur==='filter');var hid=UI.flt&&Object.keys(UI.flt).some(function(k){return UI.flt[k]===false});f.classList.toggle('hot',!!hid)}
  updateCardBtns();
}
function updateCardBtns(){
  var bp=$('#bPot'),bo=$('#bObj');if(!bp||!bp.classList)return;
  bp.classList.toggle('on',!!(UI.pot&&UI.pot.on));
  var o=UI.card==='obj';bo.classList.toggle('on',false);clear(bo);bo.appendChild(icEl(o?'close':'checklist'));
  var pc=$('#potCard'),oc=$('#objCard');pc.hidden=!(UI.pot&&UI.pot.on);oc.hidden=!o;
}
function toggleCard(w){
  if(w==='pot'){UI.pot=UI.pot||{on:false,m:'pot',t:'tot'};UI.pot.on=!UI.pot.on;if(UI.pot.on&&cw<560)UI.card=null;renderPot()}
  else{UI.card=UI.card==='obj'?null:'obj';if(UI.card&&cw<560&&UI.pot)UI.pot.on=false;if(UI.card&&!isSide()&&UI.sheet&&!S.build){UI.sheet=null;S.sel=null;UI.q=-1;refreshUI()}renderObj()}
  SFX.click();updateCardBtns();
}
function renderPot(){
  var c=$('#potCard');if(!c||c.hidden&&!(UI.pot&&UI.pot.on))return;clear(c);var P=UI.pot;
  var h=el('div','fch');h.appendChild(el('h3','','Potentiel de transport'));
  var i=el('button','bigx');i.type='button';i.setAttribute('aria-label',tr('À propos du potentiel'));i.style.width='36px';i.style.height='36px';i.style.background='transparent';i.appendChild(icEl('info'));i.onclick=function(){P.info=!P.info;renderPot()};h.appendChild(i);c.appendChild(h);
  if(P.info)c.appendChild(el('p','note','Les zones colorées montrent où les quartiers attirent le plus de voyageurs (rouge = élevé). En mode Couverture, elles montrent ce que tes lignes desservent déjà.'));
  seg2(c,[['pot','Potentiel'],['cov','Couverture']],P.m,function(v){P.m=v;renderPot()});
  c.appendChild(el('div','heatleg'));
  var lb=el('div','heatlab');(P.m==='cov'?['Non desservi','Partiel','Desservi']:['Faible','Moyen','Élevé']).forEach(function(x){lb.appendChild(el('span','',x))});c.appendChild(lb);
  seg2(c,[['tot','Total'],['day','Jour','','6–18 h'],['night','Nuit','','19–5 h']],P.t,function(v){P.t=v;renderPot()});
}
function heatW(n){
  var m={tot:{res:1,com:1,off:1,ind:1},day:{res:.7,com:1.4,off:1.6,ind:1.1},night:{res:1.5,com:.6,off:.2,ind:.4}}[UI.pot.t]||{};
  return n.rate*(0.6+0.4*n.att)*(m[n.type]||1);
}
function drawHeat(k){
  var P=UI.pot,i,mx=0,w=[],cov=P.m==='cov',cb=cov?xcall('coverage',null):null,by=cb&&cb.byNode;
  for(i=0;i<nodes.length;i++){w[i]=heatW(nodes[i]);if(w[i]>mx)mx=w[i]}
  ctx.setTransform(dpr,0,0,dpr,0,0);
  for(i=0;i<nodes.length;i++){
    var n=nodes[i],v,x=n.x*k+vTX,y=n.y*k+vTY;
    if(x<-200||x>cw+200||y<-200||y>ch+200)continue;
    if(cov){v=by&&typeof by[i]==='number'?by[i]/100:(servedNode(n)?1:0.08)}else v=mx?w[i]/mx:0;
    var r=(cov?75:50+v*90)*k,col=cov?(v>0.66?'74,190,120':v>0.2?'240,168,58':'238,93,82'):(v<0.34?'74,163,224':v<0.67?'240,168,58':'238,93,82');
    var g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba('+col+',.6)');g.addColorStop(0.55,'rgba('+col+',.3)');g.addColorStop(1,'rgba('+col+',0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,6.2832);ctx.fill();
  }
}
function nodeHidden(n){
  if(nodeLocked(n.i))return true;
  var f=UI.flt;if(!f)return false;
  if(S.build&&S.build.stops.indexOf(n.i)>=0)return false;
  if(servedNode(n))return f.stops===false;
  return f[n.type]===false;
}
function renderObj(){
  var c=$('#objCard');if(!c||UI.card!=='obj')return;var keep=c.querySelector('.scroll2'),sc=keep?keep.scrollTop:0;clear(c);
  var T=UI.otab||'obj',ms=xcall('milestones',null),cv2=xcall('coverage',null),O=[];
  var all=!S.sandbox&&xcall('contracts',null);all=Array.isArray(all)?all:[];
  var ac=all.filter(function(c){return c.state==='active'})[0]||null,nz=Math.max(1,all.length-1),nd=all.filter(function(c){return c.state==='done'}).length;
  if(ac){
    var isGoal=ac.id==='goal',ttl=isGoal?ctTitle(ac):_t('Contrat {a}/{b} : {c}',{a:Math.min(nz,nd+1),b:nz,c:ctTitle(ac)});
    var zn=null;if(!isGoal){var zl=zoneInfo().list||[];zl.forEach(function(z){if(z.contract&&z.contract.id===ac.id)zn=zoneName(z)})}
    O.push({t:ttl,d:isGoal?_t('Dernière étape : toute la ville est ouverte. Remplis ces trois conditions pour réaliser le plan de mobilité de {c}.',{c:CITY.name}):(zn?_t('Ouvre la zone {z}.',{z:zn}):''),conds:ac.conds,lab:'Progression',cur:Math.round(pctOf(ac.pct))+' %',p:pctOf(ac.pct),money:isGoal?0:rewardOf(ac.reward),par:isGoal?CITY.par:0});
    if(!isGoal){var g=all[all.length-1];O.push({t:_t('Ensuite : plan de mobilité de {c}',{c:CITY.name}),d:(g&&g.conds||[]).map(function(c){return tr(c.label)}).join(' · '),lab:'Zones ouvertes',cur:(nd+1)+' / '+(nz+1),p:Math.min(100,(nd+1)/(nz+1)*100),par:CITY.par})}
  }
  MISSIONS.filter(function(m){return !S.done[m.id]}).slice(0,S.sandbox?5:2).forEach(function(m){var g=MPROG[m.id]?MPROG[m.id]():[0,1];O.push({bonus:1,t:m.txt,lab:'Progression',cur:g[2]==='€'?fmt(g[0])+' / '+fmt(g[1]):g[2]==='%'?g[0]+' % / '+g[1]+' %':g[0]+' / '+g[1],p:Math.min(100,g[0]/g[1]*100),money:m.rew})});
  var title=T==='obj'?_t('Objectifs en cours : {n}',{n:O.length}):T==='mil'?(Array.isArray(ms)?_t('{a} jalons sur {b}',{a:ms.filter(function(m){return m.pct>=100}).length,b:ms.length}):'Jalons'):'Quartiers';
  var h=el('div','fch');h.appendChild(el('h3','',title));c.appendChild(h);
  seg2(c,[['obj','Objectifs'],['mil','Jalons'],['qua','Quartiers']],T,function(v){UI.otab=v;renderObj()});
  var sc2=el('div','scroll2');c.appendChild(sc2);
  if(T==='obj'){
    if(S.sandbox)sc2.appendChild(emptyEl('Mode bac à sable : pas d\u2019objectif de caisse, construis librement !'));
    O.forEach(function(o,i){var r=el('div',i?'obrow':'');var hh=el('div','objh',o.t);if(o.bonus){var bt=el('span','btag','Bonus');hh.insertBefore(bt,hh.firstChild)}r.appendChild(hh);if(o.d)r.appendChild(el('p','objd',o.d));
      if(o.conds)o.conds.forEach(function(c){var q=el('div','ocond'+(c.done?' ok':''));q.appendChild(icEl(c.done?'check':'target'));q.appendChild(el('span','',tr(c.label)));q.appendChild(el('b','',Math.round(c.pct)+' %'));r.appendChild(q)});
      var t=el('div','t');t.appendChild(el('span','',o.lab));t.appendChild(el('span','',o.cur));r.appendChild(t);var b=el('div','pbar'),bi=el('i');bi.style.width=o.p+'%';b.appendChild(bi);r.appendChild(b);
      var cr=el('div','opr');if(o.money)cr.appendChild(chipE('+'+fmt(o.money),'m'));if(o.par)cr.appendChild(chipE(_t('Mention excellence : en {d} jours',{d:o.par}),'s'));if(cr.firstChild)r.appendChild(cr);sc2.appendChild(r)});
    if(!O.length&&!S.sandbox)sc2.appendChild(emptyEl('Toutes les missions sont accomplies, bravo !'));
  }else if(T==='mil'){
    if(!Array.isArray(ms)||!ms.length)sc2.appendChild(emptyEl('Les jalons ne sont pas encore disponibles.'));
    else ms.forEach(function(m,i){var r=el('div',i?'obrow':'');var t=el('div','t');t.appendChild(el('span','',tr(m.name)));t.appendChild(el('span','',Math.round(m.pct||0)+' %'));r.appendChild(t);
      var b=el('div','pbar'),bi=el('i');bi.style.width=Math.min(100,m.pct||0)+'%';b.appendChild(bi);r.appendChild(b);var cr=el('div','opr');
      var rm=rewardOf(m.reward);if(rm)cr.appendChild(chipE('+'+fmt(rm),'m'));r.appendChild(cr);sc2.appendChild(r)});
  }else{
    var by=cv2&&cv2.byNode;
    nodes.slice().sort(function(a,b){return b.pop-a.pop}).forEach(function(n,i){
      var bn=by&&by[n.i],cp=bn&&typeof bn==='object'?(bn.covered?100:0):typeof bn==='number'?Math.round(bn):(servedNode(n)?100:0);
      var r=el('div','qrow'+(nodeLocked(n.i)?' lockedq':'')),t=el('div','qt');t.appendChild(el('b','',n.name));var s=el('div','qs');
      if(nodeLocked(n.i)){var lk=el('span');lk.appendChild(icEl('lock'));lk.appendChild(document.createTextNode(_t('Zone fermée : {z}',{z:zoneName(zoneOf(n.i))})));s.appendChild(lk)}else{
      var a=el('span');a.appendChild(icEl('pie'));a.appendChild(document.createTextNode(cp+' %'));s.appendChild(a);}
      if(!nodeLocked(n.i)&&servedNode(n)){var sv=stopSat(n),b=el('span');b.appendChild(faceEl(sv));b.appendChild(document.createTextNode(sv+' %'));s.appendChild(b)}
      t.appendChild(s);r.appendChild(t);var g=el('button','go');g.type='button';g.setAttribute('aria-label',_t('Centrer sur {n}',{n:n.name}));g.appendChild(icEl('center'));g.onclick=function(){SFX.click();centerOn(n.i)};r.appendChild(g);sc2.appendChild(r)});
  }
  sc2.scrollTop=sc;
}

// ---------- feuille « Lignes / Arrêts » ----------
function lineCard(l){
  var b=el('button','lc');b.type='button';
  var r1=el('div','r1');r1.appendChild(lblEl(l));r1.appendChild(faceEl(lineSatV(l)));
  var early=lineEarly(l),p=lineProfit(l);r1.appendChild(el('span','amt '+(early?'':p>=0?'pos2':'neg2'),early?'—':sgn(p)));b.appendChild(r1);
  var r2=el('div','r2'),v=el('span');v.appendChild(icEl(MODES[l.mode].veh.length&&l.mode==='bus'?'bus':l.mode));v.appendChild(document.createTextNode(String(l.buses.length)));r2.appendChild(v);
  var f=el('span');f.appendChild(icEl('clock'));f.appendChild(document.createTextNode(_t('un passage toutes les {n} s',{n:lineFreq(l)})));r2.appendChild(f);
  r2.appendChild(el('span','',l.hours||'24 h / 24'));b.appendChild(r2);
  var fl=Math.round(lineFill(l)*100),r3=el('div','r3'),pb=el('div','pbar'),pi=el('i');pi.style.width=fl+'%';pb.appendChild(pi);r3.appendChild(pb);r3.appendChild(el('b','',fl+' %'));b.appendChild(r3);
  b.onclick=function(){SFX.click();S.sel=l.id;UI.sheet='lines';refreshUI()};
  return b;
}
function filterRow(box,all,bad,key,sorts,noAll){
  var fl=el('div','fl');
  if(noAll){var pb=el('button','chf'+(UI[key]==='bad'?' on':''),_t('Problèmes {n}',{n:bad}));pb.type='button';pb.setAttribute('aria-pressed',UI[key]==='bad'?'true':'false');pb.onclick=function(){SFX.click();UI[key]=UI[key]==='bad'?'all':'bad';renderSheet()};fl.appendChild(pb)}
  else [['all',_t('Tous {n}',{n:all})],['bad',_t('Problèmes {n}',{n:bad})]].forEach(function(t){var b=el('button','chf'+(UI[key]===t[0]?' on':''),t[1]);b.type='button';b.onclick=function(){SFX.click();UI[key]=t[0];renderSheet()};fl.appendChild(b)});
  var sk=key+'s',cur=UI[sk]||sorts[0][0],lab=(sorts.filter(function(x){return x[0]===cur})[0]||sorts[0])[1];
  var s=el('button','srt');s.type='button';s.appendChild(icEl('sort'));s.appendChild(el('span','',lab));
  s.onclick=function(){SFX.click();var i=0;sorts.forEach(function(x,j){if(x[0]===cur)i=j});UI[sk]=sorts[(i+1)%sorts.length][0];renderSheet()};fl.appendChild(s);box.appendChild(fl);
}
function searchBox(box,ph,key){
  var s=el('label','search');s.appendChild(icEl('search'));var i=document.createElement('input');i.type='search';i.placeholder=tr(ph);i.value=UI[key]||'';i.setAttribute('aria-label',tr(ph));
  i.oninput=function(){UI[key]=i.value;UI.lcur=i.selectionStart;renderListOnly()};s.appendChild(i);box.appendChild(s);
}
function renderListOnly(){var l=document.getElementById('lstBox');if(!l)return;clear(l);fillLines(l)}
function fillLines(box){
  var q=(UI.lq||'').toLowerCase().trim(),isStops=UI.lt==='stops';
  if(!isStops){
    var L=S.lines.filter(function(l){return !q||(lineLabel(l)+' '+nodes[l.stops[0]].name+' '+nodes[l.stops[l.stops.length-1]].name).toLowerCase().indexOf(q)>=0});
    if(UI.lf==='bad')L=L.filter(lineBad);
    var lm=UI.lm||'all';if(lm!=='all'&&lm!=='taxi')L=L.filter(function(l){return l.mode===lm});
    var so=UI.lfs||'name';L.sort(function(a,b){return so==='name'?S.lines.indexOf(a)-S.lines.indexOf(b):so==='gain'?lineProfit(b)-lineProfit(a):lineFill(b)-lineFill(a)});
    if(lm!=='taxi'){
      if(!L.length)box.appendChild(emptyEl(S.lines.length?'Aucune ligne ne correspond.':'Aucune ligne pour l\u2019instant. Touche « Nouvelle ligne » pour tracer la première.'));
      // une section par réseau (bus, tram, métro, train)
      MODE_ORDER.forEach(function(md){
        var ML=L.filter(function(l){return l.mode===md});if(!ML.length)return;
        var h=el('div','neth');var ic=el('span','nic');ic.appendChild(icEl(md));h.appendChild(ic);h.appendChild(el('b','',tr(NETN[md])));
        h.appendChild(el('span','cnt',_t('{n} ligne{n#|s}',{n:ML.length})));box.appendChild(h);
        ML.forEach(function(l){box.appendChild(lineCard(l))});
      });
    }
    if((lm==='all'||lm==='taxi')&&!q&&UI.lf!=='bad'&&(S.taxis.length||lm==='taxi')){
      var th=el('div','neth');var ti=el('span','nic tx');ti.appendChild(icEl('taxi'));th.appendChild(ti);th.appendChild(el('b','',tr('Service de taxis')));th.appendChild(el('span','cnt',_t('{n} taxi{n#|s}',{n:S.taxis.length})));box.appendChild(th);
      var tc=el('button','lc');tc.type='button';var busy=S.taxis.filter(function(t){return t.state!=='idle'}).length;
      var r1=el('div','r1');r1.appendChild(el('b','',S.taxis.length?_t('{a} en course · {b} libre{b#|s}',{a:busy,b:S.taxis.length-busy}):tr('Aucun taxi pour l\u2019instant')));tc.appendChild(r1);
      tc.appendChild(el('div','r2',tr('Les taxis ne suivent pas de ligne : ils vont chercher les voyageurs des quartiers mal desservis.')));
      tc.onclick=function(){SFX.click();UI.sheet='taxis';refreshUI()};box.appendChild(tc);
    }
  }else{
    var N=nodes.filter(function(n){return servedNode(n)&&(!q||n.name.toLowerCase().indexOf(q)>=0)});
    if(UI.sf==='bad')N=N.filter(function(n){return n.q.length>18});
    var so2=UI.sfs||'wait';N.sort(function(a,b){return so2==='wait'?b.q.length-a.q.length:a.name.localeCompare(b.name,'fr')});
    if(!N.length)box.appendChild(emptyEl('Aucun arrêt desservi pour l\u2019instant.'));
    N.forEach(function(n){
      var b=el('button','lc');b.type='button';var w=el('div','stp2'),lf=el('div');lf.appendChild(el('b','',n.name));lf.firstChild.style.fontSize='19px';
      var lh=el('div','lh');stopLines(n).forEach(function(l){lh.appendChild(lblEl(l))});var sv=stopSat(n),pc=el('span','pc');pc.appendChild(faceEl(sv));pc.appendChild(document.createTextNode(sv+' %'));pc.style.color=sv>=65?'var(--good)':sv>=40?'var(--warn)':'var(--bad)';lh.appendChild(pc);lf.appendChild(lh);
      var wn=el('div','wn');wn.appendChild(el('b','',String(n.q.length)));wn.appendChild(el('small','','en attente'));w.appendChild(lf);w.appendChild(wn);b.appendChild(w);
      b.onclick=function(){SFX.click();UI.q=n.i;UI.sheet='quartier';S.sel=null;centerOn(n.i);refreshUI()};box.appendChild(b);
    });
  }
}
function linesSheet(box){
  var isStops=UI.lt==='stops';
  shHead(box,isStops?'Arrêts':'Lignes');
  seg2(box,[['lines','Lignes'],['stops','Arrêts']],isStops?'stops':'lines',function(v){UI.lt=v;renderSheet()});
  searchBox(box,isStops?'Rechercher un arrêt':'Rechercher une ligne','lq');
  if(!isStops){
    // filtre par réseau
    var nr=el('div','netf');nr.setAttribute('role','group');nr.setAttribute('aria-label',tr('Réseaux'));
    var lm=UI.lm||'all',opts=[['all','Tous',null,S.lines.length+(S.taxis.length?1:0)]];
    MODE_ORDER.forEach(function(md){var n=S.lines.filter(function(l){return l.mode===md}).length;if(n||(lm===md))opts.push([md,MODES[md].name,md,n])});
    if(S.taxis.length||lm==='taxi')opts.push(['taxi','Taxis','taxi',S.taxis.length]);
    opts.forEach(function(o){var b=el('button','nchip'+(lm===o[0]?' on':''));b.type='button';b.setAttribute('aria-pressed',lm===o[0]?'true':'false');if(o[2])b.appendChild(icEl(o[2]));b.appendChild(el('span','',tr(o[1])));b.appendChild(el('i','',String(o[3])));b.onclick=function(){SFX.click();UI.lm=o[0];renderSheet()};nr.appendChild(b)});
    var many=opts.length>2;if(many)box.appendChild(nr);
    filterRow(box,S.lines.length,S.lines.filter(lineBad).length,'lf',[['name','Nom'],['gain','Bénéfice'],['fill','Remplissage']],many);
  }
  else{var NS=nodes.filter(servedNode);filterRow(box,NS.length,NS.filter(function(n){return n.q.length>18}).length,'sf',[['wait','En attente'],['name','Nom']])}
  var lb=el('div','lst');lb.id='lstBox';box.appendChild(lb);fillLines(lb);
  if(!isStops){var full=S.lines.length>=CFG.maxLines;var lm2=UI.lm||'all',nb=mbtn(MODES[lm2]?_t('Nouvelle ligne de {m}',{m:lcm(tr(MODES[lm2].name))}):'Nouvelle ligne','plus','pri big block',function(){SFX.click();if(MODES[lm2]&&modeOk(lm2)){UI.sheet='build';startBuild(lm2);refreshUI();return}UI.sheet='build';refreshUI()});setDisabled(nb,full);nb.style.marginTop='12px';box.appendChild(nb);if(full)box.appendChild(el('div','why',_t('{n} lignes maximum',{n:CFG.maxLines})))}
}

// ---------- feuille « Véhicules » ----------
var CATALOG=['mini','std','elec','art','tram','tramL','metro','metroA','train','train2','taxi'];
function catInfo(k){
  if(k==='taxi')return{name:'Taxi',cap:3,cost:TAXI.cost,wage:taxiWage(),speed:TAXI.speed,mode:null,elec:false};
  var v=VT[k];return{name:v.lab,cap:v.cap,cost:vcost(k),wage:wageOf(k),speed:MODES[v.mode].speed,mode:v.mode,elec:v.elec!==undefined?!!v.elec:v.mode!=='bus',desc:v.desc,life:VLIFE[k]};
}
function depotState(){var cap=xcall('depots.cap',null),used=xcall('depots.used',null);return typeof cap==='number'&&typeof used==='number'?{cap:cap,used:used,full:used>=cap}:null}
function vehiclesSheet(box){
  var D=depotState(),hasD=!!(X()&&X().depots&&typeof X().depots.list==='function');
  shHead(box,'Véhicules');
  if(D){var cp=el('div','cap'+(D.full?' full':''),_t('Emplacements de véhicules : {a} / {b}',{a:D.used,b:D.cap}));box.appendChild(cp);
    if(D.full){var w=el('div','warnb',_t('Plus de place : les {n} places sont occupées. Agrandissez un dépôt ou construisez-en un nouveau.',{n:D.cap}));if(hasD){var db=mbtn('Dépôts','','sm',function(){UI.vtab='depots';renderSheet()});w.appendChild(el('div'));w.appendChild(db)}box.appendChild(w)}}
  var hasO=!!(window.TM_UPG&&typeof window.TM_UPG.networkList==='function'),tabs=[['list','Véhicules'],['buy','Acheter']];if(hasD)tabs.push(['depots','Dépôts']);if(hasO)tabs.push(['ops','Exploitation']);
  seg2(box,tabs,UI.vtab||'list',function(v){UI.vtab=v;renderSheet()});
  var t=UI.vtab||'list';if(t==='depots'&&!hasD||t==='ops'&&!hasO)t='list';
  if(t==='list')vehList(box);else if(t==='buy')vehBuy(box,D);else if(t==='ops')opsSheet(box);else vehDepots(box);
}
function vehList(box){
  var nb=S.lines.reduce(function(a,l){return a+l.buses.length},0),nt=S.taxis.length,F=UI.vf||'all';
  var fl=el('div','fl');[['all',_t('Tous {n}',{n:nb+nt})],['free',_t('Taxis {n}',{n:nt})]].forEach(function(t){var b=el('button','chf'+(F===t[0]?' on':''),t[1]);b.type='button';b.onclick=function(){SFX.click();UI.vf=t[0];renderSheet()};fl.appendChild(b)});
  var sb=el('button','srt');sb.type='button';sb.appendChild(icEl('sort'));sb.appendChild(el('span','',UI.vflat?'Par modèle':'Par ligne'));sb.onclick=function(){SFX.click();UI.vflat=!UI.vflat;renderSheet()};fl.appendChild(sb);box.appendChild(fl);
  function row(img,name,sub,fn,badge){
    var r=el('button','vrow');r.type='button';var vi=el('span','vi');vi.appendChild(img);r.appendChild(vi);
    var t=el('span','vt'),b=el('b','',name);if(badge)b.appendChild(el('span','sv',badge));t.appendChild(b);var s=el('small');s.appendChild(icEl('seat'));s.appendChild(document.createTextNode(sub));t.appendChild(s);r.appendChild(t);
    var c=el('span','chv');c.appendChild(icEl('chevr'));r.appendChild(c);r.onclick=fn;return r;
  }
  function group(head,n,rows){var g=el('div','grp');g.appendChild(head);g.appendChild(el('span','cnt',String(n)));box.appendChild(g);var w=el('div');rows.forEach(function(x){w.appendChild(x)});box.appendChild(w)}
  if(F!=='free'){
    if(UI.vflat){var all=[];S.lines.forEach(function(l){l.buses.forEach(function(b){all.push([l,b])})});all.sort(function(a,b){return a[1].type<b[1].type?-1:a[1].type>b[1].type?1:0});
      group(el('span','','Tous les véhicules'),all.length,all.map(function(x){var l=x[0],b=x[1];return row(vehCanvas(b.type,l.color,70,34),tr(VT[b.type].lab),_t('{n} places · {b} à bord',{n:VT[b.type].cap,b:b.load.length}),function(){SFX.click();S.sel=l.id;UI.sheet='lines';refreshUI()},lineLabel(l))}))}
    else MODE_ORDER.forEach(function(md){var ML=S.lines.filter(function(l){return l.mode===md});if(!ML.length)return;var nv=ML.reduce(function(a,l){return a+l.buses.length},0);
      var h=el('div','neth');var ic=el('span','nic');ic.appendChild(icEl(md));h.appendChild(ic);h.appendChild(el('b','',tr(NETN[md])));h.appendChild(el('span','cnt',_t('{n} véh.',{n:nv})));box.appendChild(h);
      ML.forEach(function(l){group(lblEl(l),l.buses.length,l.buses.map(function(b){return row(vehCanvas(b.type,l.color,70,34),tr(VT[b.type].lab),_t('{n} places · {b} à bord',{n:VT[b.type].cap,b:b.load.length}),function(){SFX.click();S.sel=l.id;UI.sheet='lines';refreshUI()},'En service')}))})});
  }
  if(nt){var th=el('div','neth');var ti=el('span','nic tx');ti.appendChild(icEl('taxi'));th.appendChild(ti);th.appendChild(el('b','',tr('Service de taxis')));box.appendChild(th);group(el('span','','Taxis'),nt,S.taxis.map(function(t,i){return row(vehCanvas('taxi','#f7c325',70,34),_t('Taxi {n}',{n:i+1}),'3 places',function(){SFX.click();UI.sheet='taxis';refreshUI()},t.state==='idle'?'Libre':'En course')}))}
  if(!nb&&!nt)box.appendChild(emptyEl('Aucun véhicule. Ouvre l\u2019onglet Acheter pour équiper une ligne.'));
}
function vehBuy(box,D){
  var F=UI.vff||'all',fl=el('div','fl');
  [['all','Tous'],['diesel','Diesel'],['elec','Électrique','bolt']].forEach(function(t){var b=el('button','chf'+(F===t[0]?' on':''));b.type='button';if(t[2]){b.appendChild(icEl(t[2]));b.firstChild.style.color='#5fd0b0'}b.appendChild(document.createTextNode(tr(t[1])));b.onclick=function(){SFX.click();UI.vff=t[0];UI.cat=0;renderSheet()};fl.appendChild(b)});box.appendChild(fl);
  var M=CATALOG.filter(function(k){var e=catInfo(k).elec;return F==='all'||(F==='elec'?e:!e)});
  if(!M.length){box.appendChild(emptyEl('Aucun modèle.'));return}
  var ci=Math.max(0,Math.min(M.length-1,UI.cat|0)),k=M[ci],I=catInfo(k),c=el('div','cat');
  c.appendChild(el('h4','',I.name));
  var sp=el('div','sp1'),a=el('span');a.appendChild(icEl('seat'));a.appendChild(document.createTextNode(_t('{n} places',{n:I.cap})));sp.appendChild(a);
  var f=el('span');f.appendChild(icEl(I.elec?'bolt':'fuel'));f.appendChild(document.createTextNode(I.elec?'Électrique':'Diesel'));sp.appendChild(f);c.appendChild(sp);
  var r2=el('div','sp1');r2.style.marginTop='6px';r2.appendChild(el('span','',_t('Salaire {m}/jour',{m:fmt(I.wage)})));
  var vb=el('span','spb'),nb=Math.max(1,Math.round(I.speed/2.2*5));for(var i=0;i<5;i++)vb.appendChild(el('i',i<nb?'f':''));var vs=el('span');vs.style.marginLeft='auto';vs.appendChild(document.createTextNode(tr('Vitesse ')));vs.appendChild(vb);r2.appendChild(vs);c.appendChild(r2);
  var lines=I.mode?S.lines.filter(function(l){return l.mode===I.mode}):[];
  if(UI.catLine==null||!lines.some(function(l){return l.id===UI.catLine}))UI.catLine=lines.length?lines[0].id:null;
  var selL=lines.filter(function(l){return l.id===UI.catLine})[0];
  var car=el('div','car'),pv=el('button','nv');pv.type='button';pv.setAttribute('aria-label',tr('Modèle précédent'));pv.appendChild(icEl('chevl'));pv.onclick=function(){UI.cat=(ci+M.length-1)%M.length;renderSheet()};car.appendChild(pv);
  var vp=el('div','vp');vp.appendChild(vehSide(k,selL?selL.color:(k==='taxi'?'#f7c325':MODE_COL[I.mode]||'#888'),210,96));car.appendChild(vp);
  var nx=el('button','nv');nx.type='button';nx.setAttribute('aria-label',tr('Modèle suivant'));nx.appendChild(icEl('chevr'));nx.onclick=function(){UI.cat=(ci+1)%M.length;renderSheet()};car.appendChild(nx);c.appendChild(car);
  c.appendChild(el('div','nm',I.name));c.appendChild(el('div','ix',(ci+1)+' / '+M.length));
  if(I.desc)c.appendChild(el('p','note cdesc',I.desc));if(I.life)c.appendChild(el('div','note',_t('Durée de vie : {d} jours avant usure',{d:I.life})));
  var sw=el('div','sw2');
  if(I.mode){
    if(!lines.length)sw.appendChild(el('span','none',_t('Aucune ligne de {t}',{t:lcm(modeLabel(I.mode))})));
    lines.forEach(function(l){var b=el('button',l.id===UI.catLine?'on':'');b.type='button';b.style.setProperty('--c',l.color);b.setAttribute('aria-label',_t('Équiper {l}',{l:lineLabel(l)}));b.textContent=String(S.lines.indexOf(l)+1);b.onclick=function(){SFX.click();UI.catLine=l.id;renderSheet()};sw.appendChild(b)});
  }else sw.appendChild(el('span','none','Sans ligne : prend les passagers oubliés'));
  c.appendChild(sw);
  var vlk=modeLock(I.mode)||(k!=='taxi'&&!vtOk(k)?modelLock(k):null),short=I.cost-S.money,full=D&&D.full,maxT=k==='taxi'&&S.taxis.length>=TAXI.max,noLine=I.mode&&!selL;
  var lab=vlk?'Verrouillé':full?'Dépôt plein':maxT?_t('{n} taxis maximum',{n:TAXI.max}):noLine?'Trace d\u2019abord une ligne':_t('Acheter · {m}',{m:fmt(I.cost)})+(selL?' · '+lineLabel(selL):'');
  var bt=mbtn(lab,'','pri big block',function(){
    if(vlk||full||maxT||noLine)return;
    var okb=k==='taxi'?buyTaxi():buyVehicle(selL,k);
    if(!okb){var e=k==='taxi'?(canPay(TAXI.cost)?'max':'money'):vehErr(selL,k);err(e==='money'||e==='max'?(e==='max'?_t('{n} taxis maximum',{n:TAXI.max}):_t('Il manque {m}',{m:fmt(Math.max(0,I.cost-S.money))})):xerrText(e));return}
    if(k==='taxi')SFX.honk();else SFX.build();
    refreshUI();save();toast(_t('{v} acheté',{v:tr(I.name)})+(selL?' · '+lineLabel(selL):''),'good');
  });setDisabled(bt,!!(vlk||full||maxT||noLine||short>0));c.appendChild(bt);if(vlk){c.classList.add('locked');c.appendChild(el('div','why lk',typeof vlk==='string'?vlk:lockText(vlk)))}
  if(short>0&&!vlk&&!full&&!maxT&&!noLine)c.appendChild(el('div','why',_t('Il manque {m}',{m:fmt(short)})));
  box.appendChild(c);
}
function vehDepots(box){
  var L=xcall('depots.list',[]);L=Array.isArray(L)?L:[];
  if(!L.length)box.appendChild(emptyEl('Aucun dépôt pour l\u2019instant.'));
  L.forEach(function(d,i){
    var r=el('div','dep'),ic=el('span','di');ic.appendChild(icEl('depot'));r.appendChild(ic);
    var t=el('div','dt');t.appendChild(el('b','',_t('Dépôt {n}',{n:d.id||i+1})));var full=d.used>=d.cap;t.appendChild(el('span',full?'full':'',(full?_t('Plein ({a} / {b} places)',{a:d.used,b:d.cap}):_t('{a} / {b} places',{a:d.used,b:d.cap}))));r.appendChild(t);
    if(typeof d.node==='number'&&nodes[d.node]){var g=el('button','go');g.type='button';g.setAttribute('aria-label',tr('Voir le dépôt'));g.appendChild(icEl('center'));g.style.cssText='width:46px;height:46px;border-radius:50%;border:0;background:#394542;color:#fff;display:flex;align-items:center;justify-content:center';g.onclick=function(){centerOn(d.node)};r.appendChild(g)}
    box.appendChild(r);
  });
  var cost=xcall('depots.cost',null),canB=(typeof cost!=='number'||S.sandbox||S.money>=cost)&&L.length<DEP.max;
  var b=mbtn('Construire un nouveau dépôt','','pri big block',function(){
    if(!canB){err(_t('Il manque {m}',{m:fmt(cost-S.money)}));return}
    var r=xcall('depots.build',false);if(r===false||typeof r==='string'){err(typeof r==='string'?r:(L.length>=DEP.max?'Nombre maximal de dépôts atteint':'Construction impossible'));return}SFX.build();refreshUI();save()});
  if(typeof cost==='number')b.appendChild(el('span','',' · '+fmt(cost)));
  setDisabled(b,!canB);box.appendChild(b);
}

// ---------- feuille « Finances » ----------
function wagesTotal(){return S.lines.reduce(function(a,l){return a+wagesOf(l)},0)+S.taxis.length*taxiWage()}
function accRow(icn,title,val,cls,sub){var r=el('div','acr');var i=el('span','ai2');i.appendChild(icEl(icn));r.appendChild(i);var t=el('div','at',title);if(sub)t.appendChild(el('small','',sub));r.appendChild(t);r.appendChild(el('span','av '+(cls||''),val));return r}
function accHead(box,key,title,val,cls,inner){
  UI.accO=UI.accO||{today:true};var open=!!UI.accO[key],w=el('div','acc'),b=el('button');b.type='button';b.setAttribute('aria-expanded',open?'true':'false');
  b.appendChild(document.createTextNode(tr(title)));var v=el('span','v '+(cls||''),val);b.appendChild(v);b.appendChild(icEl(open?'chevu':'chevd'));
  b.onclick=function(){SFX.click();UI.accO[key]=!open;renderSheet()};w.appendChild(b);
  if(open){var c=el('div');inner(c);w.appendChild(c)}box.appendChild(w);
}
function financesSheet(box){
  shHead(box,'Finances');
  box.appendChild(el('div','bal',S.sandbox?'\u221E':fmt(S.money)));
  var A=el('div','acts');
  function act(lab,icn,cls,fn){var b=el('button');b.type='button';var c=el('span','ci'+(cls?' '+cls:''));c.appendChild(icEl(icn));b.appendChild(c);b.appendChild(el('span','',lab));b.onclick=function(){SFX.click();fn()};A.appendChild(b)}
  act('Prix des billets','ticket','',function(){UI.fp=UI.fp==='ticket'?null:'ticket';renderSheet()});
  if(X()&&X().loan)act('Prêt','wallet','',function(){UI.fp=UI.fp==='loan'?null:'loan';renderSheet()});
  box.appendChild(A);
  if(UI.fp==='ticket')ticketPanel(box);else if(UI.fp==='loan')loanPanel(box);
  var wt=wagesTotal(),mtt=upkeepTotal(),sub=xcall('subsidy',null),subv=sub?(typeof sub.estimate==='number'?sub.estimate:+sub.amount||0):0,lst=xcall('loan.state',null)||{},intr=Math.round((+lst.debt||0)*(typeof lst.rate==='number'?lst.rate:0)),net=S.dayRev-wt-mtt+subv-intr;
  accHead(box,'today','Aujourd\u2019hui',sgn(net),net>=0?'pos2':'neg2',function(c){
    if(sub)c.appendChild(accRow('bank','Subvention publique',sgn(subv),'pos2',typeof sub.pct==='number'?_t('{p} % des recettes de billetterie',{p:nfmt(sub.pct*100,{maximumFractionDigits:1})}):''));
    if(intr>0)c.appendChild(accRow('wallet','Intérêts du prêt',sgn(-intr),'neg2'));
    c.appendChild(accRow('ticket','Vente de tickets',sgn(S.dayRev),'pos2'));
    var open=!!(UI.accO&&UI.accO.costs),r=accRow('gauge','Coûts d\u2019exploitation',sgn(-wt-mtt),'neg2',tr('Salaires et entretien'));var tt=r.querySelector('.at');tt.appendChild(document.createTextNode(' '));tt.appendChild(icEl(open?'chevu':'chevd'));
    r.style.cursor='pointer';r.setAttribute('role','button');r.tabIndex=0;r.onclick=function(){UI.accO.costs=!open;renderSheet()};c.appendChild(r);
    if(open){S.lines.forEach(function(l){var x=accRow('route','',sgn(-wagesOf(l)-upkeepOf(l)),'neg2');x.className='acr sub2';var a=x.querySelector('.ai2');a.style.width='34px';a.style.height='34px';a.style.background=l.color;a.style.color='#fff';var at=x.querySelector('.at');at.textContent=lineLabel(l)+' · '+_t('{n} véh.',{n:l.buses.length});c.appendChild(x)});
      if(S.taxis.length){var x=accRow('taxi','',sgn(-S.taxis.length*taxiWage()),'neg2');x.className='acr sub2';x.querySelector('.at').textContent=_t('Taxis · {n}',{n:S.taxis.length});c.appendChild(x)}}
  });
  var H=S.hist.slice().reverse().slice(0,30);
  H.forEach(function(h){
    accHead(box,'d'+h.d,_t('Jour {d}',{d:h.d}),sgn(h.net),h.net>=0?'pos2':'neg2',function(c){
      c.appendChild(accRow('ticket','Recettes',sgn(h.ticket!=null?h.ticket:h.rev),'pos2'));if(h.sub)c.appendChild(accRow('bank','Subvention publique',sgn(h.sub),'pos2'));c.appendChild(accRow('gauge','Salaires',sgn(-h.wage),'neg2'));if(h.maint)c.appendChild(accRow('gear','Entretien du réseau',sgn(-h.maint),'neg2'));if(h.interest)c.appendChild(accRow('wallet','Intérêts du prêt',sgn(-h.interest),'neg2'));
      c.appendChild(accRow('users','Voyageurs',nfmt(h.pax),'',_t('Perdus : {n}',{n:nfmt(h.lost)})));c.appendChild(accRow('smile','Satisfaction',Math.round(h.sat*100)+' %',''));
    });
  });
  if(!H.length)box.appendChild(emptyEl('L\u2019historique des jours apparaîtra ici.'));
}
function ticketPanel(box){
  var g=xcall('ticket.get',null),has=typeof g==='number',v=has?g:S.price;
  var c=el('div','cat');c.appendChild(el('h4','','Prix des billets'));c.firstChild.style.fontSize='20px';
  var val=el('div','nm','×'+(+v).toFixed(1));c.appendChild(val);
  var sl=document.createElement('input');sl.type='range';sl.min='0.5';sl.max='2';sl.step='0.1';sl.value=v;sl.setAttribute('aria-label',tr('Prix des billets'));
  sl.oninput=function(){var m=parseFloat(sl.value);val.textContent='×'+m.toFixed(1);if(has)xcall('ticket.set',null,m);else S.price=m};sl.onchange=function(){save()};c.appendChild(sl);
  c.appendChild(el('p','note','Plus cher = plus de recettes par trajet, mais moins de voyageurs et une satisfaction en baisse.'));box.appendChild(c);
}
function loanPanel(box){
  var st=xcall('loan.state',null)||{},c=el('div','cat'),debt=+st.debt||0,mx=Math.max(0,typeof st.available==='number'?st.available:(+st.max||0)-debt);c.appendChild(el('h4','','Prêt'));c.firstChild.style.fontSize='20px';
  var kvs=[['Dette',fmt(debt)],['Disponible',fmt(mx)],['Plafond',fmt(+st.max||0)]];if(debt>0&&st.daily)kvs.push(['Prélèvement par jour',fmt(st.daily)]);if(typeof st.rate==='number')kvs.push(['Taux',_t('{r} % / jour',{r:nfmt(st.rate*100,{maximumFractionDigits:1})})]);
  kvs.forEach(function(r){kv(c,r[0],r[1])});
  var top=Math.max(mx,Math.min(debt,Math.max(0,S.money)));UI.loanA=Math.min(UI.loanA||Math.round(top/2/1000)*1000||top,top);
  if(top>0){
    var val=el('div','nm',fmt(UI.loanA));c.appendChild(val);
    var sl=document.createElement('input');sl.type='range';sl.min='0';sl.max=String(top);sl.step=top>=2000?'500':'1';sl.value=String(UI.loanA);sl.setAttribute('aria-label',tr('Montant'));
    sl.oninput=function(){UI.loanA=+sl.value;val.textContent=fmt(UI.loanA)};c.appendChild(sl);
  }
  var row=el('div','row');row.style.marginTop='10px';
  function go(path,fail){return function(){var n=Math.round(UI.loanA||0);if(n<=0){err('Choisis un montant');return}var r=xcall(path,false,n);if(r===false||typeof r==='string'){err(typeof r==='string'?r:fail);return}SFX.build();refreshUI();save()}}
  var tk=mbtn('Emprunter','plus','pri grow',go('loan.take','Emprunt impossible'));setDisabled(tk,mx<=0);row.appendChild(tk);
  var rp=mbtn('Rembourser','check','grow',go('loan.repay','Remboursement impossible'));setDisabled(rp,debt<=0);row.appendChild(rp);
  tk.style.flex='1';rp.style.flex='1';c.appendChild(row);box.appendChild(c);
}

// ---------- feuille « Recherche » ----------
function pinSvg(col){var s=el('span','pinic');s.innerHTML='<svg viewBox="0 0 24 30" width="30" height="38"><path d="M12 1a9 9 0 0 0-9 9c0 6.5 9 19 9 19s9-12.5 9-19a9 9 0 0 0-9-9z" fill="'+col+'"/><circle cx="12" cy="10" r="3.6" fill="#fff"/></svg>';return s}
function filterSheet(box){
  shHead(box,'Lieux sur la carte');
  UI.flt=UI.flt||{};var cats=[['stops','Quartiers desservis',nodes.filter(servedNode).length,'#2f9e5a','arrêt'],['res','Résidentiel',0,TYPES.res.col,'lieu'],['com','Commerces',0,TYPES.com.col,'lieu'],['off','Bureaux et gares',0,TYPES.off.col,'lieu'],['ind','Industrie',0,TYPES.ind.col,'lieu']];
  ['res','com','off','ind'].forEach(function(t,i){cats[i+1][2]=nodes.filter(function(n){return n.type===t&&!servedNode(n)}).length});
  var allOn=cats.every(function(c){return UI.flt[c[0]]!==false});
  var hb=mbtn(allOn?'Tout masquer':'Tout afficher','','block',function(){SFX.click();cats.forEach(function(c){UI.flt[c[0]]=allOn?false:true});renderSheet();updateFloat()});hb.style.marginBottom='6px';box.appendChild(hb);
  box.appendChild(el('p','note','Les lieux masqués restent actifs ; seul leur affichage change. Les quartiers non desservis sont classés par type.'));
  cats.forEach(function(c){
    var on=UI.flt[c[0]]!==false,r=el('div','flt');var fi=el('span','fi');fi.appendChild(pinSvg(c[3]));r.appendChild(fi);
    var t=el('div','ft');t.appendChild(el('b','',c[1]));t.appendChild(el('small','',_t(c[4]==='arrêt'?'{n} arrêt{n#|s}':'{n} lieu{n#|x}',{n:c[2]})));r.appendChild(t);
    var sw=el('button','swt');sw.type='button';sw.setAttribute('role','switch');sw.setAttribute('aria-checked',on?'true':'false');sw.setAttribute('aria-label',tr(c[1]));sw.onclick=function(){SFX.click();UI.flt[c[0]]=!on;renderSheet();updateFloat()};r.appendChild(sw);box.appendChild(r);
  });
}
// ---------- zones, contrats (API optionnelle window.TM_X.zones) ----------
SVG.contract='<path d="M6 3h9l4 4v14H6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14 3v5h5M9 12h7M9 16h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
SVG.globe='<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" fill="none" stroke="currentColor" stroke-width="2"/>';
SVG.unlock='<rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 11V8a4 4 0 0 1 7.5-2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>';
function zonesRaw(){var z=xcall('zones.list',null);return Array.isArray(z)?z:null}
function zNodes(z){var a=Array.isArray(z&&z.nodes)?z.nodes:[],o=[];a.forEach(function(x){var i=typeof x==='number'?x:-1;if(typeof x==='string'){for(var j=0;j<nodes.length;j++)if(nodes[j].name===x){i=j;break}}if(i>=0&&nodes[i])o.push(i)});return o}
function zoneInfo(){
  var now=Date.now(),Z=UI.zc;if(Z&&now-Z.t<350&&Z.S===S)return Z;
  var l=zonesRaw(),map={};if(l)l.forEach(function(z){zNodes(z).forEach(function(i){map[i]=z})});
  UI.zc={t:now,S:S,list:l,map:map};return UI.zc;
}
function zoneOf(i){return zoneInfo().map[i]||null}
function nodeLocked(i){var z=zoneOf(i);return !!(z&&!z.open)}
function zoneName(z){return z?tr(z.name||z.id):''}
function ctTitle(c){return c?tr(c.title||'Contrat'):''}
function rewardOf(r){return typeof r==='number'?r:r&&typeof r.money==='number'?r.money:0}
function pctOf(v){v=+v;return isFinite(v)?Math.max(0,Math.min(100,v)):0}
function zoneWatch(){
  var Z=zoneInfo();if(!Z.list){UI.zs=null;return}
  if(UI.zsS!==S){UI.zsS=S;UI.zs=null}
  var prev=S.sandbox?null:UI.zs,cur={};Z.list.forEach(function(z){cur[z.id]=!!z.open;if(prev&&prev[z.id]===false&&z.open){zoneBanner(z);if(!UI.moved&&!S.build)UI.vt=homeView(0)}});UI.zs=cur;
}
function zoneBanner(z){
  var b=$('#zban');if(!b)return;clear(b);b.appendChild(icEl('unlock'));
  var d=el('div');d.appendChild(el('b','',_t('Contrat accompli : zone {z} ouverte !',{z:zoneName(z)})));
  var r=rewardOf(z.contract&&z.contract.reward);if(r)d.appendChild(el('small','',_t('Prime : {m}',{m:sgn(r)})));
  b.appendChild(d);b.classList.add('show');SFX.build();UI.zc=null;
  var ni=zNodes(z)[0];if(ni!==undefined&&!S.build&&!UI.sheet)centerOn(ni);
  clearTimeout(UI.zbT);UI.zbT=setTimeout(function(){b.classList.remove('show')},5200);
}
// contrat de la ville : les deux lieux à relier pulsent, reliés par un tracé en pointillés
var lgT=0,lgV=null;
function drawLinkGoal(k,t){
  if(t-lgT>0.5||t<lgT){lgT=t;lgV=linkTargets()}
  if(!lgV||lgV[0]<0||lgV[1]<0)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  var a=nodes[lgV[0]],b=nodes[lgV[1]],ax=a.x*k+vTX,ay=a.y*k+vTY,bx=b.x*k+vTX,by=b.y*k+vTY,ph=(t%1.6)/1.6;
  ctx.save();ctx.setLineDash([6,7]);ctx.lineDashOffset=-t*14;ctx.lineWidth=2.5;ctx.strokeStyle='rgba(232,163,23,.8)';ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.setLineDash([]);
  [[ax,ay],[bx,by]].forEach(function(p){
    ctx.strokeStyle='rgba(232,163,23,'+(0.9*(1-ph)).toFixed(3)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(p[0],p[1],14+ph*20,0,6.2832);ctx.stroke();
    ctx.strokeStyle='#e8a317';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(p[0],p[1],15,0,6.2832);ctx.stroke();
  });
  ctx.restore();
}
// cartouches de zones déjà posés (obstacles pour les noms de quartiers)
var ZP=[],UIOB={t:-1e9,r:[]};
// rectangles des boutons flottants et bulles posés sur la carte (coordonnées du canevas), relus au plus une fois par seconde
function uiObst(){
  var now=performance.now();if(now-UIOB.t<1000)return UIOB.r;UIOB.t=now;var R=[];
  try{var c=cv.getBoundingClientRect();document.querySelectorAll('.fb .fbtn,.fb .zbtn,#topstack>*,#coach').forEach(function(e){if(e.hidden||e.offsetParent===null)return;var b=e.getBoundingClientRect();if(b.width&&b.height)R.push([b.left-c.left,b.top-c.top,b.width,b.height])})}catch(e){}
  return UIOB.r=R;
}
function zoneFree(x,y,w,h){
  var U=uiObst();for(var u=0;u<U.length;u++){var q=U[u];if(x<q[0]+q[2]+4&&x+w>q[0]-4&&y<q[1]+q[3]+4&&y+h>q[1]-4)return false}
  for(var j=0;j<ZP.length;j++){var r=ZP[j];if(x<r[0]+r[2]&&x+w>r[0]&&y<r[1]+r[3]&&y+h>r[1])return false}
  if(lb)for(var i=0;i<lb.n;i++){if(lb.ow[i]&&x<lb.ox[i]+lb.ow[i]+4&&x+w>lb.ox[i]-4&&y<lb.oy[i]+lb.oh[i]+4&&y+h>lb.oy[i]-4)return false;
}
  return true;
}
function drawZones(k){
  ZP=[];
  // zones fermées : un voile discret (union des disques, sans hachures) + un seul cartouche « verrou + nom » au centre de la zone
  var Z=zoneInfo();if(!Z.list)return;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  var R=Math.max(22,46*k);
  Z.list.forEach(function(z){
    if(z.open)return;var ids=zNodes(z);if(!ids.length)return;
    var sx=0,sy=0,cnt=0,vis=0;
    ctx.beginPath();
    ids.forEach(function(i){
      var n=nodes[i],x=n.x*k+vTX,y=n.y*k+vTY;sx+=x;sy+=y;cnt++;
      if(x<-R||x>cw+R||y<-R||y>ch+R)return;vis++;
      ctx.moveTo(x+R,y);ctx.arc(x,y,R,0,6.2832);
    });
    if(vis&&!GEO){ctx.fillStyle='rgba(28,36,40,.22)';ctx.fill('nonzero')}
    if(!cnt)return;
    // cartouche sur le quartier de la zone le plus éloigné des quartiers ouverts (évite de masquer leurs noms)
    var cand=ids.map(function(i){var m=1e9;nodes.forEach(function(q){if(nodeOpen(q.i))m=Math.min(m,dist(q,nodes[i]))});return{i:i,m:m}}).sort(function(a,b){return b.m-a.m});
    var nm=zoneName(z),fs=Math.max(11,Math.min(14,12*Math.pow(k/0.8,0.3)));
    ctx.font='700 '+fs+'px system-ui,sans-serif';ctx.textAlign='left';ctx.textBaseline='middle';
    var tw=ctx.measureText(nm).width,w=tw+fs*2.6,h=fs+12,dy=Math.max(16,R*0.45),best=null;
    // essaie plusieurs quartiers de la zone et plusieurs positions : la première place libre (sans marqueur ni nom ni autre cartouche) gagne
    for(var ci=0;ci<cand.length&&ci<8&&!best;ci++){var nd=nodes[cand[ci].i],bx=nd.x*k+vTX,by=nd.y*k+vTY;
      [[0,dy],[0,-dy],[0,dy*2.1],[0,-dy*2.1],[w*0.6,dy],[-w*0.6,dy],[w*0.6,-dy],[-w*0.6,-dy]].some(function(o2){var o=o2[1],px=Math.max(4,Math.min(cw-4-w,bx+o2[0]-w/2)),py=by+o-h/2;
        if(py<4||py+h>ch-4||bx<-80||bx>cw+80)return false;if(!zoneFree(px,py,w,h))return false;best={x0:px,y0:py};return true})}
    if(!best){var n0=nodes[cand[0].i],fx=n0.x*k+vTX,fy=n0.y*k+vTY+dy;if(fx<-80||fx>cw+80||fy<-40||fy>ch+40)return;best={x0:Math.max(4,Math.min(cw-4-w,fx-w/2)),y0:fy-h/2}}
    var x0=best.x0,y0=best.y0,y=y0+h/2;ZP.push([x0,y0,w,h]);
    ctx.fillStyle='rgba(27,35,33,.9)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x0,y0,w,h,h/2);else ctx.rect(x0,y0,w,h);ctx.fill();
    drawLock(x0+fs*1.05,y,fs*0.95);
    ctx.fillStyle='#eef3f1';ctx.fillText(nm,x0+fs*1.9,y+0.5);
  });
}
function drawLock(x,y,s){
  ctx.save();ctx.translate(x,y);ctx.strokeStyle='#eef3f1';ctx.lineWidth=s*0.2;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(0,-s*0.15,s*0.38,Math.PI,0);ctx.stroke();
  ctx.fillStyle='#eef3f1';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(-s*0.55,-s*0.15,s*1.1,s*0.85,s*0.15);else ctx.rect(-s*0.55,-s*0.15,s*1.1,s*0.85);ctx.fill();
  ctx.fillStyle='#1b2321';ctx.beginPath();ctx.arc(0,s*0.22,s*0.1,0,6.2832);ctx.fill();ctx.restore();
}
function lockedTap(i){
  var z=zoneOf(i);SFX.error();
  var zm=_t('Zone fermée : {z}. Accomplis son contrat pour l\u2019ouvrir.',{z:zoneName(z)});
  if(S.build)buildErr('zone',zm);else{toast(zm,'bad');UI.sheet='con';UI.cz=z&&z.id;refreshUI()}
}
// verrou d'un mode : renvoie null si utilisable, sinon {zone,contract}
function modeLock(m){
  if(dailyBan(m))return{ban:1};
  if(!m||!X()||typeof X().unlocked!=='function')return null;
  var ok=xcall('unlocked',true,m);if(ok!==false)return null;
  var L=zoneInfo().list||[],f=null,g=null;
  L.forEach(function(z){if(z.open)return;var u=[].concat((z.contract&&z.contract.unlocks)||z.unlocks||[]);if(u.indexOf(m)>=0&&!f)f=z;if(!g&&z.contract)g=z});
  var z=f||g;return{zone:z||null,contract:z&&z.contract||null};
}
function lockText(lk){
  if(lk&&lk.ban)return tr('Indisponible pendant ce défi');
  if(!lk||!lk.zone)return _t('Verrouillé : accomplis un contrat pour le débloquer.');
  return _t('Débloqué par le contrat « {c} » ({z})',{c:lk.contract?ctTitle(lk.contract):zoneName(lk.zone),z:zoneName(lk.zone)});
}
function contractsSheet(box){
  var L=zonesRaw();
  shHead(box,'Contrats');
  if(!L||!L.length){box.appendChild(emptyEl('Les contrats ne sont pas disponibles dans cette version.'));return}
  var no=L.filter(function(z){return z.open}).length;
  var sm=el('div','zsum');sm.appendChild(icEl('unlock'));sm.appendChild(el('b','',_t('{a} / {b} zones ouvertes',{a:no,b:L.length})));box.appendChild(sm);
  var bar=el('div','pbar'),bi=el('i');bi.style.width=Math.round(no/L.length*100)+'%';bar.appendChild(bi);box.appendChild(bar);
  box.appendChild(el('p','note','Accomplis les contrats pour ouvrir de nouvelles zones de la ville. Chaque contrat rapporte une prime en euros.'));
  var order=L.slice().sort(function(a,b){return (a.open?1:0)-(b.open?1:0)});
  order.forEach(function(z){
    var c=z.contract,card=el('div','zc'+(z.open?' open':'')+(UI.cz===z.id?' foc':''));
    var h=el('div','zh');var ic=el('span','zi');ic.appendChild(icEl(z.open?'unlock':'lock'));h.appendChild(ic);
    var tt=el('div','zt');tt.appendChild(el('b','',zoneName(z)));tt.appendChild(el('small','',z.open?'Zone ouverte':'Zone fermée'));h.appendChild(tt);
    var chp=el('span','zst'+(z.open?' ok':''),z.open?'Ouverte':'Fermée');h.appendChild(chp);card.appendChild(h);
    if(c&&!z.open){
      card.appendChild(el('div','zct',ctTitle(c)));
      var cd=Array.isArray(c.conds)?c.conds:[];
      cd.forEach(function(x){var r=el('div','zcd'),p=pctOf(x.pct);var tp=el('div','t');tp.appendChild(el('span','',tr(x.label||'')));tp.appendChild(el('span','',Math.round(p)+' %'));r.appendChild(tp);
        var b=el('div','pbar'),i2=el('i');i2.style.width=p+'%';b.appendChild(i2);r.appendChild(b);r.setAttribute('role','progressbar');r.setAttribute('aria-valuenow',String(Math.round(p)));r.setAttribute('aria-valuemin','0');r.setAttribute('aria-valuemax','100');r.setAttribute('aria-label',tr(x.label||''));card.appendChild(r)});
      var rw=rewardOf(c.reward),ft=el('div','zf');
      if(typeof c.pct==='number'){ft.appendChild(el('span','zp',_t('Progression {p} %',{p:Math.round(pctOf(c.pct))})))}
      if(rw)ft.appendChild(chipE(_t('Prime {m}',{m:'+'+fmt(rw)}),'m'));
      card.appendChild(ft);
    }else if(c&&rewardOf(c.reward)&&z.open)card.appendChild(el('div','zct ok',_t('Contrat « {c} » accompli',{c:ctTitle(c)})));
    var ids=zNodes(z);
    if(ids.length){var go=mbtn('Voir sur la carte','pin','sm',function(){SFX.click();if(!isSide())UI.sheet=null;centerOn(ids[0]);refreshUI()});go.style.marginTop='10px';card.appendChild(go)}
    box.appendChild(card);
  });
  if(UI.cz){var f=box.querySelector('.zc.foc');if(f)setTimeout(function(){try{f.scrollIntoView({block:'nearest'})}catch(e){}},30);UI.cz=null}
}
function opsSheet(box){
  var U=window.TM_UPG,list=null;
  try{list=U&&typeof U.networkList==='function'?U.networkList():null}catch(e){list=null}
  if(!Array.isArray(list)){box.appendChild(emptyEl('Les améliorations du réseau ne sont pas encore disponibles.'));return}
  if(!list.length){box.appendChild(emptyEl('Rien à améliorer pour l\u2019instant.'));return}
  box.appendChild(el('p','note','Améliorations du réseau : elles s\u2019achètent en euros et s\u2019appliquent à toutes tes lignes.'));
  list.forEach(function(n){
    var c=el('div','ops'),l=el('div');l.appendChild(el('h4','',tr(n.name||n.id)));
    var cur=(n.level|0)||(n.owned||n.done?1:0),lvls=Array.isArray(n.levels)?n.levels:(n.max>0?Array.apply(null,Array(n.max)).map(function(_,i){return{label:_t('Niv. {n}',{n:i+1}),cost:i===cur?n.cost:undefined}}):[{label:'1',cost:n.cost}]),lv=el('div','lv');
    lvls.forEach(function(x,i){if(i)lv.appendChild(el('i'));lv.appendChild(el('span',i<cur?'d':i===cur?'on':'',x.label))});l.appendChild(lv);c.appendChild(l);
    var nx=lvls[cur],cost=n.owned?null:lvls.length?(nx?nx.cost:null):(cur?null:n.cost),lock=n.locked||n.unlocked===false;
    var b=mbtn(cost==null?'Max':fmt(cost),'','pri',function(){
      var r;try{r=U.buyNetwork(n.id)}catch(e){r=false}
      if(r===false||typeof r==='string'){err(typeof r==='string'?r:'Amélioration impossible');return}SFX.build();refreshUI();save()});
    setDisabled(b,cost==null||lock||S.money<cost);c.appendChild(b);if(n.desc||n.effect)c.appendChild(el('p','',tr(n.desc||n.effect)));
    if(cost!=null&&S.money<cost&&!lock)c.appendChild(el('div','why',_t('Il manque {m}',{m:fmt(cost-S.money)})));
    box.appendChild(c);
  });
}

// ---------- sauvegarde ----------
var KEY='tm4-lille',SB=false;   // SB : mode bac à sable de la partie en cours (clé de sauvegarde 'tm4-<ville>-sb')
function clearSave(){try{localStorage.removeItem(KEY)}catch(e){}}
function saveProg(){try{localStorage.setItem('tm4-prog',JSON.stringify(PROG))}catch(e){}}
function loadProg(){
  try{var j=localStorage.getItem('tm4-prog')||localStorage.getItem('tm3-prog');if(j){var o=JSON.parse(j);if(o&&typeof o==='object')for(var k in o)PROG[k]=o[k]}}catch(e){}
  PROG.unlocked=CITIES.length;if(!PROG.stars||typeof PROG.stars!=='object')PROG.stars={};if(!PROG.best||typeof PROG.best!=='object')PROG.best={};
  var ac={};if(PROG.ach&&typeof PROG.ach==='object')ACH.forEach(function(a){if(PROG.ach[a[0]]===true)ac[a[0]]=true});PROG.ach=ac;
  var ek={};if(PROG.evk&&typeof PROG.evk==='object')EVK.forEach(function(k){if(PROG.evk[k]===true)ek[k]=true});PROG.evk=ek;
  carInit();
}
function save(){
  try{
    if(!S||S.over||S.daily)return;
    localStorage.setItem(KEY,JSON.stringify({v:6,dpx:S.dayPax|0,dl:S.dayLost|0,drb:S.dayRevBy,lm:S.lastMaint|0,m:S.money,t:S.time,d:S.day,s:S.sat,sv:S.served,ls:S.lost,pr:S.price,seq:S.lineSeq,done:S.done,ne:S.nextEvent,lr:S.lastRev,lw:S.lastWage,dr:S.dayRev,won:S.won,tx:S.taxis.length,tr:S.taxiRev,tt:S.taxiTrips,nr:S.noRoute,hist:S.hist.slice(-60),zo:Object.keys(S.zopen).filter(function(k){return S.zopen[k]}).map(Number),cd:S.cdone,cbs:S.cb,sk:S.streak,zn:S.zeroN,net:S.net,dp:S.depots,ln:Math.round(S.loan),msd:Object.keys(S.ms),km:S.km,sb:S.sandbox?1:0,sbi:S.sbInit?1:0,xf:S.xfers,en:S.evn,evt:S.evt,evts:S.evts.slice(-20),
      rates:nodes.map(function(n){return n.rate}),
      lines:S.lines.map(function(l){return{id:l.id,md:l.mode,c:l.color,st:l.stops,b:l.buses.map(function(b){return b.type}),a:l.buses.map(function(b){return b.age|0}),rp:l.revPrev,px:l.pax,pp:l.paxPrev|0,r:Math.round((l.rev||0)*100)/100,dp:l.dayPax|0,wp:l.wPrev,mp:l.mPrev,lh:l.lh||[],fs:l.fS||0,fn:l.fN||0,rf:l.dRef|0,xo:l.xo||{},xi:l.xi||{},u:Object.keys(l.upg||{}).filter(function(k){return l.upg[k]})}})}));
  }catch(e){}
}
function loadXM(o){var r={};if(o&&typeof o==='object')Object.keys(o).slice(0,20).forEach(function(k){var id=Math.floor(+k);if(id>0)r[id]=Math.floor(num(o[k],0,0,1e9))});return r}
function loadLH(a){var r=[];if(Array.isArray(a))a.slice(-LH_MAX).forEach(function(h){if(h&&typeof h==='object'&&isFinite(h.d)){var rv=Math.round(num(h.rev,0,0,1e9)),w=Math.round(num(h.wage,0,0,1e9)),m=Math.round(num(h.maint,0,0,1e9));r.push({d:Math.floor(num(h.d,1,1,9999)),rev:rv,wage:w,maint:m,net:rv-w-m,pax:Math.floor(num(h.pax,0,0,1e9)),fill:num(h.fill,0,0,1),ref:Math.floor(num(h.ref,0,0,1e9)),xo:loadXM(h.xo),xi:loadXM(h.xi),veh:Math.floor(num(h.veh,0,0,100))})}});return r}
function num(x,def,lo,hi){x=+x;if(!isFinite(x))return def;if(lo!==undefined&&x<lo)return lo;if(hi!==undefined&&x>hi)return hi;return x}
// load() lit les formats v4 et v5, valide tout (valeurs finies, lignes/arrêts/véhicules cohérents) et n'écrase l'état qu'une fois la lecture réussie.
function load(){
  var old=S;
  try{
    var j=localStorage.getItem(KEY);if(!j)return false;
    var o=JSON.parse(j);
    if(!o||typeof o!=='object'||(o.v!==4&&o.v!==5&&o.v!==6)||!Array.isArray(o.rates)||o.rates.length!==nodes.length||!Array.isArray(o.lines))return false;
    var T=blank(),i,ids={},maxId=0;
    T.day=Math.floor(num(o.d,1,1,9999));
    T.time=(T.day-1)*CFG.dayLen+(((num(o.t,0,0,1e9)%CFG.dayLen)+CFG.dayLen)%CFG.dayLen);
    T.sandbox=o.sb===1||o.sb===true;T.sbInit=T.sandbox&&(o.sbi===1||o.sbi===true);T.money=num(o.m,CITY.start,T.sandbox?-1e12:-1e7,T.sandbox?1e12:1e9);T.xfers=Math.floor(num(o.xf,0,0,1e9));
    T.km=num(o.km,0,0,1e9);
    S=T;initX();T.depots=Math.floor(num(o.dp,1,1,DEP.max));
    if(Array.isArray(o.zo)){
      T.zopen={0:1};o.zo.slice(0,20).forEach(function(k){if(typeof k==='number'&&k%1===0&&k>=0&&k<nZones())T.zopen[k]=1});
      T.cdone=Math.floor(num(o.cd,0,0,nZones()-1));
      // cohérence : la chaîne de contrats ouvre exactement les zones 0..cdone
      for(var zk=0;zk<nZones();zk++)if(zk<=T.cdone)T.zopen[zk]=1;
      for(var zj=T.cdone+1;zj<nZones();zj++)delete T.zopen[zj];
    }else{for(var zq=0;zq<nZones();zq++)T.zopen[zq]=1;T.cdone=Math.max(0,nZones()-1)}
    if(o.cbs&&typeof o.cbs==='object')T.cb={served:Math.floor(num(o.cbs.served,0,0,T.served+1e9)),zero:Math.floor(num(o.cbs.zero,0,0,1e9)),day:Math.floor(num(o.cbs.day,1,1,9999)),loss:num(o.cbs.loss,100,0,100)};
    T.streak=Math.floor(num(o.sk,0,0,9999));T.zeroN=Math.floor(num(o.zn,0,0,1e9));
    if(o.net&&typeof o.net==='object')NETU.forEach(function(r){var v=Math.floor(num(o.net[r[0]],0,0,r[2].length));if(v)T.net[r[0]]=v});
    syncZones();
    T.loan=Math.floor(num(o.ln,0,0,loanMax()));
    if(Array.isArray(o.msd))o.msd.slice(0,100).forEach(function(k){if(MS.some(function(m){return m.id===k}))T.ms[k]=1});T.evn=Math.floor(num(o.en,0,0,1e9));T.sat=num(o.s,0.7,0,1);T.served=Math.floor(num(o.sv,0,0,1e9));T.lost=Math.floor(num(o.ls,0,0,1e9));
    T.price=num(o.pr,1,0.5,2);T.nextEvent=num(o.ne,T.time+100,0,1e9);T.lastRev=num(o.lr,0,0,1e9);T.lastWage=num(o.lw,0,0,1e9);T.dayRev=num(o.dr,0,0,1e9);
    T.won=!!o.won;T.dayPax=Math.floor(num(o.dpx,0,0,1e9));T.dayLost=Math.floor(num(o.dl,0,0,1e9));T.lastMaint=Math.floor(num(o.lm,0,0,1e9));if(o.drb&&typeof o.drb==='object')for(var rk in T.dayRevBy)T.dayRevBy[rk]=num(o.drb[rk],0,0,1e9);T.taxiRev=num(o.tr,0,0,1e9);T.taxiTrips=Math.floor(num(o.tt,0,0,1e9));T.noRoute=Math.floor(num(o.nr,0,0,1e9));
    T.done={};if(o.done&&typeof o.done==='object')for(var k in o.done)if(o.done[k]&&MISSIONS.some(function(m){return m.id===k}))T.done[k]=1;
    if(Array.isArray(o.hist))T.hist=o.hist.filter(function(h){return h&&typeof h==='object'&&isFinite(h.d)&&isFinite(h.rev)}).slice(-60);
    o.lines.slice(0,CFG.maxLines).forEach(function(x){
      if(!x||!MODES[x.md]||!Array.isArray(x.st)||x.st.length<2)return;
      var seen={},ok=true;
      x.st.forEach(function(q){if(typeof q!=='number'||q%1!==0||q<0||q>=nodes.length||seen[q]||(MODES[x.md].rail&&!nodes[q].rail)||!nodeOpen(q))ok=false;seen[q]=1});
      var id=Math.floor(num(x.id,0,1,1e9));
      if(!ok||!id||ids[id])return;
      ids[id]=1;maxId=Math.max(maxId,id);
      var l={id:id,mode:x.md,color:typeof x.c==='string'?x.c.slice(0,20):COLORS[0],stops:x.st.slice(),legs:[],buses:[],revPrev:num(x.rp,0,0,1e9),pax:Math.floor(num(x.px,0,0,1e9)),dayPax:Math.floor(num(x.dp,0,0,1e9)),paxPrev:Math.floor(num(x.pp,0,0,1e9)),upg:{},rev:num(x.r,0,0,1e9),wPrev:x.wp==null?null:num(x.wp,0,0,1e9),mPrev:x.mp==null?null:num(x.mp,0,0,1e9),lh:loadLH(x.lh),dRef:Math.floor(num(x.rf,0,0,1e9)),xo:loadXM(x.xo),xi:loadXM(x.xi),fS:num(x.fs,0,0,1e9),fN:Math.floor(num(x.fn,0,0,1e9))};
      if(Array.isArray(x.u))x.u.forEach(function(k){if(typeof k==='string'&&UPG[x.md].some(function(d){return d[0]===k}))l.upg[k]=true});
      buildLegs(l);
      (Array.isArray(x.b)?x.b:[]).slice(0,40).forEach(function(t){addVeh(l,t)});
      if(Array.isArray(x.a))l.buses.forEach(function(b,i){b.age=Math.floor(num(x.a[i],0,0,999))});
      if(!l.buses.length)addVeh(l);
      // anciennes sauvegardes : pas de bilan figé, on reconstitue celui de la veille avec la flotte chargée
      if(l.wPrev===null&&(l.revPrev>0||T.day>1)){l.wPrev=wagesOf(l);l.mPrev=upkeepOf(l)}
      S.lines.push(l);
    });
    S.lineSeq=Math.max(Math.floor(num(o.seq,0,0,1e9)),maxId);
    T.depots=Math.max(T.depots,Math.min(DEP.max,Math.ceil(vehCount()/DEP.cap)));
    if(T.cb.served>T.served)T.cb.served=T.served;if(T.cb.zero>T.zeroN)T.cb.zero=T.zeroN;if(T.cb.day>T.day)T.cb.day=T.day;
    nodes.forEach(function(n,i){n.rate=num(o.rates[i],n.base,0,n.base*3);n.q=[];n.boost=0;n.dc={};n.gen=0;n.acc=0});
    loadEvents(o);
    for(i=0;i<Math.min(TAXI.max,Math.floor(num(o.tx,0,0,100)));i++)addTaxi();
    netChanged();return true;
  }catch(e){S=old;if(S)syncZones();return false}
}

// validation des événements sauvegardés (S est déjà la nouvelle partie)
function loadEvents(o){
  S.evts=[];
  if(Array.isArray(o.evts))o.evts.slice(-20).forEach(function(x){
    if(x&&typeof x==='object'&&EVK.indexOf(x.kind)>=0)S.evts.push({kind:x.kind,label:typeof x.label==='string'?x.label.slice(0,90):'',day:Math.floor(num(x.day,1,1,9999)),t:num(x.t,0,0,1e9)});
  });
  var e=o.evt;if(!e||typeof e!=='object'||EVK.indexOf(e.kind)<0)return;
  var nd=Math.floor(num(e.node,-1,-1,1e6)),until=num(e.until,0,0,1e9);
  if(nd<0||nd>=nodes.length||e.node%1!==0||until<=S.time||until>S.time+EVD[e.kind]+5)return;
  var v={node:nd,type:nodes[nd].type,until:until,kind:e.kind,label:typeof e.label==='string'?e.label.slice(0,90):''};
  if(e.kind==='greve'||e.kind==='panne'){
    var l=lineById(e.line);if(!l)return;v.line=l.id;
    if(e.kind==='panne'){var vi=Math.floor(num(e.vi,-1,-1,1e6));if(vi<0||vi>=l.buses.length)return;v.vi=vi}
  }else if(e.kind==='travaux'){
    var a=Math.floor(num(e.a,-1,-1,1e6)),b=Math.floor(num(e.b,-1,-1,1e6));
    if(a<0||b<0||a>=nodes.length||b>=nodes.length||a===b)return;
    v.a=a;v.b=b;v.ek=edgeKey(a,b);
  }else if(e.kind==='match'){
    var d=Math.floor(num(e.dest,-1,-1,1e6));if(d<0||d>=nodes.length||d===nd)return;
    v.dest=d;v.p1=num(e.p1,until,0,1e9);v.ph=e.ph?1:0;v.burst=Math.floor(num(e.burst,0,0,40));v.bt=0;
    if(!v.ph&&v.p1>S.time)nodes[nd].boost=v.p1;
  }else if(e.kind==='pic'){nodes[nd].boost=until}
  S.evt=v;
}

// ---------- boucle & démarrage ----------
function startCity(id,sb,fresh){
  var c=CITIES.filter(function(x){return x.id===id})[0]||CITIES[0];
  if(S&&CITY)save();
  SB=!!sb;CITY=c;KEY='tm4-'+c.id+(SB?'-sb':'');PROG.last=c.id;PROG.lastSb=SB;saveProg();scaleMissions();
  if(fresh){try{localStorage.removeItem(KEY)}catch(e){}}
  S=null;genCity(c);newGame();resetView();
  var resumed=load();S.sandbox=SB;UI.sbPick=SB;UI.hudC={};
  closeMenu();hideOverlay();closeHome();uiReset();refreshUI();updateSpeedUI();
  // pas de « partie reprise » pour une partie vide (ville lancée en arrière-plan à l'ouverture du jeu)
  if(resumed&&(S.day>1||S.lines.length||S.taxis.length))toast(c.name+' · '+_t('partie reprise (jour {d})',{d:S.day})+(SB?' · '+tr('bac à sable'):''));
}
var last=0,saveT=0;
function frame(ts){
  var dt=Math.min(0.1,(ts-last)/1000||0);last=ts;
  var sim=(S.modal||S.ovl||(S.daily&&S.daily.ph!=='run'))?0:dt*S.speed;
  if(!S.over&&sim>0){while(sim>0){var d=Math.min(0.05,sim);step(d);sim-=d}}
  saveT+=dt;if(saveT>5){saveT=0;save()}
  draw();hudNew();uiFrame();
  requestAnimationFrame(frame);
}
function boot(){
  loadProg();soundOn=PROG.sound!==false;LANG=LANGS.indexOf(PROG.lang)>=0?PROG.lang:detectLang();setDocLang();applyStatic();
  fit();
  var id=CITIES.filter(function(c,i){return c.id===PROG.last&&i<PROG.unlocked})[0];
  CITY=CITIES[0];
  startCity(id?id.id:'lille',!!PROG.lastSb&&!!id);achPrime();
  bindUI();applySettings();refreshUI();applyStatic();
  if(!(S.day>1||S.lines.length||S.taxis.length))openHome();
  window.addEventListener('resize',function(){fit();if((cw<ch)!==portrait){layout();UI.moved=false}if(!UI.moved){UI.vt=null;UI.fit=false;resetView()}refreshUI()});
  document.addEventListener('visibilitychange',function(){if(document.hidden)save()});
  requestAnimationFrame(frame);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.__TM_HOOK=function(){return{setLang:setLang,openHome:openHome,closeHome:closeHome,toggleCard:toggleCard,renderObj:renderObj,centerOn:centerOn,X:X,refreshUI:refreshUI,nodeScreen:nodeScreen,tap:tap,UI:UI,openMenu:openMenu,openTab:openTab,startTutorial:startTutorial,endTutorial:endTutorial,startBuild:startBuild,showWin:showWin,showLose:showLose,dayCard:dayCard,toast:toast,hideOverlay:hideOverlay,draw:draw,fxPop:fxPop,fxPing:fxPing,get view(){return view},get gfx(){return window.GFX},get S(){return S},get nodes(){return nodes},get edges(){return edges},startCity:startCity,step:step,buildLegs:buildLegs,netChanged:netChanged,addVeh:addVeh,addTaxi:addTaxi,get CITY(){return CITY},MODES:MODES,VT:VT,
  TAXI:TAXI,CFG:CFG,MISSIONS:MISSIONS,CITIES:CITIES,plan:plan,planFrom:planFrom,arrive:arrive,dropLine:dropLine,dispatchTaxis:dispatchTaxis,moveTaxi:moveTaxi,save:save,load:load,layout:layout,genCity:genCity,blank:blank,newGame:newGame,lineById:lineById,wagesOf:wagesOf,taxiWage:taxiWage,endDay:endDay,segsOk:segsOk,fixPax:fixPax,checkMissions:checkMissions,sanity:sanity,
  buildLine:buildLine,routeGeom:routeGeom,routeGraph:routeGraph,nearV:nearV,dijkstra:dijkstra,baseMs:function(){return baseT},linkTargets:linkTargets,renewLine:renewLine,wornN:wornN,upkeepOf:upkeepOf,VLIFE:VLIFE,lineCheck:lineCheck,GOAL:GOAL,goalOk:goalOk,canPay:canPay,devAll:devAll,coverage:coverage,milestones:milestones,checkMilestones:checkMilestones,subPct:subPct,loanMax:loanMax,depCap:depCap,vcost:vcost,modeOk:modeOk,unlocked:unlocked,vtOk:vtOk,MS:MS,NETU:NETU,CT:CT,DEP:DEP,LOAN:LOAN,SUB:SUB,netLv:netLv,openAll:openAll,openCount:openCount,nodeOpen:nodeOpen,syncZones:syncZones,contracts:contracts,contractDefs:contractDefs,checkContracts:checkContracts,zonesList:zonesList,condValue:condValue,networkList:networkList,buyNetwork:buyNetwork,depBuild:depBuild,depCost:depCost,loanTake:loanTake,loanRepay:loanRepay,loanState:loanState,subsidy:subsidy,vehCount:vehCount,initX:initX,upgFx:upgFx,capOf:capOf,UPG:UPG,TRAF:TRAF,updateTraffic:updateTraffic,startEvent:startEvent,evtOn:evtOn,edgeKey:edgeKey,checkAch:checkAch,unlockAch:unlockAch,setSandbox:setSandbox,ACH:ACH,EVK:EVK,loadEvents:loadEvents,buyVehicle:buyVehicle,buySim:buySim,ZP:function(){return ZP},vtOk:vtOk,sideSVG:sideSVG,unlockNeed:unlockNeed,advisor:advisor,lineAnalysis:lineAnalysis,linePartners:linePartners,feederValue:feederValue,sellGain:sellGain,fleetNow:fleetNow,lineProfit:lineProfit,lineWait:lineWait,waitAt:waitAt,lineEarly:lineEarly,lineFill:lineFill,lineSatV:lineSatV,alertsList:alertsList,sellVehicle:sellVehicle,removeLine:removeLine,buyTaxi:buyTaxi,sellTaxi:sellTaxi,lineCost:lineCost,lineStats:lineStats,topDest:topDest,cityStats:cityStats,peakMult:peakMult,dayPhase:dayPhase,pxKm:function(){return pxKm},get KEY(){return KEY},get PROG(){return PROG},loadProg:loadProg,win:win,lose:lose,startDaily:startDaily,dailyDef:dailyDef,dailyNo:dailyNo,dailyGo:dailyGo,dailyEnd:dailyEnd,dailyScore:dailyScore,dailyRecord:dailyRecord,dailyShareText:dailyShareText,dailyOrder:dailyOrder,DAILY:DAILY,DLY:DLY,carInfo:carInfo,carXP:carXP,carInit:carInit,carLevel:carLevel,palette:palette,setLivery:setLivery,streakNow:streakNow,LIV:LIV,LVXP:LVXP,BADGES:BADGES,XPR:XPR,cleanName:cleanName,dailyBrief:dailyBrief,showDailyResult:showDailyResult,dayKey:dayKey,xmasOn:xmasOn,xmasDef:xmasDef,xmasEnd:xmasEnd,livOk:livOk,DXMAS:DXMAS,DBASE:DBASE}};
})();
