(function(){
'use strict';
var $=function(s){return document.querySelector(s)};
function seeded(seed){return function(){seed=(seed*16807)%2147483647;return seed/2147483647}}
function fmt(n){return Math.round(n).toLocaleString('fr-FR')+' €'}
function sgn(n){return (n>=0?'+':'−')+fmt(Math.abs(n))}
var COLORS=['#e4572e','#2e86ab','#17a398','#e09f1f','#8e5ea2','#5f9e3d','#d6537a','#3f6fd1'];
var MODE_ORDER=['bus','tram','metro','train'];
var MODES={
  bus:{name:'Bus',ico:'🚌',letter:'B',stop:300,speed:0.8,dwell:0.9,road:true,base:3.0,km:1.5,first:'std',veh:['std','art']},
  tram:{name:'Tram',ico:'🚋',letter:'T',stop:700,speed:0.95,dwell:1.1,road:true,base:3.7,km:1.9,first:'tram',veh:['tram']},
  metro:{name:'Métro',ico:'🚇',letter:'M',stop:1800,speed:1.5,dwell:1.3,road:false,base:4.8,km:2.4,first:'metro',veh:['metro']},
  train:{name:'Train',ico:'🚆',letter:'R',stop:2500,speed:2.2,dwell:1.8,road:false,base:7.5,km:3.3,first:'train',veh:['train'],rail:true}
};
var VT={
  std:{mode:'bus',lab:'Bus',cap:16,cost:2500,wage:180,len:24,w:10,cars:1},
  art:{mode:'bus',lab:'Bus articulé',cap:28,cost:4500,wage:300,len:38,w:10,cars:2},
  tram:{mode:'tram',lab:'Rame de tram',cap:45,cost:6500,wage:280,len:46,w:10,cars:2},
  metro:{mode:'metro',lab:'Rame de métro',cap:110,cost:16000,wage:520,len:62,w:10,cars:4},
  train:{mode:'train',lab:'Train',cap:200,cost:24000,wage:750,len:80,w:11,cars:5}
};
var TAXI={cost:1800,wage:110,max:12,speed:1.0,base:5,km:3.0,poach:12,radius:6,demand:0.25,patience:30};
var CFG={dayLen:60,maxLines:8,patience:50,demand:17};
var TYPES={res:{col:'#a9cbe6',pop:1.2,att:0.8,lab:'Résidentiel'},com:{col:'#f0b66b',pop:0.8,att:1.7,lab:'Commerces'},off:{col:'#b79ad6',pop:0.8,att:1.4,lab:'Bureaux'},ind:{col:'#b4b9c0',pop:0.4,att:0.6,lab:'Industrie'}};
var EVT={res:'Fête de quartier',com:'Soldes',off:'Salon professionnel',ind:'Portes ouvertes'};
var CITIES=window.TM_CITIES;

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
function resetView(){view.z=1;view.px=0;view.py=0}
function zoomAt(sx,sy,f){
  var nz=Math.max(0.8,Math.min(4,view.z*f)),k=scale*view.z,wx=(sx-ox-view.px)/k,wy=(sy-oy-view.py)/k;
  view.z=nz;view.px=sx-ox-wx*scale*nz;view.py=sy-oy-wy*scale*nz;
}

// ---------- ville ----------
var pxKm=60,CITY=null,nodes=[],edges=[],adj=[],water=[],portrait=false,raw=[];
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
  return{ids:ids,pts:pts,cum:cum,len:cum[cum.length-1]};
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
var S=null,PROG={unlocked:1,stars:{},best:{},sound:true,seen:false,last:'lille'};
function blank(){
  return{money:CITY.start,time:0,day:1,sat:0.7,served:0,lost:0,lines:[],taxis:[],taxiRev:0,taxiTrips:0,sel:null,build:null,speed:1,over:false,won:false,lineSeq:0,price:1,
    dayRev:0,lastRev:0,lastWage:0,done:{},nextEvent:150,modal:false,ovl:false,mtick:0,dtick:0,
    netVer:1,hist:[],dayPax:0,dayLost:0,dayRevBy:{bus:0,tram:0,metro:0,train:0,taxi:0},evt:null,peak:1,noRoute:0};
}
function newGame(){
  nodes.forEach(function(n){n.q=[];n.served=false;n.acc=0;n.boost=0;n.rate=n.base;n.mult=1;n.dc={};n.gen=0});
  S=blank();planCache={};buildLanes();refreshUI();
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
  buildLanes();
}
function addVeh(l,type){
  if(!type||!VT[type]||VT[type].mode!==l.mode)type=MODES[l.mode].first;
  var k=Math.floor(Math.random()*l.legs.length);
  l.buses.push({type:type||MODES[l.mode].first,k:k,dir:Math.random()<.5?1:-1,d:Math.random()*l.legs[k].len*0.8,dwell:0,load:[]});
}
function usedColor(){
  for(var i=0;i<COLORS.length;i++){if(!S.lines.some(function(l){return l.color===COLORS[i]}))return COLORS[i]}
  return COLORS[0];
}
function wageOf(type){return Math.round(VT[type].wage*CITY.wage)}
function taxiWage(){return Math.round(TAXI.wage*CITY.wage)}
function wagesOf(l){var w=0;l.buses.forEach(function(b){w+=wageOf(b.type)});return w}
function addTaxi(){
  var n=Math.floor(Math.random()*nodes.length);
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
function dayPhase(){return (S.time%CFG.dayLen)/CFG.dayLen}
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
    for(j=0;j<nodes.length;j++)if(j!==i)tot+=nodes[j].att*(nodes[j].boost>S.time?2:1);
    r=Math.random()*tot;
    for(j=0;j<nodes.length;j++){if(j===i)continue;r-=nodes[j].att*(nodes[j].boost>S.time?2:1);if(r<=0){d=j;break}}
    if(d<0)d=i===0?1:0;
  }
  return d;
}
function spawn(i){
  var n=nodes[i],d=pickDest(i);if(d<0||d===i)return;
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
  var vt=VT[b.type],md=MODES[l.mode],si=b.dir>0?b.k+1:b.k,n=l.stops[si],keep=[];
  if(n===undefined||!vt){b.k=0;b.dir=1;b.d=0;b.dwell=0;return}
  b.load.forEach(function(p){
    var sg=p.segs&&p.segs[p.si];
    if(!sg){S.lost++;S.dayLost++;return}
    if(sg.to!==n){keep.push(p);return}
    var f=segFare(l.mode,sg.from,sg.to);S.money+=f;S.dayRev+=f;S.dayRevBy[l.mode]+=f;l.rev+=f;l.pax++;l.dayPax=(l.dayPax|0)+1;SFX.coin();
    if(window.FX_ON!==false)fxPop(nodes[n].x,nodes[n].y,f);
    p.si++;
    if(p.si>=p.segs.length){S.served++;S.dayPax++;satGood(1)}
    else{p.t=0;if(fixPax(p,n))nodes[n].q.push(p)}
  });
  b.load=keep;
  if(b.dir>0){if(b.k+1<l.legs.length)b.k++;else b.dir=-1}else{if(b.k-1>=0)b.k--;else b.dir=1}
  b.d=0;b.dwell=md.dwell;
  var ahead=b.dir>0?l.stops.slice(si+1):l.stops.slice(0,si),rest=[];
  nodes[n].q.forEach(function(p){
    if(p.taxi||!p.segs){rest.push(p);return}
    var sg=p.segs[p.si];
    if(sg&&b.load.length<vt.cap&&sg.line===l.id&&sg.from===n&&ahead.indexOf(sg.to)>=0)b.load.push(p);else rest.push(p);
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
  tx.d+=TAXI.speed*pxKm*dt;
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
  {id:'m6',txt:'Atteindre 20 000 € en caisse',rew:2500,test:function(){return S.money>=(this.goal||20000)}},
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
  if(m6){m6.goal=Math.round(CITY.goal*0.6/1000)*1000;m6.txt='Atteindre '+fmt(m6.goal)+' en caisse'}
}
function checkMissions(){
  MISSIONS.forEach(function(m){
    if(S.done[m.id]||!m.test())return;
    S.done[m.id]=1;S.money+=m.rew;toast('🏆 Mission : '+m.txt+' · +'+fmt(m.rew));SFX.mission();
  });
}
function endDay(){
  var w=0,by={},k;S.lines.forEach(function(l){w+=wagesOf(l);l.revPrev=l.rev;l.rev=0;l.paxPrev=l.dayPax|0;l.dayPax=0});
  w+=S.taxis.length*taxiWage();
  S.money-=w;S.lastRev=S.dayRev;S.lastWage=w;
  for(k in S.dayRevBy){by[k]=Math.round(S.dayRevBy[k]);S.dayRevBy[k]=0}
  S.hist.push({d:S.day,rev:Math.round(S.dayRev),wage:w,net:Math.round(S.dayRev-w),pax:S.dayPax,lost:S.dayLost,sat:+S.sat.toFixed(3),money:Math.round(S.money),by:by,veh:S.lines.reduce(function(a,l){return a+l.buses.length},0),taxis:S.taxis.length});
  if(S.hist.length>200)S.hist.shift();
  S.dayRev=0;S.dayPax=0;S.dayLost=0;S.day++;
  // la demande des quartiers desservis évolue selon la satisfaction (croissance si > 60 %, érosion si < 40 %)
  nodes.forEach(function(n){
    if(!n.served)return;
    if(S.sat>=0.6&&n.rate<n.base*2.2)n.rate*=1.035;
    else if(S.sat<0.4&&n.rate>n.base*0.7)n.rate*=0.97;
  });
  if(S.lines.length||S.taxis.length)dayCard(S.day-1,S.lastRev,w);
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
  while(S.time>=CFG.dayLen*S.day)endDay();
  if(S.evt&&S.time>=S.evt.until)S.evt=null;
  if(S.time>=S.nextEvent&&S.day>=3){
    var pool=nodes.filter(function(n){return n.served});if(!pool.length)pool=nodes;
    var n=pool[Math.floor(Math.random()*pool.length)];
    n.boost=S.time+50;S.nextEvent=S.time+80+Math.random()*60;S.evt={node:n.i,type:n.type,until:n.boost};
    if(window.FX_ON!==false)fxPing(n);
    toast('🎉 '+EVT[n.type]+' à '+n.name+' : affluence ×3 pendant 50 s');SFX.event();
  }
  S.peak=peakMult();
  var pf=Math.pow(1/S.price,1.4)*S.peak*(0.8+0.4*S.sat),hasTaxi=S.taxis.length>0;
  nodes.forEach(function(n){
    if(!(n.acc>=0))n.acc=0;
    if(n.served){
      n.acc+=n.rate*(n.mult||1)*(n.boost>S.time?3:1)*pf*dt;
      for(var g=0;n.acc>=1&&g<20;g++){n.acc-=1;spawn(n.i)}if(n.acc>=1)n.acc=0;
    }else if(hasTaxi){
      n.acc+=n.rate*TAXI.demand*pf*dt;
      for(var g2=0;n.acc>=1&&g2<20;g2++){n.acc-=1;spawnTaxiOnly(n.i)}if(n.acc>=1)n.acc=0;
    }else if(n.acc>1)n.acc=0;
    var rest=[];
    n.q.forEach(function(p){
      if(p.ver!==S.netVer&&!fixPax(p,n.i))return;
      p.t+=dt;
      if(p.t>(p.taxi?TAXI.patience:CFG.patience)){S.lost++;S.dayLost++;if(!p.taxi)satBad()}else rest.push(p);
    });
    n.q=rest;
  });
  S.lines.forEach(function(l){
    var sp=MODES[l.mode].speed*pxKm;
    l.buses.forEach(function(b){
      if(b.dwell>0){b.dwell-=dt;return}
      if(!l.legs[b.k]){b.k=0;b.d=0;return}
      b.d+=sp*dt;
      if(b.d>=l.legs[b.k].len)arrive(b,l);
    });
  });
  S.dtick+=dt;if(S.dtick>0.4){S.dtick=0;dispatchTaxis()}
  S.taxis.forEach(function(tx){moveTaxi(tx,dt)});
  S.sat=Math.max(0,Math.min(1,S.sat));
  S.mtick+=dt;if(S.mtick>0.5){S.mtick=0;checkMissions()}
  if(!S.over&&S.money<-2000)lose();
  if(!S.won&&!S.over&&S.money>=CITY.goal)win();
}

// ---------- actions du joueur (API sans DOM : utilisable par l'UI, les bots et les tests) ----------
function lineCost(mode,n){return n*MODES[mode].stop+VT[MODES[mode].first].cost}
function newLine(mode,stops,color){
  return{id:++S.lineSeq,mode:mode,color:color||usedColor(),stops:stops.slice(),legs:[],buses:[],rev:0,revPrev:0,pax:0,dayPax:0,paxPrev:0};
}
// vérifie et ouvre une ligne ; renvoie {ok:true,line,cost} ou {ok:false,err}
function buildLine(mode,stops){
  var i,seen={};
  if(!MODES[mode])return{ok:false,err:'mode'};
  if(!Array.isArray(stops)||stops.length<2)return{ok:false,err:'stops'};
  for(i=0;i<stops.length;i++){
    var s=stops[i];
    if(typeof s!=='number'||s%1!==0||s<0||s>=nodes.length||seen[s])return{ok:false,err:'stops'};
    seen[s]=1;
    if(MODES[mode].rail&&!nodes[s].rail)return{ok:false,err:'rail'};
  }
  if(S.lines.length>=CFG.maxLines)return{ok:false,err:'max'};
  var cost=lineCost(mode,stops.length);
  if(S.money<cost)return{ok:false,err:'money'};
  var l=newLine(mode,stops);
  buildLegs(l);addVeh(l);S.lines.push(l);S.money-=cost;netChanged();
  return{ok:true,line:l,cost:cost};
}
function buyVehicle(l,type){
  type=type||MODES[l.mode].first;
  if(!VT[type]||VT[type].mode!==l.mode)return false;
  if(S.money<VT[type].cost)return false;
  S.money-=VT[type].cost;addVeh(l,type);return true;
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
  if(S.taxis.length>=TAXI.max||S.money<TAXI.cost)return false;
  S.money-=TAXI.cost;addTaxi();return true;
}
function sellTaxi(){
  if(!S.taxis.length)return false;
  var tx=S.taxis.pop();if(tx.pax){S.lost++;S.dayLost++}
  S.money+=TAXI.cost/2;return true;
}
// ---------- données pour l'interface ----------
// lineStats(l) : rentabilité de la veille (recettes, salaires, bénéfice, passagers, remplissage moyen)
function lineStats(l){
  var w=wagesOf(l),cap=0,ld=0;
  l.buses.forEach(function(b){cap+=VT[b.type].cap;ld+=b.load.length});
  return{rev:Math.round(l.revPrev),wage:w,net:Math.round(l.revPrev-w),pax:l.paxPrev|0,veh:l.buses.length,fill:cap?ld/cap:0,today:Math.round(l.rev)};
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
  if(next&&PROG.unlocked<idx+2)PROG.unlocked=idx+2;
  saveProg();save();SFX.win();
  showWin(stars,next);
}

// ---------- rendu ----------
// Réglages publics (modifiables depuis la console / un futur menu) : window.GFX
//   night : cycle jour/nuit · fx : popups/pulsations/animations · traffic : voitures décoratives · labels : noms de quartiers
//   guard : garde-fou perf (désactive les effets si draw() > ~14 ms en moyenne) · level : 2 complet, 1 réduit, 0 minimal (lecture seule)
var GFX=window.GFX={night:true,fx:true,traffic:true,labels:true,guard:true,level:2};
var FONT='system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
var netVersion=0,rmotion=false;
try{rmotion=!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches)}catch(e){}
var WATER_NAMES={bordeaux:['La Garonne'],lyon:['Le Rhône','La Saône'],marseille:['Mer Méditerranée'],paris:['La Seine']};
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
function paintWater(c,k){
  var wi,names=WATER_NAMES[CITY.id]||[];
  water.forEach(function(w){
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
    c.fillStyle='#1f2933';c.fillText(String(S.lines.indexOf(l)+1),bx,by+3);
  }
  c.globalAlpha=1;
}
function paintBase(k){
  var c=ctx,i,j,R,n,e;
  c.fillStyle='#ece7da';c.fillRect(-4000,-4000,W+8000,H+8000);
  var x0=(-bG.mx-bG.tx)/k,y0=(-bG.my-bG.ty)/k,x1=x0+bG.cssW/k,y1=y0+bG.cssH/k;
  // quadrillage léger
  c.strokeStyle='rgba(190,180,155,.20)';c.lineWidth=0.8/Math.max(1,k);c.beginPath();
  for(var gx=Math.floor(x0/48)*48;gx<=x1;gx+=48){c.moveTo(gx,y0);c.lineTo(gx,y1)}
  for(var gy=Math.floor(y0/48)*48;gy<=y1;gy+=48){c.moveTo(x0,gy);c.lineTo(x1,gy)}
  c.stroke();
  // parcs
  R=seeded(CITY.id.length*131+nodes.length*17+7);
  nodes.forEach(function(nd){var r=R();if(nd.type==='res'&&r<0.5||nd.type==='off'&&r<0.2){var a=R()*6.28,d=40+R()*22;paintPark(c,nd.x+Math.cos(a)*d,nd.y+Math.sin(a)*d,16+R()*10,R)}});
  var np=0;for(i=0;i<80&&np<5;i++){var px=R()*W,py=R()*H;if(minDistNode(px,py)>110){paintPark(c,px,py,20+R()*16,R);np++}}
  paintWater(c,k);
  // petites rues autour des quartiers
  c.lineCap='round';c.strokeStyle='#f9f6ee';c.lineWidth=2.1;c.beginPath();
  nodes.forEach(function(nd){
    var Rn=seeded(nd.i*53+5),a=Rn()*1.57;
    for(var q=-1;q<=1;q++){
      var o=q*17+(Rn()-.5)*5,ca=Math.cos(a),sa=Math.sin(a);
      c.moveTo(nd.x+o*-sa-ca*40,nd.y+o*ca-sa*40);c.lineTo(nd.x+o*-sa+ca*40,nd.y+o*ca+sa*40);
      c.moveTo(nd.x+o*ca+sa*40,nd.y+o*sa-ca*40);c.lineTo(nd.x+o*ca-sa*40,nd.y+o*sa+ca*40);
    }
  });
  c.stroke();
  // routes : contours, chaussée, marquage
  c.lineJoin='round';
  c.strokeStyle='#cdc7b8';c.lineWidth=15;c.beginPath();edges.forEach(function(e){var a=nodes[e.a],b=nodes[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();
  c.strokeStyle='#fdfcf8';c.lineWidth=11;c.beginPath();edges.forEach(function(e){var a=nodes[e.a],b=nodes[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();
  c.strokeStyle='#e8dfbd';c.lineWidth=0.9;c.setLineDash([6,8]);c.beginPath();edges.forEach(function(e){var a=nodes[e.a],b=nodes[e.b];c.moveTo(a.x,a.y);c.lineTo(b.x,b.y)});c.stroke();c.setLineDash([]);
  // bâtiments
  var detail=k>0.55;
  nodes.forEach(function(nd){nd.blocks.forEach(function(b,bi){paintBlock(c,nd,b,bi,detail)})});
  paintLinesBase(c,null);
}
var bc=null,bctx=null,bG={k:0,tx:0,ty:0,mx:0,my:0,cssW:0,cssH:0,cdpr:1},bK={city:'',nv:-1,sel:-2,nl:-1,anim:-1,cw:0,ch:0,dpr:0,W:0,H:0,h:0,ok:false},bV={z:0,px:0,py:0},lV={z:-1,px:0,py:0},tVC=0,baseT=0,baseDirtyFrame=false;
var animSig=0;
function isAnimating(l){return l._born>0&&nowS-l._born<1.25}
var nowS=0,seenS=null;
function nodeHash(){var m=nodes[0],q=nodes[nodes.length-1];return m.x*7+m.y*13+q.x*3+q.y}
function baseKeyOK(){
  return bK.ok&&bK.city===CITY.id&&bK.nv===netVersion&&bK.sel===S.sel&&bK.nl===S.lines.length&&bK.anim===animSig&&bK.cw===cw&&bK.ch===ch&&bK.dpr===dpr&&bK.W===W&&bK.H===H&&bK.h===curHash&&bK.S===S;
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
  ctx=main;
  bK.ok=true;bK.city=CITY.id;bK.nv=netVersion;bK.sel=S.sel;bK.nl=S.lines.length;bK.anim=animSig;bK.cw=cw;bK.ch=ch;bK.dpr=dpr;bK.W=W;bK.H=H;bK.h=curHash;bK.S=S;
  bV.z=view.z;bV.px=view.px;bV.py=view.py;
  baseT=performance.now()-t0;baseDirtyFrame=true;
}

// --- véhicules : sprites mis en cache ---
var TIERS=[1,1.5,2,3,4,6,8,12],spriteC={},spriteN=0,shC={};
function tierOf(sr){for(var i=0;i<TIERS.length;i++)if(TIERS[i]>=sr)return i;return TIERS.length-1}
function paintVeh(c,type,color,lit,night){
  var v=VT[type],L=v.len,Wd=v.w,cars=v.cars,gap=2.2,carL=(L-(cars-1)*gap)/cars,i,ci,rad=type==='train'?2.5:3.2;
  for(ci=0;ci<cars;ci++){
    var cx=L/2-(ci+1)*carL-ci*gap;
    if(ci>0){c.fillStyle='#232d38';c.fillRect(cx+carL-0.3,-Wd/2+1.8,gap+0.6,Wd-3.6);if(type==='art'||type==='tram'){c.strokeStyle='rgba(255,255,255,.25)';c.lineWidth=0.4;c.beginPath();c.moveTo(cx+carL+0.7,-Wd/2+2);c.lineTo(cx+carL+0.7,Wd/2-2);c.moveTo(cx+carL+1.5,-Wd/2+2);c.lineTo(cx+carL+1.5,Wd/2-2);c.stroke()}}
    c.fillStyle=color;rrc(c,cx,-Wd/2,carL,Wd,rad);c.fill();
    if(type==='train'&&ci===0){c.fillStyle='rgba(0,0,0,.28)';rrc(c,cx,-Wd/2,carL,Wd,rad);c.fill()}
    c.fillStyle='rgba(255,255,255,.16)';rrc(c,cx+0.5,-Wd/2+0.5,carL-1,Wd*0.42,rad);c.fill();
    c.fillStyle='rgba(0,0,0,.14)';rrc(c,cx+0.5,Wd*0.12,carL-1,Wd*0.36,rad);c.fill();
    c.lineWidth=0.8;c.strokeStyle='rgba(255,255,255,.88)';rrc(c,cx,-Wd/2,carL,Wd,rad);c.stroke();
    c.fillStyle='rgba(255,255,255,.32)';rrc(c,cx+2,-Wd/2+2.4,carL-4,Wd-4.8,1.6);c.fill();
    if(type==='std'||type==='art'){c.fillStyle='rgba(255,255,255,.55)';rrc(c,cx+carL*0.32,-Wd/2+3.2,carL*0.28,Wd-6.4,1);c.fill()}
    if(type==='metro'||type==='train'){c.fillStyle='rgba(255,255,255,.5)';c.fillRect(cx+1.5,-0.7,carL-3,1.4);c.fillStyle='rgba(31,41,51,.38)';c.fillRect(cx+carL*0.33,-Wd/2+2.4,0.9,Wd-4.8);c.fillRect(cx+carL*0.67,-Wd/2+2.4,0.9,Wd-4.8)}
    var nw=Math.max(2,Math.floor((carL-4)/5)),ww=(carL-4)/nw,lt=Math.min(lit,nw);
    for(i=0;i<nw;i++){
      c.fillStyle=i<lt?'#ffe08a':(night?'#d9b85a':'#33414f');
      c.fillRect(cx+2+i*ww+0.4,-Wd/2+0.5,ww-0.8,1.5);c.fillRect(cx+2+i*ww+0.4,Wd/2-2,ww-0.8,1.5);
    }
    if(type==='tram'&&ci===0){c.strokeStyle='#1f2933';c.lineWidth=0.9;c.beginPath();c.moveTo(cx+carL/2-3,-2.5);c.lineTo(cx+carL/2,0);c.lineTo(cx+carL/2-3,2.5);c.lineTo(cx+carL/2-6,0);c.closePath();c.stroke()}
    if(type==='train'&&ci===0){c.strokeStyle='#1f2933';c.lineWidth=0.9;c.beginPath();c.moveTo(cx+carL/2-3,-2.5);c.lineTo(cx+carL/2,0);c.lineTo(cx+carL/2-3,2.5);c.lineTo(cx+carL/2-6,0);c.closePath();c.stroke()}
    if(ci===cars-1){c.fillStyle='#ff5a5a';c.fillRect(cx-0.2,-Wd/2+1,1,1.6);c.fillRect(cx-0.2,Wd/2-2.6,1,1.6)}
  }
  c.fillStyle='#1d2733';rrc(c,L/2-4.4,-Wd/2+1.3,3.2,Wd-2.6,1.2);c.fill();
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
    L.x[i]=sx;L.y[i]=sy;L.off[i]=(sx<-40||sx>cw+40||sy<-40||sy>ch+40);if(L.off[i]){L.ow[i]=0;L.oh[i]=0}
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
  var ph=(S.time%CFG.dayLen)/CFG.dayLen,cc=Math.cos(6.2832*(ph-0.75)),d=(cc-0.3)/0.7;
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
  if(!baseKeyOK()||(!vMatch&&nowS-tVC>0.14))renderBase();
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
  pf('night+cars');drawBuildPreview(k,t);
  drawLive(k,t);pf('live');
  // stations
  var bs=S.build?S.build.stops:null;
  for(i=0;i<nodes.length;i++){var nd=nodes[i];if(offScr(nd,k))continue;drawStation(nd,nInfo[i],ns,bs?bs.indexOf(i)>=0:false,bs?bs.indexOf(i):-1,t,k)}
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
  for(i=0;i<nodes.length;i++)if(!offScr(nodes[i],k))drawQueue(nodes[i],ns,k);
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
  bolt:'<path d="M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"/>'
};
var FILLED={star:1};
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
function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e}
function clear(e){e.innerHTML=''}
function isSide(){try{return window.matchMedia('(min-aspect-ratio:1/1) and (min-width:640px)').matches}catch(e){return false}}
function fk(n){var a=Math.abs(n);return a>=1000?(Math.round(n/100)/10).toLocaleString('fr-FR')+' k€':Math.round(n)+' €'}
function modeLabel(m){return MODES[m].name}
function lineLabel(l){return MODES[l.mode].name+' '+(S.lines.indexOf(l)+1)}
function lineProfit(l){return (l.revPrev||0)-wagesOf(l)}
function mbtn(label,icn,cls,fn,aria){
  var b=el('button','btn '+(cls||''));b.type='button';
  if(icn)b.appendChild(icEl(icn));
  if(label!==''&&label!==null)b.appendChild(el('span','',label));
  if(aria)b.setAttribute('aria-label',aria);
  if(fn)b.onclick=function(e){fn(e)};
  return b;
}
function setDisabled(b,dis){if(dis)b.setAttribute('aria-disabled','true');else b.removeAttribute('aria-disabled')}
function dots(n,max){var s=el('span','spd');s.setAttribute('aria-label','Vitesse '+n+' sur '+max);s.style.display='inline-flex';s.style.gap='2px';for(var i=0;i<max;i++){var d=el('i');d.style.cssText='display:inline-block;width:6px;height:10px;border-radius:2px;background:'+(i<n?'var(--ink)':'#d7d1c2');s.appendChild(d)}return s}
function pill(txt,cls,icn){var p=el('span','pill '+(cls||''));if(icn)p.appendChild(icEl(icn));p.appendChild(document.createTextNode(txt));return p}
function mtile(m,size){var t=el('span','mtile');t.style.background=MODE_COL[m]||'#555';if(size){t.style.width=size+'px';t.style.height=size+'px'}t.appendChild(icEl(m));return t}
function servedCount(){return nodes.filter(function(n){return n.served}).length}

// --- notifications empilables ---
function toast(msg,kind){
  msg=String(msg);var icn='info',m=msg.match(/^\s*(\u{1F3C6}|\u{1F389})/u);
  if(m){icn=m[1]==='\u{1F3C6}'?'trophy':'party'}else if(kind==='bad')icn='alert';else if(kind==='good')icn='check';
  msg=msg.replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F\u200D]/gu,'').replace(/^\s+/,'');
  var now=Date.now();if(msg===UI.lastToast&&now-UI.lastToastT<1500)return;UI.lastToast=msg;UI.lastToastT=now;
  var box=$('#toasts'),t=el('div','toast '+(kind||''));t.appendChild(icEl(icn));t.appendChild(el('span','',msg));
  box.appendChild(t);
  while(box.children.length>3)box.removeChild(box.firstChild);
  setTimeout(function(){t.classList.add('out');setTimeout(function(){try{t.remove()}catch(e){}},320)},3400);
}
function clearToasts(){clear($('#toasts'))}
function err(msg){SFX.error();toast(msg,'bad')}

// --- carte « fin de journée » (non bloquante) ---
function dayCard(day,rev,wage,keep){
  var c=$('#daycard'),prof=rev-wage;clear(c);
  var h=el('div','dh');h.appendChild(icEl('clock'));h.appendChild(el('span','','Jour '+day+' terminé'));
  h.appendChild(pill(sgn(prof),prof>=0?'good':'bad'));
  var x=mbtn('','close','ghost sm x',function(){hideDayCard()},'Fermer le résumé');x.style.minWidth='44px';x.style.padding='0';h.appendChild(x);
  c.appendChild(h);
  var g=el('div','dg');
  [['Recettes',fmt(rev)],['Salaires','−'+fmt(wage)],['Bénéfice',sgn(prof)]].forEach(function(r,i){var d=el('div','',r[0]);var b=el('b',i===2?(prof>=0?'pos':'neg'):'',r[1]);d.appendChild(b);g.appendChild(d)});
  c.appendChild(g);
  var worst=nodes.filter(function(n){return n.q.length>0}).sort(function(a,b){return b.q.length-a.q.length}).slice(0,3);
  var q=el('div','dq');
  if(worst.length){q.appendChild(document.createTextNode('Files les plus longues : '));worst.forEach(function(n,i){if(i)q.appendChild(document.createTextNode(' · '));var b=el('b','',n.name+' '+n.q.length);q.appendChild(b)})}
  else q.textContent='Aucune file d\u2019attente. Beau travail !';
  c.appendChild(q);
  if(PROG.tips!==false){c.appendChild(el('div','tip','Astuce : '+TIPS[UI.tip%TIPS.length]));UI.tip++}
  UI.dc=true;c.classList.add('show');clearTimeout(dayCardT);if(!keep)dayCardT=setTimeout(hideDayCard,9000);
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
function starsEl(n,big){var s=el(big?'div':'span',big?'bigstars':'stars');s.setAttribute('aria-label',n+' étoile'+(n>1?'s':'')+' sur 3');for(var i=0;i<3;i++){var e=icEl('star');if(i<n)e.classList.add('on');s.appendChild(e)}return s}
function stars(id){return PROG.stars[id]||0}
function statGrid(rows){var g=el('div','stg');rows.forEach(function(r){var d=el('div');d.appendChild(el('small','',r[0]));d.appendChild(el('b',r[2]||'',r[1]));g.appendChild(d)});return g}
function showWin(st,next){
  var c=$('#ovBody');clear(c);
  var hero=el('div','hero win');var lg=el('div','logo');lg.appendChild(icEl('trophy'));hero.appendChild(lg);
  hero.appendChild(el('h2','','Ville conquise !'));
  hero.appendChild(el('p','','Objectif de '+fmt(CITY.goal)+' atteint à '+CITY.name+' en '+S.day+' jour'+(S.day>1?'s':'')+'.'));
  hero.appendChild(starsEl(st,true));
  hero.appendChild(el('p','note',st<3?'3 étoiles en '+CITY.par+' jours ou moins.':'Score parfait !'));
  hero.appendChild(statGrid([['Passagers',S.served.toLocaleString('fr-FR')],['Lignes',String(S.lines.length)],['Taxis',String(S.taxis.length)],['Satisfaction',Math.round(S.sat*100)+' %']]));
  if(next){var u=el('p','',next.name+' est débloquée !');u.style.fontWeight='700';hero.appendChild(u)}
  else hero.appendChild(el('p','','Tu as terminé toutes les villes. Bravo, directeur !'));
  c.appendChild(hero);
  var col=el('div','col');
  col.appendChild(mbtn(next?'Aller à '+next.name:'Continuer','','pri',function(){unlockAudio();hideOverlay();if(next)startCity(next.id)}));
  if(next)col.appendChild(mbtn('Continuer ici','','',function(){hideOverlay()}));
  col.appendChild(mbtn('Choisir une ville','city','',function(){hideOverlay();UI.menuTab='villes';openMenu()}));
  c.appendChild(col);openOv();
}
function showLose(){
  var c=$('#ovBody');clear(c);
  var hero=el('div','hero lose');var lg=el('div','logo');lg.appendChild(icEl('alert'));hero.appendChild(lg);
  hero.appendChild(el('h2','','Faillite'));
  hero.appendChild(el('p','','Ta compagnie n\u2019a plus un sou à '+CITY.name+'. Les salaires ont dépassé les recettes.'));
  hero.appendChild(statGrid([['Jours tenus',String(S.day)],['Passagers',S.served.toLocaleString('fr-FR')],['Lignes ouvertes',String(S.lines.length)],['Passagers perdus',S.lost.toLocaleString('fr-FR')]]));
  hero.appendChild(el('p','note','Conseil : ne multiplie pas les véhicules avant que la ligne ne soit rentable.'));
  c.appendChild(hero);
  var col=el('div','col');
  col.appendChild(mbtn('Rejouer '+CITY.name,'','pri',function(){unlockAudio();newGame();hideOverlay()}));
  col.appendChild(mbtn('Choisir une ville','city','',function(){hideOverlay();UI.menuTab='villes';openMenu()}));
  c.appendChild(col);openOv();
}
function showWelcome(){
  var c=$('#ovBody');clear(c);
  var hero=el('div','hero');var lg=el('div','logo');lg.appendChild(icEl('logo'));hero.appendChild(lg);
  hero.appendChild(el('h2','','Urbanis'));
  hero.appendChild(el('p','','Construis le réseau de transports de 5 villes françaises : bus, tram, métro, train et taxis. Remplis ta caisse, garde tes voyageurs satisfaits.'));
  var row=el('div','row');row.style.justifyContent='center';row.style.gap='14px';row.style.marginBottom='12px';
  ['bus','tram','metro','train','taxi'].forEach(function(m){row.appendChild(mtile(m))});
  hero.appendChild(row);c.appendChild(hero);
  var col=el('div','col');
  col.appendChild(mbtn('Jouer (guide rapide)','','pri',function(){unlockAudio();PROG.seen=true;saveProg();hideOverlay();startTutorial()}));
  col.appendChild(mbtn('Passer le guide','','',function(){unlockAudio();PROG.seen=true;saveProg();hideOverlay()}));
  c.appendChild(col);openOv();
}

// --- didacticiel guidé ---
var TUT=[
  {t:'Ton objectif',p:function(){return 'Remplis ta caisse jusqu\u2019à '+fmt(CITY.goal)+' pour conquérir '+CITY.name+'. La barre en haut montre ta progression, avec le jour et la satisfaction.'},hl:'#goal'},
  {t:'Construire une ligne',p:function(){return 'Ouvre « Construire » en bas, puis choisis un mode de transport. Le bus est idéal pour débuter.'},hl:'#tabs [data-tab=build]'},
  {t:'Pose les arrêts',p:function(){return 'Touche les quartiers sur la carte, dans l\u2019ordre : des numéros apparaissent. Il en faut 2 au minimum. Pince pour zoomer, glisse pour te déplacer.'},hl:'#stage'},
  {t:'Valide et surveille',p:function(){return 'Valide : ton premier véhicule part ! Le chiffre sur un quartier = passagers qui attendent. Ajoute des véhicules dans « Lignes ».'},hl:'#tabs [data-tab=lines]'},
  {t:'Taxis, missions, aide',p:function(){return 'Les taxis desservent les quartiers sans ligne. Le Menu regroupe bilan, missions, villes, réglages et l\u2019aide (à relire quand tu veux).'},hl:'#tabs [data-tab=menu]'}
];
function startTutorial(){UI.tut=0;tutStep()}
function clearHl(){document.querySelectorAll('.hl').forEach(function(e){e.classList.remove('hl')})}
function tutStep(){
  var c=$('#coach'),b=$('#coachBody'),s=TUT[UI.tut];clear(b);clearHl();
  if(!s){endTutorial();return}
  var h=$('#hud').getBoundingClientRect();c.style.paddingTop=(h.bottom+10)+'px';
  b.appendChild(el('h4','',s.t));b.appendChild(el('p','',s.p()));
  var row=el('div','row'),dots=el('div','dots');TUT.forEach(function(x,i){dots.appendChild(el('i',i===UI.tut?'on':''))});row.appendChild(dots);
  row.appendChild(mbtn('Passer','','ghost',endTutorial));
  var last=UI.tut===TUT.length-1;
  var nx=mbtn(last?'C\u2019est parti':'Suivant','','',function(){SFX.click();UI.tut++;tutStep()});row.appendChild(nx);
  b.appendChild(row);c.classList.add('show');
  var t=document.querySelector(s.hl);if(t)t.classList.add('hl');
  try{nx.focus({preventScroll:true})}catch(e){}
}
function endTutorial(){
  UI.tut=-1;$('#coach').classList.remove('show');clearHl();
  refreshUI();
}

// --- onglets & feuille ---
var TABS=[{id:'build',lab:'Construire',ic:'plus'},{id:'lines',lab:'Lignes',ic:'route'},{id:'taxis',lab:'Taxis',ic:'taxi'},{id:'menu',lab:'Menu',ic:'menu'}];
function curTab(){return S.build?'build':(UI.sheet==='quartier'?null:UI.sheet)}
function renderTabs(){
  var nav=$('#tabs');clear(nav);var cur=curTab(),side=isSide();if(side&&!cur&&UI.sheet!=='quartier')cur='build';
  TABS.forEach(function(t){
    var b=el('button','tab'+(cur===t.id?' on':''));b.type='button';b.dataset.tab=t.id;b.setAttribute('aria-label',t.lab);b.setAttribute('aria-pressed',cur===t.id?'true':'false');
    b.appendChild(icEl(t.ic));b.appendChild(el('span','',t.lab));
    var n=t.id==='lines'?S.lines.length:t.id==='taxis'?S.taxis.length:0;
    if(n){var bd=el('span','bd',String(n));bd.setAttribute('aria-hidden','true');b.appendChild(bd)}
    b.onclick=function(){SFX.click();openTab(t.id)};
    nav.appendChild(b);
  });
}
function openTab(id){
  if(id==='menu'){openMenu();return}
  if(S.build){if(id!=='build'){err('Termine ou annule la ligne en cours.')}return}
  var side=isSide(),was=UI.sheet||(side?'build':null);
  if(was===id&&!side){UI.sheet=null}else{UI.sheet=id}
  if(id!=='lines')S.sel=null;
  UI.q=-1;UI.arm=null;refreshUI();
}
function closeSheet(){if(UI.sheet||S.sel){UI.sheet=null;S.sel=null;UI.q=-1;refreshUI()}}
function viewNow(){
  if(S.build)return 'buildp';
  var v=UI.sheet;if(!v&&isSide())v='build';
  return v;
}
function startBuild(m){
  var min=MODES[m].stop*2+firstCost(m);
  if(S.lines.length>=CFG.maxLines){err(CFG.maxLines+' lignes maximum');return}
  if(S.money<min){err('Il manque '+fmt(min-S.money)+' pour une ligne de '+modeLabel(m).toLowerCase());return}
  var stops=[];if(UI.from>=0&&(!MODES[m].rail||nodes[UI.from].rail))stops.push(UI.from);
  UI.from=-1;S.build={mode:m,color:usedColor(),stops:stops};S.sel=null;UI.sheet='build';SFX.click();refreshUI();
}
function cancelBuild(){S.build=null;UI.sheet=null;SFX.click();refreshUI()}
function confirmBuild(){
  var b=S.build,n=b.stops.length,cost=buildCost(),md=MODES[b.mode];
  if(n<2){err('Pose au moins 2 arrêts');return}
  if(S.money<cost){err('Il manque '+fmt(cost-S.money));return}
  var l={id:++S.lineSeq,mode:b.mode,color:b.color,stops:b.stops.slice(),legs:[],buses:[],rev:0,revPrev:0,pax:0};
  buildLegs(l);addVeh(l);S.lines.push(l);S.money-=cost;S.sel=l.id;S.build=null;UI.sheet='lines';netChanged();refreshUI();
  toast('Ligne de '+md.name.toLowerCase()+' ouverte !','good');SFX.build();save();
}
function firstCost(mode){return VT[MODES[mode].first].cost}
function buildCost(){return S.build?S.build.stops.length*MODES[S.build.mode].stop+firstCost(S.build.mode):0}
function sheetHead(box,title,sub,mode,right){
  box.appendChild(el('div','grab'));
  var h=el('div','sh');
  if(mode)h.appendChild(mtile(mode,36));
  var t=el('div');t.appendChild(el('h2','',title));if(sub)t.appendChild(el('div','sub',sub));h.appendChild(t);
  if(right){var r=el('div','sp');r.appendChild(right);h.appendChild(r)}
  box.appendChild(h);
}
function modesPanel(box){
  var full=S.lines.length>=CFG.maxLines;
  sheetHead(box,'Construire une ligne',UI.from>=0?'Départ : '+nodes[UI.from].name:'Choisis un mode de transport ('+S.lines.length+'/'+CFG.maxLines+' lignes)');
  var g=el('div','modes');
  MODE_ORDER.forEach(function(m){
    var md=MODES[m],vt=VT[md.first],min=md.stop*2+firstCost(m),short=min-S.money,dis=full||short>0;
    var c=el('button','mode');c.type='button';setDisabled(c,dis);
    c.setAttribute('aria-label',md.name+', dès '+fmt(min)+(short>0?', il manque '+fmt(short):''));
    var hd=el('div','mh');hd.appendChild(mtile(m,34));hd.appendChild(el('b','',md.name));c.appendChild(hd);
    c.appendChild(el('div','ds',MODE_DESC[m]));
    var st=el('div','st');st.appendChild(pill(vt.cap+(m==='bus'?'–'+VT.art.cap:'')+' pl.','',null));
    var sp=el('span','pill');sp.appendChild(el('span','','Vitesse '));sp.appendChild(dots(Math.max(1,Math.round(md.speed/2.2*4)),4));st.appendChild(sp);
    c.appendChild(st);
    var pr=el('div','pr','dès '+fmt(min));pr.appendChild(el('small','',' · arrêt '+fmt(md.stop)));c.appendChild(pr);
    if(full)c.appendChild(el('div','why','Maximum de lignes atteint'));
    else if(short>0)c.appendChild(el('div','why','Il manque '+fmt(short)));
    c.onclick=function(){startBuild(m)};
    g.appendChild(c);
  });
  box.appendChild(g);
  box.appendChild(el('p','note','Les lignes de train ne desservent que les pôles d\u2019affaires. Un quartier desservi par plusieurs modes génère plus de passagers.'));
}
function buildPanel(box){
  var b=S.build,md=MODES[b.mode],n=b.stops.length,cost=buildCost(),short=cost-S.money;
  sheetHead(box,'Nouvelle ligne de '+md.name.toLowerCase(),n+' arrêt'+(n>1?'s':'')+' posé'+(n>1?'s':''),b.mode);
  var row=el('div','row scroll');row.setAttribute('role','list');
  if(!n){var e=el('div','note','Touche un quartier sur la carte pour poser le premier arrêt.');e.style.margin='6px 0';row.appendChild(e)}
  b.stops.forEach(function(s,i){var c=el('span','chipn');c.setAttribute('role','listitem');var nb=el('i','',String(i+1));nb.style.background=b.color;c.appendChild(nb);c.appendChild(document.createTextNode(nodes[s].name));row.appendChild(c)});
  box.appendChild(row);
  var cl=el('div','kv');cl.style.marginTop='6px';
  cl.appendChild(el('span','',n+' × '+fmt(md.stop)+' (arrêts) + '+VT[md.first].lab.toLowerCase()+' '+fmt(firstCost(b.mode))));
  cl.appendChild(el('b',short>0?'neg':'',fmt(cost)));box.appendChild(cl);
  var ac=el('div','row wrap');ac.style.marginTop='8px';
  ac.appendChild(mbtn('Annuler','close','',cancelBuild));
  var u=mbtn('Retirer','undo','',function(){if(n){b.stops.pop();SFX.click();refreshUI()}},'Retirer le dernier arrêt');setDisabled(u,n===0);ac.appendChild(u);
  var v=mbtn('Valider · '+fmt(cost),'check','ok grow',confirmBuild);v.style.flex='1';setDisabled(v,n<2||short>0);ac.appendChild(v);
  box.appendChild(ac);
  if(n<2)box.appendChild(el('div','note',md.rail?'Choisis au moins 2 pôles d\u2019affaires (cercles violets). Touche le dernier arrêt pour le retirer.':'Pose au moins 2 arrêts. Touche le dernier arrêt pour le retirer. Passe par un arrêt déjà desservi pour créer une correspondance.'));
  else if(short>0)box.appendChild(el('div','why','Il manque '+fmt(short)+' pour valider.'));
  else box.appendChild(el('div','note','Prêt ! Ajoute d\u2019autres arrêts ou valide la ligne.'));
}
function linesPanel(box){
  var add=mbtn('Nouvelle','plus','sm',function(){SFX.click();UI.sheet='build';refreshUI()},'Nouvelle ligne');
  sheetHead(box,'Mes lignes',S.lines.length+'/'+CFG.maxLines+' lignes · salaires '+fmt(S.lines.reduce(function(a,l){return a+wagesOf(l)},0)+S.taxis.length*taxiWage())+'/jour',null,add);
  if(!S.lines.length){box.appendChild(el('p','note','Aucune ligne pour l\u2019instant. Ouvre l\u2019onglet Construire pour tracer ta première ligne.'));return}
  S.lines.forEach(function(l){
    var r=el('button','lrow');r.type='button';r.style.setProperty('--lc',l.color);
    r.appendChild(mtile(l.mode,36));
    var t=el('div','lt');t.appendChild(el('b','',lineLabel(l)));t.appendChild(el('small','',nodes[l.stops[0]].name+' ⇄ '+nodes[l.stops[l.stops.length-1]].name+' · '+l.stops.length+' arrêts'));r.appendChild(t);
    var p=lineProfit(l),early=!l.revPrev&&S.day<=1,rt=el('div','rt');rt.appendChild(el('b',early?'':p>=0?'pos':'neg',early?'— /j':sgn(p)+'/j'));rt.appendChild(document.createTextNode(l.buses.length+' véhicule'+(l.buses.length>1?'s':'')));r.appendChild(rt);
    r.onclick=function(){SFX.click();S.sel=l.id;refreshUI()};
    box.appendChild(r);
  });
}
function linePanel(box,l){
  var back=mbtn('','back','ghost sm',function(){SFX.click();S.sel=null;UI.arm=null;refreshUI()},'Retour à la liste des lignes');back.style.padding='0 6px';
  box.appendChild(el('div','grab'));
  var h=el('div','sh');h.appendChild(back);h.appendChild(mtile(l.mode,36));
  var t=el('div');var tt=el('h2','',lineLabel(l));var dt=el('span','dot');dt.style.background=l.color;dt.style.marginLeft='8px';tt.appendChild(dt);t.appendChild(tt);
  t.appendChild(el('div','sub',nodes[l.stops[0]].name+' ⇄ '+nodes[l.stops[l.stops.length-1]].name));h.appendChild(t);box.appendChild(h);
  var p=lineProfit(l),wg=wagesOf(l),early=!l.revPrev&&S.day<=1;
  var g=el('div','grid3');
  [['Véhicules',String(l.buses.length)],['Recettes hier',fmt(l.revPrev||0)],['Bénéfice/j',early?'—':sgn(p)]].forEach(function(r,i){var d=el('div');d.appendChild(el('small','',r[0]));d.appendChild(el('b',i===2&&!early?(p>=0?'pos':'neg'):'',r[1]));g.appendChild(d)});
  box.appendChild(g);
  var badge=early?pill('Trop tôt pour juger','warn','clock'):p>=0?pill('Rentable','good','check'):pill('Déficitaire','bad','alert');
  var row=el('div','row wrap');row.style.marginBottom='8px';row.appendChild(badge);row.appendChild(pill('Salaires '+fmt(wg)+'/jour'));row.appendChild(pill('Aujourd\u2019hui '+sgn(l.rev||0)));row.appendChild(pill(l.pax.toLocaleString('fr-FR')+' passagers','',null));box.appendChild(row);
  box.appendChild(el('div','sect','Arrêts · passagers en attente'));
  var sg=el('div','stops'),hot=0;
  l.stops.forEach(function(s,i){var n=nodes[s],sp=el('span','stp'+(n.q.length>18?' hot':''));if(n.q.length>18)hot++;sp.textContent=(i+1)+'. '+n.name+(n.q.length?' · '+n.q.length:'');sg.appendChild(sp)});
  box.appendChild(sg);
  var adv=hot&&p>=0?'Files longues : ajoute un véhicule pour désengorger la ligne.':(!early&&p<0&&l.buses.length>1)?'La ligne perd de l\u2019argent : retire un véhicule ou relie-la à d\u2019autres lignes.':(!early&&p<0)?'Relie cette ligne à d\u2019autres pour attirer plus de voyageurs.':'';
  if(adv){var a=el('div','note',adv);a.style.marginTop='0';a.style.marginBottom='8px';box.appendChild(a)}
  box.appendChild(el('div','sect','Véhicules'));
  MODES[l.mode].veh.forEach(function(k){
    var vt=VT[k],short=vt.cost-S.money,rw=el('div');rw.style.marginBottom='6px';
    var b=mbtn(vt.lab+' · '+fmt(vt.cost),'plus','pri block',function(){
      if(S.money<vt.cost){err('Il manque '+fmt(vt.cost-S.money));return}
      S.money-=vt.cost;addVeh(l,k);SFX.build();refreshUI();save();
    });setDisabled(b,short>0);rw.appendChild(b);
    rw.appendChild(el('div','note',vt.cap+' places · salaire '+fmt(wageOf(k))+'/jour'+(short>0?'':'')));
    if(short>0)rw.appendChild(el('div','why','Il manque '+fmt(short)));
    box.appendChild(rw);
  });
  var rm=l.buses[l.buses.length-1],refund=rm?VT[rm.type].cost/2:0;
  var rr=mbtn('Retirer un véhicule · +'+fmt(refund),'minus','block',function(){
    if(l.buses.length<2){err('Une ligne garde au moins 1 véhicule');return}
    var b=l.buses.pop();S.money+=VT[b.type].cost/2;S.lost+=b.load.length;SFX.click();refreshUI();save();
  });setDisabled(rr,l.buses.length<2);rr.style.marginBottom='8px';box.appendChild(rr);
  var armed=UI.arm==='del'+l.id;
  var del=mbtn(armed?'Confirmer : supprimer la ligne ?':'Supprimer la ligne','trash','warn block'+(armed?' arm':''),function(){
    if(!armed){UI.arm='del'+l.id;clearTimeout(armT);armT=setTimeout(function(){UI.arm=null;if(S.sel===l.id)renderSheet()},4000);SFX.click();renderSheet();return}
    clearTimeout(armT);UI.arm=null;dropLine(l.id);S.lines=S.lines.filter(function(x){return x!==l});S.sel=null;netChanged();SFX.click();refreshUI();save();toast('Ligne supprimée');
  });
  box.appendChild(del);
  box.appendChild(el('div','note',armed?'Touche encore pour confirmer (aucun remboursement, les passagers à bord sont perdus).':'Suppression définitive, sans remboursement.'));
}
function taxisPanel(box){
  var nT=S.taxis.length;
  sheetHead(box,'Taxis',nT+'/'+TAXI.max+' en service',nT?'taxi':'taxi');
  var g=el('div','grid3');
  [['En service',String(nT)],['Courses',String(S.taxiTrips)],['Recettes',fmt(S.taxiRev)]].forEach(function(r){var d=el('div');d.appendChild(el('small','',r[0]));d.appendChild(el('b','',r[1]));g.appendChild(d)});
  box.appendChild(g);
  box.appendChild(el('p','note','Les taxis roulent sans ligne : ils vont chercher les passagers des quartiers non desservis ou qui attendent trop longtemps. Salaire : '+fmt(taxiWage())+'/jour et par taxi.'));
  var short=TAXI.cost-S.money,full=nT>=TAXI.max;
  var a=mbtn('Ajouter un taxi · '+fmt(TAXI.cost),'plus','pri block',function(){
    if(full){err(TAXI.max+' taxis maximum');return}
    if(S.money<TAXI.cost){err('Il manque '+fmt(TAXI.cost-S.money));return}
    S.money-=TAXI.cost;addTaxi();SFX.honk();refreshUI();save();
  });setDisabled(a,full||short>0);a.style.marginTop='8px';box.appendChild(a);
  if(full)box.appendChild(el('div','why','Flotte au maximum.'));else if(short>0)box.appendChild(el('div','why','Il manque '+fmt(short)));
  var r=mbtn('Retirer un taxi · +'+fmt(TAXI.cost/2),'minus','block',function(){var tx=S.taxis.pop();if(!tx)return;if(tx.pax)S.lost++;S.money+=TAXI.cost/2;SFX.click();refreshUI();save()});
  setDisabled(r,!nT);r.style.marginTop='8px';box.appendChild(r);
}
function popLabel(n){return Math.round(n.pop*12)*1000}
function quartierPanel(box){
  var n=nodes[UI.q];if(!n){return}
  var close=mbtn('','close','ghost sm',function(){SFX.click();closeSheet()},'Fermer la fiche du quartier');
  box.appendChild(el('div','grab'));
  var h=el('div','sh');var tl=el('span','mtile');tl.style.background=TYPES[n.type].col;tl.style.color='#1f2933';tl.appendChild(icEl(n.rail?'train':'pin'));h.appendChild(tl);
  var t=el('div');t.appendChild(el('h2','',n.name));t.appendChild(el('div','sub',TYPES[n.type].lab+(n.rail?' · pôle ferroviaire':'')));h.appendChild(t);
  var r=el('div','sp');r.appendChild(close);h.appendChild(r);box.appendChild(h);
  var row=el('div','row wrap');row.style.marginBottom='8px';
  row.appendChild(pill('≈ '+popLabel(n).toLocaleString('fr-FR')+' habitants','',null));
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
function isDefView(){return Math.abs(view.z-1)<0.02&&Math.abs(view.px)<2&&Math.abs(view.py)<2}
function autoFit(){
  var v=viewNow(),h=(v&&!isSide())?$('#sheet').offsetHeight:0;
  if(typeof h!=='number'||typeof ch!=='number')return;
  if(h>0){
    if(!UI.fit&&!isDefView())return;
    var f=Math.max(0.72,Math.min(1,(ch-h-8)/ch));
    UI.vt={z:f,px:(cw/2-ox)*(1-f),py:(ch/2-oy)*(1-f)-h*0.5*(f<1?1:0.4)};UI.fit=true;
  }else if(UI.fit){UI.vt={z:1,px:0,py:0};UI.fit=false}
}
function userMoved(){UI.vt=null;UI.fit=false}
function renderSheet(){
  var sh=$('#sheet'),v=viewNow(),side=isSide(),keep=sh.dataset.v===v?sh.scrollTop:0;
  clear(sh);
  if(!v){sh.classList.remove('open');sh.dataset.v='';autoFit();return}
  if(v==='buildp')buildPanel(sh);
  else if(v==='build')modesPanel(sh);
  else if(v==='lines'){var l=S.sel&&lineById(S.sel);if(l)linePanel(sh,l);else{S.sel=null;linesPanel(sh)}}
  else if(v==='taxis')taxisPanel(sh);
  else if(v==='quartier')quartierPanel(sh);
  sh.dataset.v=v;sh.classList.add('open');sh.scrollTop=keep;UI.sig=sheetSig();autoFit();
}
function sheetSig(){
  var v=viewNow();if(!v)return'';
  var f=function(c){return S.money>=c?1:0};
  if(v==='buildp'){var b=S.build;return v+b.stops.length+f(buildCost())}
  if(v==='build')return v+MODE_ORDER.map(function(m){return f(MODES[m].stop*2+firstCost(m))}).join('')+S.lines.length;
  if(v==='lines'){var l=S.sel&&lineById(S.sel);if(!l)return v+S.day+S.lines.map(function(x){return x.buses.length+':'+Math.round(lineProfit(x)/10)}).join(',');
    return v+l.id+l.buses.length+S.day+f(VT.std.cost)+f(VT.art.cost)+f(VT.tram.cost)+f(VT.metro.cost)+f(VT.train.cost)+Math.floor((l.rev||0)/20)+l.stops.map(function(s){return nodes[s].q.length>18?1:0}).join('')}
  if(v==='taxis')return v+S.taxis.length+f(TAXI.cost)+S.taxiTrips;
  if(v==='quartier'){var n=nodes[UI.q];return n?v+n.q.length+(n.boost>S.time?1:0)+(n.served?1:0)+S.lines.length:v}
  return v;
}
function renderHint(){
  var h=$('#hint'),txt='';
  if(UI.tut>=0)txt='';
  else if(S.build){var md=MODES[S.build.mode],n=S.build.stops.length;
    txt=n<2?'Touche les quartiers dans l\u2019ordre pour poser les arrêts.'+(md.rail?' Pôles d\u2019affaires uniquement (cercles violets).':md.road?'':' Tracé direct, sous terre.'):'Continue de toucher des quartiers, ou valide la ligne.'}
  else if(!S.lines.length&&!S.taxis.length)txt=CITY.name+' · objectif '+fmt(CITY.goal)+'. Ouvre « Construire » pour tracer ta première ligne.';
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
var MENU_TABS=[['bilan','Bilan','euro'],['missions','Missions','trophy'],['villes','Villes','city'],['reglages','Réglages','menu'],['aide','Aide','help']];
function renderMenu(){
  var m=$('#mbody');clear(m);
  var hd=el('div','mhead');hd.appendChild(el('h2','',CITY.name+' · ma compagnie'));
  hd.appendChild(mbtn('','close','ghost',closeMenu,'Fermer le menu'));m.appendChild(hd);
  var sg=el('div','seg');sg.setAttribute('role','tablist');
  MENU_TABS.forEach(function(t){var b=el('button',UI.menuTab===t[0]?'on':'');b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-selected',UI.menuTab===t[0]?'true':'false');b.appendChild(el('span','',t[1]));b.onclick=function(){SFX.click();UI.menuTab=t[0];UI.arm=null;renderMenu()};sg.appendChild(b)});
  m.appendChild(sg);
  var body=el('div');m.appendChild(body);
  if(UI.menuTab==='missions')menuMissions(body);else if(UI.menuTab==='villes')menuCities(body);else if(UI.menuTab==='reglages')menuSettings(body);else if(UI.menuTab==='aide')menuHelp(body);else menuBilan(body);
}
function kv(box,k,v,cls){var r=el('div','kv');r.appendChild(el('span','',k));r.appendChild(el('b',cls||'',v));box.appendChild(r)}
function menuBilan(m){
  var pc=Math.max(0,Math.min(100,S.money/CITY.goal*100));
  kv(m,'Objectif ('+Math.round(pc)+' %)',fmt(S.money)+' / '+fmt(CITY.goal));
  var mt=el('div','meter');var mi=el('i');mi.style.width=pc+'%';mi.style.background='var(--good)';mt.appendChild(mi);m.appendChild(mt);
  m.appendChild(el('h3','','Finances'));
  var wtot=S.lines.reduce(function(a,l){return a+wagesOf(l)},0)+S.taxis.length*taxiWage(),prof=S.lastRev-S.lastWage;
  var tb=el('table','fin');var th=el('thead');var tr=el('tr');['','Recettes','Salaires','Bénéfice'].forEach(function(x,i){tr.appendChild(el('th',i?'n':'',x))});th.appendChild(tr);tb.appendChild(th);
  var bd=el('tbody');
  function frow(lab,a,b,c,cls){var r=el('tr',cls||'');r.appendChild(el('td','',lab));r.appendChild(el('td','n',a));r.appendChild(el('td','n',b));var cc=el('td','n '+(c.charAt(0)==='+'?'pos':c.charAt(0)==='−'?'neg':''),c);r.appendChild(cc);bd.appendChild(r)}
  frow('Aujourd\u2019hui',fmt(S.dayRev),'—','—');
  frow('Hier',fmt(S.lastRev),S.lastWage?'−'+fmt(S.lastWage):'0 €',S.lastRev||S.lastWage?sgn(prof):'0 €','tot');
  tb.appendChild(bd);m.appendChild(tb);
  kv(m,'Salaires prévus par jour','−'+fmt(wtot));
  kv(m,'Passagers transportés',S.served.toLocaleString('fr-FR'));
  kv(m,'Passagers perdus',S.lost.toLocaleString('fr-FR'),S.lost>S.served?'neg':'');
  if(S.taxis.length||S.taxiTrips)kv(m,'Taxis : '+S.taxiTrips+' courses',fmt(S.taxiRev));
  m.appendChild(el('h3','','Lignes'));
  if(!S.lines.length)m.appendChild(el('p','note','Aucune ligne pour l\u2019instant.'));
  else{
    var t2=el('table','fin');var h2=el('thead'),r2=el('tr');['Ligne','Véh.','Pass.','Bénéf./j'].forEach(function(x,i){r2.appendChild(el('th',i?'n':'',x))});h2.appendChild(r2);t2.appendChild(h2);var b2=el('tbody');
    S.lines.forEach(function(l){var r=el('tr');var c=el('td');var d=el('span','dot');d.style.background=l.color;c.appendChild(d);c.appendChild(document.createTextNode(lineLabel(l)));r.appendChild(c);r.appendChild(el('td','n',String(l.buses.length)));r.appendChild(el('td','n',l.pax.toLocaleString('fr-FR')));var p=lineProfit(l);r.appendChild(el('td','n '+(p>=0?'pos':'neg'),sgn(p)));b2.appendChild(r)});
    t2.appendChild(b2);m.appendChild(t2);
  }
  m.appendChild(el('h3','','Tarif des billets'));
  var lab=el('div','kv'),val=el('b','','×'+S.price.toFixed(1));lab.appendChild(el('span','','Plus cher = plus de recettes par trajet, mais moins de passagers.'));lab.appendChild(val);m.appendChild(lab);
  var sl=document.createElement('input');sl.type='range';sl.min='0.5';sl.max='2';sl.step='0.1';sl.value=S.price;sl.setAttribute('aria-label','Tarif des billets');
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
  m5:function(){return[Math.min(75,Math.round(S.sat*100)),75,'%',S.day<5?'dès le jour 5 (jour '+S.day+')':'']},
  m10:function(){return[S.lines.some(function(l){return l.mode==='tram'})?1:0,1]},
  m6:function(){return[Math.max(0,Math.min(20000,S.money)),20000,'€']},
  m11:function(){return[S.lines.some(function(l){return l.mode==='metro'})?1:0,1]},
  m7:function(){return[Math.min(2000,S.served),2000]},
  m12:function(){return[S.lines.some(function(l){return l.mode==='train'})?1:0,1]},
  m8:function(){return[servedCount(),nodes.length]}
};
function menuMissions(m){
  var nd=MISSIONS.filter(function(x){return S.done[x.id]}).length,gain=MISSIONS.reduce(function(a,x){return a+(S.done[x.id]?x.rew:0)},0);
  var s=el('div','row wrap');s.style.marginBottom='6px';s.appendChild(pill(nd+' / '+MISSIONS.length+' accomplies','good','trophy'));s.appendChild(pill(fmt(gain)+' gagnés'));m.appendChild(s);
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
  m.appendChild(el('p','note','Atteins l\u2019objectif d\u2019une ville pour débloquer la suivante. Chaque ville garde sa propre partie.'));
  CITIES.forEach(function(c,i){
    var locked=i>=PROG.unlocked,b=el('button','city'+(c.id===CITY.id?' cur':''));b.type='button';if(locked)b.disabled=true;
    b.appendChild(el('span','cn',String(i+1)));
    var left=el('span');left.appendChild(el('b','',c.name));left.appendChild(el('small','',c.sub));
    left.appendChild(el('small','','Objectif '+fmt(c.goal)+' · 3 étoiles en '+c.par+' j'+(PROG.best[c.id]?' · record '+PROG.best[c.id]+' j':'')));
    b.appendChild(left);
    var st=el('span','st');
    if(locked){st.appendChild(icEl('lock'));st.appendChild(el('div','','Termine '+CITIES[i-1].name))}
    else{st.appendChild(starsEl(stars(c.id),false));st.appendChild(el('div','',c.id===CITY.id?'En cours':'Jouer'))}
    b.appendChild(st);
    b.onclick=function(){SFX.click();startCity(c.id)};m.appendChild(b);
  });
}
function renderCities(){UI.menuTab='villes';renderMenu()}
function toggleRow(box,label,sub,on,fn){
  var b=el('button','tog');b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked',on?'true':'false');
  var t=el('span','t',label);if(sub)t.appendChild(el('small','',sub));b.appendChild(t);b.appendChild(el('span','sw'));
  b.onclick=function(){fn();renderMenu()};box.appendChild(b);
}
function applySettings(){$('#app').classList.toggle('calm',!!PROG.calm)}
function menuSettings(m){
  toggleRow(m,'Son','Effets sonores',soundOn,function(){soundOn=!soundOn;PROG.sound=soundOn;saveProg();if(soundOn){unlockAudio();SFX.click()}});
  toggleRow(m,'Animations réduites','Moins de mouvements dans l\u2019interface',!!PROG.calm,function(){PROG.calm=!PROG.calm;saveProg();applySettings()});
  toggleRow(m,'Astuces','Conseils dans le résumé de fin de journée',PROG.tips!==false,function(){PROG.tips=PROG.tips===false;saveProg()});
  m.appendChild(el('h3','','Partie'));
  var armed=UI.arm==='reset';
  var rst=mbtn(armed?'Confirmer : tout effacer à '+CITY.name+' ?':'Recommencer '+CITY.name,'trash','warn block'+(armed?' arm':''),function(){
    if(!armed){UI.arm='reset';clearTimeout(armT);armT=setTimeout(function(){UI.arm=null;if(S.modal&&UI.menuTab==='reglages')renderMenu()},5000);renderMenu();return}
    clearTimeout(armT);UI.arm=null;clearSave();closeMenu();newGame();UI.sheet=null;refreshUI();toast('Nouvelle partie à '+CITY.name)
  });m.appendChild(rst);
  m.appendChild(el('p','note',armed?'Touche encore pour confirmer : la partie de cette ville sera perdue (les étoiles gagnées sont conservées).':'Efface la partie en cours de cette ville. Les autres villes et tes étoiles sont conservées.'));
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
function updateSpeedUI(){
  document.querySelectorAll('#speed button').forEach(function(x){var on=+x.dataset.s===S.speed;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')});
  var p=$('#pausepill');if(p){var show=S.speed===0&&!S.modal&&!S.ovl;if(show&&!p.firstChild){p.appendChild(icEl('pause'));p.appendChild(el('span','','En pause'))}p.classList.toggle('show',show)}
}
function hud(){
  var c=UI.hudC,t;
  t=fmt(S.money);if(c.m!==t){c.m=t;var m=$('#money');m.textContent=t;m.classList.toggle('neg',S.money<0)}
  t=String(S.day);if(c.d!==t){c.d=t;$('#day').textContent=t}
  var df=Math.max(0,Math.min(1,(S.time-(S.day-1)*CFG.dayLen)/CFG.dayLen)),dp=Math.round(df*100);
  if(c.dp!==dp){c.dp=dp;$('#dayBar').style.width=dp+'%'}
  var sp=Math.round(S.sat*100);
  if(c.s!==sp){c.s=sp;$('#sat').textContent=sp+' %';var col=sp<40?'var(--bad)':sp<65?'#c98a00':'var(--good)';$('#sat').style.color=sp<40?'var(--bad)':'';var sb=$('#satBar');sb.style.width=sp+'%';sb.style.background=col}
  var pc=Math.max(0,Math.min(100,S.money/CITY.goal*100)),pr=Math.round(pc*2)/2;
  if(c.g!==pr||c.gm!==t){c.g=pr;c.gm=t;$('#goal i').style.width=pc+'%';$('#goalTxt').textContent=fk(S.money)+' / '+fk(CITY.goal)+' · '+Math.floor(pc)+' %';var g=$('#goal');g.setAttribute('aria-valuenow',String(Math.floor(pc)));g.setAttribute('aria-valuetext',fmt(S.money)+' sur '+fmt(CITY.goal))}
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
  UI.sigT+=1;
  if(UI.sigT>=15){UI.sigT=0;if(!S.modal&&!S.ovl||UI.tut>=0){var s=sheetSig();if(s!==UI.sig)renderSheet()}updateSpeedUI()}
}
function uiReset(){
  UI.sheet=null;UI.q=-1;UI.from=-1;UI.arm=null;UI.sig='';UI.vt=null;UI.fit=false;clearToasts();hideDayCard();var s=$('#sheet');if(s)s.dataset.v='';
  if(UI.tut>=0)endTutorial();
}
function anyDialog(){return !!(UI.ov||UI.mo)}
function bindUI(){
  $('#zin').appendChild(icEl('zoomin'));$('#zout').appendChild(icEl('zoomout'));$('#rz').appendChild(icEl('center'));
  $('#zin').onclick=function(){userMoved();zoomAt(cw/2,ch/2,1.3);SFX.click()};
  $('#zout').onclick=function(){userMoved();zoomAt(cw/2,ch/2,0.77);SFX.click()};
  $('#rz').onclick=function(){resetView();userMoved();autoFit();SFX.click()};
  var sb=document.querySelectorAll('#speed button');
  if(!sb.length)return;
  sb[0].appendChild(icEl('pause'));sb[1].textContent='1×';sb[2].textContent='2×';sb[3].textContent='3×';
  sb.forEach(function(b){b.onclick=function(){setSpeed(+b.dataset.s)}});
  document.addEventListener('pointerup',function(e){if(e.pointerType==='mouse'){var a=document.activeElement;if(a&&a.tagName==='BUTTON'&&a.blur)a.blur()}});
  document.addEventListener('keydown',function(e){
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    var k=e.key,tg=e.target&&e.target.tagName;
    if(k==='Tab'&&anyDialog()){
      var box=UI.mo?$('#mbody'):$('#ovBody'),f=[].slice.call(box.querySelectorAll('button:not([disabled]),input'));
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
  });
  document.querySelectorAll('.ov').forEach(function(o){o.addEventListener('pointerdown',function(e){if(e.target===o&&o.id==='modal')closeMenu()})});
}

// ---------- sauvegarde ----------
var KEY='tm4-lille';
function clearSave(){try{localStorage.removeItem(KEY)}catch(e){}}
function saveProg(){try{localStorage.setItem('tm4-prog',JSON.stringify(PROG))}catch(e){}}
function loadProg(){
  try{var j=localStorage.getItem('tm4-prog')||localStorage.getItem('tm3-prog');if(j){var o=JSON.parse(j);if(o&&typeof o==='object')for(var k in o)PROG[k]=o[k]}}catch(e){}
  PROG.unlocked=Math.max(1,Math.min(CITIES.length,Math.floor(+PROG.unlocked)||1));if(!PROG.stars||typeof PROG.stars!=='object')PROG.stars={};if(!PROG.best||typeof PROG.best!=='object')PROG.best={};
}
function save(){
  try{
    if(!S||S.over)return;
    localStorage.setItem(KEY,JSON.stringify({v:5,m:S.money,t:S.time,d:S.day,s:S.sat,sv:S.served,ls:S.lost,pr:S.price,seq:S.lineSeq,done:S.done,ne:S.nextEvent,lr:S.lastRev,lw:S.lastWage,dr:S.dayRev,won:S.won,tx:S.taxis.length,tr:S.taxiRev,tt:S.taxiTrips,nr:S.noRoute,hist:S.hist.slice(-60),
      rates:nodes.map(function(n){return n.rate}),
      lines:S.lines.map(function(l){return{id:l.id,md:l.mode,c:l.color,st:l.stops,b:l.buses.map(function(b){return b.type}),rp:l.revPrev,px:l.pax,pp:l.paxPrev|0}})}));
  }catch(e){}
}
function num(x,def,lo,hi){x=+x;if(!isFinite(x))return def;if(lo!==undefined&&x<lo)return lo;if(hi!==undefined&&x>hi)return hi;return x}
// load() lit les formats v4 et v5, valide tout (valeurs finies, lignes/arrêts/véhicules cohérents) et n'écrase l'état qu'une fois la lecture réussie.
function load(){
  var old=S;
  try{
    var j=localStorage.getItem(KEY);if(!j)return false;
    var o=JSON.parse(j);
    if(!o||typeof o!=='object'||(o.v!==4&&o.v!==5)||!Array.isArray(o.rates)||o.rates.length!==nodes.length||!Array.isArray(o.lines))return false;
    var T=blank(),i,ids={},maxId=0;
    T.day=Math.floor(num(o.d,1,1,9999));
    T.time=(T.day-1)*CFG.dayLen+(((num(o.t,0,0,1e9)%CFG.dayLen)+CFG.dayLen)%CFG.dayLen);
    T.money=num(o.m,CITY.start,-1e7,1e9);T.sat=num(o.s,0.7,0,1);T.served=Math.floor(num(o.sv,0,0,1e9));T.lost=Math.floor(num(o.ls,0,0,1e9));
    T.price=num(o.pr,1,0.5,2);T.nextEvent=num(o.ne,T.time+100,0,1e9);T.lastRev=num(o.lr,0,0,1e9);T.lastWage=num(o.lw,0,0,1e9);T.dayRev=num(o.dr,0,0,1e9);
    T.won=!!o.won;T.taxiRev=num(o.tr,0,0,1e9);T.taxiTrips=Math.floor(num(o.tt,0,0,1e9));T.noRoute=Math.floor(num(o.nr,0,0,1e9));
    T.done={};if(o.done&&typeof o.done==='object')for(var k in o.done)if(o.done[k]&&MISSIONS.some(function(m){return m.id===k}))T.done[k]=1;
    if(Array.isArray(o.hist))T.hist=o.hist.filter(function(h){return h&&typeof h==='object'&&isFinite(h.d)&&isFinite(h.rev)}).slice(-60);
    S=T;
    o.lines.slice(0,CFG.maxLines).forEach(function(x){
      if(!x||!MODES[x.md]||!Array.isArray(x.st)||x.st.length<2)return;
      var seen={},ok=true;
      x.st.forEach(function(q){if(typeof q!=='number'||q%1!==0||q<0||q>=nodes.length||seen[q]||(MODES[x.md].rail&&!nodes[q].rail))ok=false;seen[q]=1});
      var id=Math.floor(num(x.id,0,1,1e9));
      if(!ok||!id||ids[id])return;
      ids[id]=1;maxId=Math.max(maxId,id);
      var l={id:id,mode:x.md,color:typeof x.c==='string'?x.c.slice(0,20):COLORS[0],stops:x.st.slice(),legs:[],buses:[],rev:0,revPrev:num(x.rp,0,0,1e9),pax:Math.floor(num(x.px,0,0,1e9)),dayPax:0,paxPrev:Math.floor(num(x.pp,0,0,1e9))};
      buildLegs(l);
      (Array.isArray(x.b)?x.b:[]).slice(0,40).forEach(function(t){addVeh(l,t)});
      if(!l.buses.length)addVeh(l);
      S.lines.push(l);
    });
    S.lineSeq=Math.max(Math.floor(num(o.seq,0,0,1e9)),maxId);
    nodes.forEach(function(n,i){n.rate=num(o.rates[i],n.base,0,n.base*3);n.q=[];n.boost=0;n.dc={};n.gen=0;n.acc=0});
    for(i=0;i<Math.min(TAXI.max,Math.floor(num(o.tx,0,0,100)));i++)addTaxi();
    netChanged();return true;
  }catch(e){S=old;return false}
}

// ---------- boucle & démarrage ----------
function startCity(id){
  var c=CITIES.filter(function(x){return x.id===id})[0]||CITIES[0];
  if(S&&CITY)save();
  CITY=c;KEY='tm4-'+c.id;PROG.last=c.id;saveProg();scaleMissions();
  S=null;genCity(c);newGame();resetView();
  var resumed=load();
  closeMenu();hideOverlay();uiReset();refreshUI();updateSpeedUI();
  toast(resumed?c.name+' · partie reprise (jour '+S.day+')':c.name+' · objectif '+fmt(c.goal));
}
var last=0,saveT=0;
function frame(ts){
  var dt=Math.min(0.1,(ts-last)/1000||0);last=ts;
  var sim=(S.modal||S.ovl)?0:dt*S.speed;
  if(!S.over&&sim>0){while(sim>0){var d=Math.min(0.05,sim);step(d);sim-=d}}
  saveT+=dt;if(saveT>5){saveT=0;save()}
  draw();hud();uiFrame();
  requestAnimationFrame(frame);
}
function boot(){
  loadProg();soundOn=PROG.sound!==false;
  fit();
  var id=CITIES.filter(function(c,i){return c.id===PROG.last&&i<PROG.unlocked})[0];
  CITY=CITIES[0];
  startCity(id?id.id:'lille');
  bindUI();applySettings();refreshUI();
  if(!PROG.seen){
    showWelcome();
  }
  window.addEventListener('resize',function(){fit();if((cw<ch)!==portrait)layout();refreshUI()});
  document.addEventListener('visibilitychange',function(){if(document.hidden)save()});
  requestAnimationFrame(frame);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
window.__TM_HOOK=function(){return{refreshUI:refreshUI,nodeScreen:nodeScreen,tap:tap,UI:UI,openMenu:openMenu,openTab:openTab,startTutorial:startTutorial,endTutorial:endTutorial,startBuild:startBuild,showWin:showWin,showLose:showLose,dayCard:dayCard,toast:toast,hideOverlay:hideOverlay,draw:draw,fxPop:fxPop,fxPing:fxPing,get view(){return view},get gfx(){return window.GFX},get S(){return S},get nodes(){return nodes},get edges(){return edges},startCity:startCity,step:step,buildLegs:buildLegs,netChanged:netChanged,addVeh:addVeh,addTaxi:addTaxi,get CITY(){return CITY},MODES:MODES,VT:VT,
  TAXI:TAXI,CFG:CFG,MISSIONS:MISSIONS,CITIES:CITIES,plan:plan,planFrom:planFrom,arrive:arrive,dropLine:dropLine,dispatchTaxis:dispatchTaxis,moveTaxi:moveTaxi,save:save,load:load,layout:layout,genCity:genCity,blank:blank,newGame:newGame,lineById:lineById,wagesOf:wagesOf,taxiWage:taxiWage,endDay:endDay,segsOk:segsOk,fixPax:fixPax,checkMissions:checkMissions,sanity:sanity,
  buildLine:buildLine,buyVehicle:buyVehicle,sellVehicle:sellVehicle,removeLine:removeLine,buyTaxi:buyTaxi,sellTaxi:sellTaxi,lineCost:lineCost,lineStats:lineStats,topDest:topDest,cityStats:cityStats,peakMult:peakMult,dayPhase:dayPhase,pxKm:function(){return pxKm},get KEY(){return KEY},get PROG(){return PROG},loadProg:loadProg,win:win,lose:lose}};
})();
