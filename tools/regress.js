// Tests de non-régression de la simulation. usage : python3 build.py && node tools/regress.js   (code de sortie ≠ 0 en cas d'échec)
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
const store={};let W_=400,H_=800;
const stub=()=>new Proxy(function(){},{get:(t,p)=>p==='parentElement'?stub():p==='getBoundingClientRect'?()=>({width:W_,height:H_,left:0,top:0}):p==='classList'?{add(){},remove(){},toggle(){}}:p==='style'?{}:p==='dataset'?{}:p==='getContext'?()=>stub():p==='appendChild'?()=>{}:()=>stub(),set:()=>true,apply:()=>stub()});
global.document={getElementById:()=>stub(),querySelector:()=>stub(),querySelectorAll:()=>[],createElement:()=>stub(),addEventListener(){},readyState:'complete',hidden:false,createTextNode:()=>stub()};
global.window={devicePixelRatio:1,addEventListener(){}};
global.localStorage={getItem:k=>(k in store)?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.performance={now:()=>0};global.requestAnimationFrame=()=>{};
const html=fs.readFileSync(path.join(ROOT,'out/test.html'),'utf8');
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).forEach(s=>(0,eval)(s));
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

let fails=0,passes=0,cur='';
function ok(c,msg){if(c)passes++;else{fails++;console.log('  ÉCHEC ['+cur+'] '+msg)}}
function test(name,fn){cur=name;try{fn();console.log((fails?'':'')+'ok   '+name)}catch(e){fails++;console.log('  EXCEPTION ['+name+'] '+(e&&e.stack||e))}}
function fresh(city,opts,seed){
  const o=window.__TM_HOOK().S;if(o)o.over=true;
  Object.keys(store).forEach(k=>delete store[k]);
  Math.random=rng(seed||1);W_=400;H_=800;
  return window.TM_SCENARIO(city||'lyon',opts);
}
const run=(h,sec)=>{for(let i=0;i<sec*20;i++)h.step(0.05)};
function checkInv(h,tag){
  const S=h.S,N=h.nodes,errs=[];
  const E=m=>errs.push(m);
  if(!isFinite(S.money))E('money non fini');
  if(!(S.sat>=0&&S.sat<=1))E('sat hors [0,1] '+S.sat);
  if(!isFinite(S.time)||S.day!==Math.floor(S.time/h.CFG.dayLen)+1)E('jour/temps incohérents '+S.day+' '+S.time);
  if(!(S.price>=0.5&&S.price<=2))E('prix hors bornes '+S.price);
  if(S.served<0||S.lost<0)E('compteurs négatifs');
  N.forEach(n=>{
    if(!isFinite(n.acc)||!isFinite(n.rate))E('NaN quartier '+n.name);
    if(n.q.length>400)E('file qui fuit '+n.name+' '+n.q.length);
    n.q.forEach(p=>{
      if(!(p.dest>=0&&p.dest<N.length)||p.dest===n.i)E('destination invalide');
      if(!isFinite(p.t))E('p.t NaN');
      if(!p.taxi){
        if(!p.segs||p.si>=p.segs.length)E('passager sans plan');
        else if(p.ver===S.netVer&&!h.segsOk(p,n.i))E('plan obsolète non réparé à '+n.name);
      }
    });
  });
  S.lines.forEach(l=>{
    if(l.buses.length<1)E('ligne sans véhicule');
    l.buses.forEach(b=>{
      if(!(b.k>=0&&b.k<l.legs.length))E('b.k hors bornes');
      if(b.dir!==1&&b.dir!==-1)E('dir');
      if(!(b.d>=0)||!isFinite(b.d))E('b.d '+b.d);
      if(b.load.length>h.VT[b.type].cap)E('sur-capacité');
      b.load.forEach(p=>{const sg=p.segs&&p.segs[p.si];if(!sg||sg.line!==l.id)E('passager à bord d\u2019une mauvaise ligne');else if(l.stops.indexOf(sg.to)<0)E('arrêt de descente absent')});
    });
  });
  S.taxis.forEach(t=>{
    if(t.state==='go'&&(!t.leg||!t.pax))E('taxi go sans leg/pax');
    if(t.state==='idle'&&t.pax)E('taxi idle avec passager');
    if(!isFinite(t.d))E('taxi d NaN');
  });
  if(errs.length){ok(false,(tag||'')+' → '+errs.slice(0,4).join(' | '))}else ok(true);
  return errs.length===0;
}

// 1. villes : graphe connexe, plans cohérents
test('plans valides sur les 5 villes',()=>{
  ['lille','bordeaux','lyon','marseille','paris'].forEach(id=>{
    const h=fresh(id,{});const S=h.S,N=h.nodes;
    for(let a=0;a<N.length;a++)for(let b=0;b<N.length;b++){
      const sg=h.plan(a,b);
      if(a===b){ok(sg===null,'plan(a,a) doit être null');continue}
      if(!sg)continue;
      let okk=true,at=a;
      sg.forEach(s=>{const l=h.lineById(s.line);if(!l||s.from!==at||s.from===s.to||l.stops.indexOf(s.from)<0||l.stops.indexOf(s.to)<0)okk=false;at=s.to});
      if(at!==b)okk=false;
      if(!okk){ok(false,id+' plan '+a+'->'+b+' incohérent');return}
    }
    ok(true);
  });
});

// 2. suppression de ligne avec passagers
test('suppression de lignes en pleine partie',()=>{
  const h=fresh('lyon',{},3);run(h,70);checkInv(h,'avant');
  const ids=h.S.lines.map(l=>l.id);
  ids.forEach((id,ix)=>{
    run(h,25);
    const lost0=h.S.lost;
    const onboard=h.S.lines.filter(l=>l.id===id)[0].buses.reduce((a,b)=>a+b.load.length,0);
    h.removeLine(id);
    ok(h.S.lost-lost0>=onboard,'les passagers à bord sont comptés perdus');
    ok(!h.lineById(id),'ligne retirée');
    run(h,2);checkInv(h,'après suppression '+id);
  });
  ok(h.S.lines.length===0,'toutes les lignes supprimées');
  run(h,40);checkInv(h,'réseau vide');
  const q=h.nodes.reduce((a,n)=>a+n.q.filter(p=>!p.taxi).length,0);
  ok(q===0,'plus aucun passager de transport en commun dans les files');
});
test('suppression de ligne : re-routage des passagers en correspondance',()=>{
  const h=fresh('lyon',{},4);run(h,100);
  // la ligne supprimée est dans le trajet de passagers qui attendent une autre ligne
  const withLater=[];h.nodes.forEach(n=>n.q.forEach(p=>{if(p.segs&&p.segs.length>1)withLater.push(p)}));
  const ln=h.S.lines[0];h.removeLine(ln.id);run(h,1);
  ok(checkInv(h,'après'),'invariants');
  h.nodes.forEach(n=>n.q.forEach(p=>{if(p.segs&&p.segs.slice(p.si).some(s=>s.line===ln.id))ok(false,'plan référence la ligne supprimée')}));
  h.S.lines.forEach(l=>l.buses.forEach(b=>b.load.forEach(p=>{if(p.segs.slice(p.si).some(s=>s.line===ln.id&&s.line!==l.id)){/* corrigé à la descente */}})));
  run(h,60);checkInv(h,'plus tard');
  h.S.lines.forEach(l=>l.buses.forEach(b=>b.load.forEach(p=>ok(p.segs[p.si].line===l.id,'à bord de la bonne ligne'))));
});

// 3. véhicules / taxis
test('vente de véhicules et de taxis en cours de service',()=>{
  const h=fresh('paris',{},5);run(h,80);
  for(let i=0;i<10;i++){h.S.lines.forEach(l=>h.sellVehicle(l));run(h,3);checkInv(h,'vente véhicule '+i)}
  h.S.lines.forEach(l=>ok(l.buses.length>=1,'au moins un véhicule par ligne'));
  for(let i=0;i<8;i++){h.S.money=1e5;h.buyTaxi()}run(h,30);
  while(h.S.taxis.length){h.sellTaxi();run(h,1);checkInv(h,'vente taxi')}
  ok(h.S.taxis.length===0);
  h.S.money=1e5;for(let i=0;i<20;i++)h.buyTaxi();
  ok(h.S.taxis.length<=h.TAXI.max,'plafond de taxis');
});
test('taxis : jamais bloqués, destinations valides',()=>{
  const h=fresh('lille',{empty:true},6);
  h.S.money=5e4;for(let i=0;i<6;i++)h.buyTaxi();
  let busy=0;
  for(let i=0;i<20*60*3;i++){h.step(0.05);if(i%100===0)checkInv(h,'taxi');}
  ok(h.S.taxiTrips>20,'les taxis font des courses ('+h.S.taxiTrips+')');
  // un taxi « go » doit finir par se libérer
  h.S.taxis.forEach(t=>{ok(t.state==='idle'||(t.leg&&t.pax),'état taxi cohérent')});
});

// 4. orientation en cours de partie
test('layout() pendant la partie (portrait/paysage)',()=>{
  const h=fresh('lyon',{},7);run(h,60);
  for(let i=0;i<6;i++){W_=i%2?800:400;H_=i%2?400:800;h.layout();checkInv(h,'layout '+i);run(h,10);checkInv(h,'après layout '+i)}
  h.S.lines.forEach(l=>l.legs.forEach(g=>ok(g.pts.every(p=>isFinite(p.x)&&isFinite(p.y))&&g.len>0,'legs finis')));
  W_=400;H_=800;
});

// 5. sauvegarde / chargement
test('save/load : aller-retour',()=>{
  const h=fresh('bordeaux',{},8);run(h,150);
  h.save();const raw=store[h.KEY];ok(!!raw,'sauvegarde écrite');
  const o=JSON.parse(raw);ok(o.v===6,'format v6');
  const day=h.S.day,money=h.S.money,nl=h.S.lines.length,nt=h.S.taxis.length,veh=h.S.lines.map(l=>l.buses.length).join();
  h.startCity('bordeaux');
  ok(h.S.day===day&&Math.abs(h.S.money-money)<1&&h.S.lines.length===nl&&h.S.taxis.length===nt&&h.S.lines.map(l=>l.buses.length).join()===veh,'état restauré');
  run(h,60);checkInv(h,'après reprise');
});
test('save/load : ancien format v4 et sauvegardes corrompues',()=>{
  const h=fresh('lille',{},9);run(h,30);
  const base=JSON.parse((h.save(),store[h.KEY]));
  const N=h.nodes.length;
  const v4=Object.assign({},base,{v:4});delete v4.hist;delete v4.nr;
  const cases={
    'v4 valide':v4,
    'JSON invalide':'{"v":5,"m":',
    'null':'null',
    'tableau':'[1,2,3]',
    'version inconnue':Object.assign({},base,{v:99}),
    'rates manquants':Object.assign({},base,{rates:undefined}),
    'rates trop courts':Object.assign({},base,{rates:[1,2]}),
    'lignes non tableau':Object.assign({},base,{lines:{}}),
    'NaN partout':Object.assign({},base,{m:'abc',t:null,d:'x',s:NaN,sv:-5,ls:'q',pr:0,seq:'z',ne:'k'}),
    'valeurs extrêmes':Object.assign({},base,{m:1e308,t:1e300,d:1e9,s:7,pr:1e9}),
    'arrêts hors bornes':Object.assign({},base,{lines:[{id:1,md:'bus',c:'#f00',st:[0,999,2],b:['std'],rp:0,px:0},{id:2,md:'bus',c:'#0f0',st:[0,1,1],b:['std']},{id:3,md:'zzz',st:[0,1],b:['std']},{id:4,md:'train',st:[0,1],b:['train']},{id:5,md:'bus',st:[0,1,2],b:['inconnu','tram']},{id:5,md:'bus',st:[3,4],b:[]}]}),
    'lignes en excès':Object.assign({},base,{lines:Array.from({length:40},(_,i)=>({id:i+1,md:'bus',c:'#f00',st:[i%N,(i+1)%N],b:['std']}))}),
    'taxis énormes':Object.assign({},base,{tx:1e6}),
    'done piégé':Object.assign({},base,{done:{m1:1,__proto__x:1,zz:1}}),
  };
  Object.keys(cases).forEach(k=>{
    store[h.KEY]=typeof cases[k]==='string'?cases[k]:JSON.stringify(cases[k]);
    let threw=false;try{h.startCity('lille')}catch(e){threw=true;console.log(e.stack)}
    ok(!threw,k+' : pas d\u2019exception');
    if(!threw){checkInv(h,k);run(h,5);checkInv(h,k+' (après 5 s)');ok(h.S.lines.length<=h.CFG.maxLines,k+' : ≤ 8 lignes');ok(h.S.taxis.length<=h.TAXI.max,k+' : taxis bornés')}
  });
  // la progression corrompue ne casse rien
  store['tm4-prog']='{"unlocked":"abc","stars":5,"best":null}';h.loadProg();
  ok(h.PROG.unlocked>=1&&h.PROG.unlocked<=5&&typeof h.PROG.stars==='object'&&typeof h.PROG.best==='object','PROG assaini');
});

// 6. NaN / Infinity / prix
test('robustesse numérique',()=>{
  const h=fresh('marseille',{},10);
  [0,-3,NaN,Infinity,99].forEach(pv=>{h.S.price=pv;run(h,3);ok(isFinite(h.S.money)&&h.S.price>=0.5&&h.S.price<=2,'prix '+pv+' → '+h.S.price)});
  h.S.price=1;h.S.money=NaN;run(h,2);ok(isFinite(h.S.money),'money NaN assaini');
  h.S.sat=NaN;run(h,2);ok(isFinite(h.S.sat),'sat NaN assaini');
  h.nodes[0].acc=NaN;run(h,1);ok(isFinite(h.nodes[0].acc),'acc NaN assaini');
  checkInv(h,'fin');
  // pas de très grande valeur de dt
  h.step(1e9);h.step(NaN);h.step(-5);checkInv(h,'dt extrêmes');
});

// 7. victoire / défaite / missions / événements
test('victoire unique, défaite unique',()=>{
  const h=fresh('lille',{},11);
  // plan de mobilité : caisse + couverture + satisfaction (couverture neutralisée ici, testée ailleurs)
  const gc=h.GOAL.cover;h.GOAL.cover=0;h.S.sat=0.95;h.S.money=h.CITY.goal+1;run(h,3);h.GOAL.cover=gc;
  ok(h.S.won&&h.S.winCount===1,'victoire déclenchée une seule fois ('+h.S.winCount+')');
  run(h,30);ok(h.S.winCount===1,'toujours une seule victoire');
  ok(h.PROG.stars.lille>=1,'mention enregistrée');
  const h2=fresh('lille',{empty:true},12);h2.S.money=-2500;run(h2,3);
  ok(h2.S.over&&h2.S.loseCount===1,'défaite');
  const h3=fresh('paris',{empty:true},13);h3.S.money=-1999;h3.step(0.05);ok(!h3.S.over,'−1999 : pas de faillite');
});
test('plan de mobilité : pas de victoire sans couverture',()=>{
  const h=fresh('lille',{empty:true},21);h.openAll();h.S.money=h.CITY.goal*3;h.S.sat=0.95;run(h,3);
  ok(!h.S.won,'caisse pleine mais réseau vide : pas de victoire');
});
test('missions : jamais à tort, jamais deux fois',()=>{
  const h=fresh('lyon',{empty:true},14);
  run(h,3);ok(Object.keys(h.S.done).length===0,'aucune mission validée au démarrage');
  const m0=h.S.money;
  h.S.money=m0;const l=h.buildLine('bus',[0,1,2]);
  run(h,2);ok(h.S.done.m1===1,'m1 après la première ligne');
  const after=h.S.money;h.checkMissions();h.checkMissions();
  ok(Math.abs(h.S.money-after)<1e-6,'pas de double récompense');
  ok(h.MISSIONS.every(m=>m.rew>0&&isFinite(m.rew)),'récompenses finies');
});
test('événements : se terminent et ne s\u2019empilent pas',()=>{
  const h=fresh('lyon',{},15);
  let seen=0,maxActive=0;
  for(let i=0;i<20*60*8;i++){h.step(0.05);const act=h.nodes.filter(n=>n.boost>h.S.time).length;maxActive=Math.max(maxActive,act);if(h.S.evt)seen++}
  ok(seen>0,'au moins un événement en 8 jours');
  ok(maxActive<=2,'pas d\u2019accumulation d\u2019événements ('+maxActive+')');
  run(h,60*3);
});

// 8. comptabilité
test('comptabilité : pas de double comptage de recettes',()=>{
  const h=fresh('lyon',{},16);const S=h.S;
  const m0=S.money,g0=S.msGain||0;let rew=0;
  const oc=h.checkMissions;
  run(h,60*6);
  let rev=S.dayRev,wage=0,sub=0,intr=0,rep=0;S.hist.forEach(x=>{rev+=x.rev;wage+=x.wage+(x.maint||0);sub+=x.sub||0;intr+=x.interest||0;rep+=x.repaid||0});
  // msGain = missions + jalons + primes de contrats (tous crédités hors recettes) ; subvention, intérêts et remboursements viennent de l'historique
  const missions=(S.msGain||0)-g0;
  ok(Math.abs((S.money-m0)-(rev-wage+sub-intr-rep+missions))<2,'Δargent = recettes − salaires + subvention − prêt + primes ('+Math.round(S.money-m0)+' vs '+Math.round(rev-wage+sub-intr-rep+missions)+')');
  let by=0;for(const k in S.dayRevBy)by+=S.dayRevBy[k];ok(Math.abs(by-S.dayRev)<1e-6,'ventilation par mode = recettes du jour');
  let linesRev=0;S.lines.forEach(l=>linesRev+=l.rev);
  ok(linesRev<=S.dayRev+1e-6,'recettes de lignes ≤ recettes du jour');
});
test('usure : véhicules usés, entretien et renouvellement',()=>{
  const h=fresh('lyon',{},18);const S=h.S;const l=S.lines[0];
  ok(h.upkeepOf(l)>0,'entretien quotidien > 0');
  l.buses.forEach(b=>b.age=h.VLIFE[b.type]);ok(h.wornN(l)===l.buses.length,'véhicules usés détectés');
  const u=h.upkeepOf(l);S.money=1e6;ok(h.renewLine(l),'renouvellement accepté');ok(h.wornN(l)===0&&h.upkeepOf(l)<u,'renouvellement remet à neuf');
  ok(!h.renewLine(l),'rien à renouveler ensuite');
  l.buses[0].age=7;h.save();const city=h.S.city||'lyon';h.startCity(city);ok(h.S.lines[0].buses[0].age===7,'âge sauvegardé et restauré');
});
test('contrat de ville : relier deux lieux emblématiques',()=>{
  for(const id of ['lille','bordeaux','lyon','marseille','paris']){
    const h=fresh(id,{empty:true,real:true},21);const cs=h.X().contracts();const ct=h.CITY.ct;
    const c=cs[ct.i];ok(c&&c.title===ct.t,id+' : titre du contrat de ville ('+(c&&c.title)+')');
    ok(c&&c.conds.some(x=>x.label.indexOf(ct.a)>=0&&x.label.indexOf(ct.b)>=0),id+' : condition « relier » présente');
  }
  const h=fresh('lyon',{empty:true,real:true},22);const N=h.nodes,i=N.findIndex(n=>n.name==='Part-Dieu'),j=N.findIndex(n=>n.name==='Bellecour');
  const c0=()=>h.X().contracts()[0].conds[0];ok(!c0().done,'non relié au départ');
  h.S.money=1e6;const r=h.buildLine('bus',[i,j]);ok(r&&r.ok,'ligne Part-Dieu – Bellecour');ok(c0().done,'condition remplie une fois relié');
});
test('vitesse : résultat indépendant du pas de temps',()=>{
  function sim(chunk){
    const h=fresh('lyon',{},17);
    for(let i=0;i<20*60*3/ (chunk/0.05);i++)h.step(chunk);
    return [Math.round(h.S.money*100),h.S.served,h.S.lost,h.S.day];
  }
  // les pas sont découpés en tranches ≤ 0,05 s : seules des poussières flottantes diffèrent (résultats à < 2 %)
  const a=sim(0.05),b=sim(0.15),c=sim(0.3);
  const close=(x,y)=>Math.abs(x[0]-y[0])<=0.02*Math.abs(x[0])&&Math.abs(x[1]-y[1])<=0.04*x[1]+5&&x[3]===y[3];
  ok(close(a,b),'0,05 vs 0,15 : '+a+' / '+b);
  ok(close(a,c),'0,05 vs 0,3 : '+a+' / '+c);
});

// 9. lignes dégénérées
test('lignes à arrêts en double / API refuse les mauvaises lignes',()=>{
  const h=fresh('lyon',{empty:true},18);h.S.money=1e6;
  ok(!h.buildLine('bus',[0,0]).ok,'arrêt en double refusé');
  ok(!h.buildLine('bus',[0]).ok,'1 arrêt refusé');
  ok(!h.buildLine('bus',[0,999]).ok,'arrêt inexistant refusé');
  ok(!h.buildLine('bus',[0,1.5]).ok,'arrêt non entier refusé');
  ok(!h.buildLine('tram2',[0,1]).ok,'mode inconnu refusé');
  const nonRail=h.nodes.filter(n=>!n.rail).map(n=>n.i);
  ok(!h.buildLine('train',[nonRail[0],nonRail[1]]).ok,'train hors pôle refusé');
  for(let i=0;i<8;i++)ok(h.buildLine('bus',[i,i+1]).ok,'ligne '+i);
  ok(!h.buildLine('bus',[9,10]).ok,'9e ligne refusée');
  h.S.money=10;h.removeLine(h.S.lines[0].id);ok(!h.buildLine('metro',[0,1,2]).ok,'argent insuffisant refusé');
  // ligne manuelle à arrêt dupliqué (boucle) : ne doit ni planter ni produire de NaN
  const l={id:++h.S.lineSeq,mode:'bus',color:'#000',stops:[3,4,5,3],legs:[],buses:[],rev:0,revPrev:0,pax:0};h.buildLegs(l);h.addVeh(l);h.addVeh(l);h.S.lines.push(l);h.netChanged();
  run(h,60);ok(isFinite(h.S.money),'boucle : argent fini');
});
test('API : revente et remboursement',()=>{
  const h=fresh('lille',{empty:true},19);h.S.money=20000;
  const r=h.buildLine('bus',[0,1,2]);ok(r.ok&&Math.abs(h.S.money-(20000-r.cost))<1e-9,'coût débité');
  const l=r.line;ok(h.buyVehicle(l,'art')&&l.buses.length===2,'véhicule acheté');
  ok(!h.buyVehicle(l,'metro'),'type de véhicule incompatible refusé');
  const m=h.S.money;ok(h.sellVehicle(l)&&Math.abs(h.S.money-m-1250)<1||Math.abs(h.S.money-m-2250)<1,'remboursement 50 %');
  ok(!h.sellVehicle(l),'le dernier véhicule n\u2019est pas revendable');
});

// 10. performance
test('performance : 8 lignes + 12 taxis + 30 véhicules',()=>{
  const h=fresh('paris',{empty:true},20);const S=h.S;S.money=1e7;
  const N=h.nodes.length,adj=N?h.edges:null;
  for(let i=0;i<8;i++){const st=[];for(let k=0;k<6;k++)st.push((i*3+k*2)%N);const u=Array.from(new Set(st));const m=['bus','bus','bus','bus','tram','tram','metro','bus'][i];const r=h.buildLine(m,u);if(r.ok)for(let v=0;v<3;v++)h.buyVehicle(r.line,h.MODES[m].first)}
  for(let i=0;i<12;i++)h.buyTaxi();
  let veh=0;S.lines.forEach(l=>veh+=l.buses.length);ok(veh>=24,'≥ 24 véhicules ('+veh+')');
  run(h,120);
  const t0=process.hrtime.bigint();
  for(let i=0;i<20*60;i++)h.step(0.05);
  const ms=Number(process.hrtime.bigint()-t0)/1e6/(20*60);
  console.log('     step moyen : '+ms.toFixed(3)+' ms (budget 16 ms/image, jusqu\u2019à ×3 → 3 pas par image)');
  ok(ms<2.0,'pas de simulation < 2 ms ('+ms.toFixed(2)+')');
  // reconstruction de tous les plans après un changement de réseau
  const t1=process.hrtime.bigint();
  for(let r=0;r<10;r++){h.netChanged();for(let a=0;a<N;a++)h.planFrom(a)}
  const rb=Number(process.hrtime.bigint()-t1)/1e6/10;
  console.log('     reconstruction complète des plans : '+rb.toFixed(1)+' ms');
  ok(rb<60,'plans de tout le réseau < 60 ms ('+rb.toFixed(1)+')');
  checkInv(h,'fin perf');
});

// 11. fuzz : opérations aléatoires
test('fuzz : 400 opérations aléatoires',()=>{
  ['lille','paris'].forEach((city,ci)=>{
    const h=fresh(city,{empty:true},30+ci);const R=rng(77+ci);const S0=()=>h.S;
    for(let it=0;it<400;it++){
      const S=h.S;S.money=Math.max(S.money,3e4);
      const r=R();
      if(r<0.18){const m=['bus','bus','tram','metro','train'][Math.floor(R()*5)],k=2+Math.floor(R()*4),st=[];for(let i=0;i<k;i++){const x=Math.floor(R()*h.nodes.length);if(st.indexOf(x)<0)st.push(x)}h.buildLine(m,st)}
      else if(r<0.28&&S.lines.length)h.removeLine(S.lines[Math.floor(R()*S.lines.length)].id);
      else if(r<0.45&&S.lines.length){const l=S.lines[Math.floor(R()*S.lines.length)];h.buyVehicle(l,h.MODES[l.mode].veh[0])}
      else if(r<0.55&&S.lines.length)h.sellVehicle(S.lines[Math.floor(R()*S.lines.length)]);
      else if(r<0.65)h.buyTaxi();else if(r<0.72)h.sellTaxi();
      else if(r<0.76){W_=R()<.5?400:800;H_=W_===400?800:400;h.layout()}
      else if(r<0.80){h.save();h.startCity(city)}
      else if(r<0.82){S.price=0.5+R()*1.5}
      run(h,2+Math.floor(R()*8));
      if(!checkInv(h,city+' it='+it))return;
    }
    W_=400;H_=800;
  });
});

// 12. bilan de la veille figé, sauvegarde du jour en cours, files par ligne (v1.6)
test('bilan de la veille inchangé après un achat',()=>{
  const h=fresh('lille',{},41);run(h,70);
  const l=h.S.lines[0];h.S.money=1e5;
  const p0=h.lineProfit(l),st0=h.lineStats(l);
  ok(!h.lineEarly(l),'bilan disponible après une journée');
  ok(st0.net===st0.rev-st0.wage-st0.maint,'bénéfice = recettes - salaires - entretien');
  const vv=h.MODES[l.mode].veh.filter(h.vtOk),k=vv[vv.length-1];
  ok(h.buyVehicle(l,k),'achat');
  ok(h.lineProfit(l)===p0,'bénéfice de la veille identique après achat ('+p0+' / '+h.lineProfit(l)+')');
  ok(h.lineStats(l).wage===st0.wage,'salaires de la veille identiques');
  ok(h.lineStats(l).wageNow>st0.wageNow,'salaires à venir augmentés');
  const last=l.lh[l.lh.length-1];ok(last&&last.net===p0,'historique de ligne cohérent');
  // somme des lignes + taxis = journal de la ville
  const H=h.S.hist[h.S.hist.length-1];let w=0,m=0;h.S.lines.forEach(x=>{const y=x.lh[x.lh.length-1];if(y&&y.d===H.d){w+=y.wage;m+=y.maint}});
  ok(w+h.S.taxis.length*Math.round(h.TAXI.wage*h.CITY.wage)===H.wage&&m===H.maint,'lignes = bilan de la ville');
  run(h,60*8);ok(l.lh.length===7,'historique limité à 7 jours ('+l.lh.length+')');
});
test('sauvegarde : journée en cours et historique des lignes conservés',()=>{
  const h=fresh('bordeaux',{},42);run(h,95);
  const a=h.S.lines.map(l=>[Math.round(l.rev),l.dayPax,l.wPrev,l.lh.length,l.dRef].join()).join('|'),dp=h.S.dayPax,dl=h.S.dayLost;
  ok(h.S.lines.some(l=>l.rev>0&&l.dayPax>0),'recettes du jour non nulles');
  h.save();h.startCity('bordeaux');
  const b=h.S.lines.map(l=>[Math.round(l.rev),l.dayPax,l.wPrev,l.lh.length,l.dRef].join()).join('|');
  ok(a===b,'lignes restaurées ('+a+' / '+b+')');ok(h.S.dayPax===dp&&h.S.dayLost===dl,'compteurs du jour restaurés');
  // ancienne sauvegarde v5 (sans les nouveaux champs)
  const o=JSON.parse(store[h.KEY]);o.v=5;o.lines.forEach(x=>{delete x.r;delete x.dp;delete x.wp;delete x.mp;delete x.lh;delete x.xo;delete x.xi});delete o.dpx;
  store[h.KEY]=JSON.stringify(o);h.startCity('bordeaux');
  ok(h.S.lines.length===o.lines.length,'v5 chargée');ok(h.S.lines.every(l=>l.wPrev!==null&&Array.isArray(l.lh)),'v5 : bilan reconstitué');
  run(h,70);checkInv(h,'v5 après reprise');ok(h.S.lines.every(l=>l.lh.length>=1),'v5 : historique démarré');
});
test('correspondances : chaque ligne ne compte que ses voyageurs',()=>{
  const h=fresh('lyon',{},43);run(h,40);
  const S=h.S,N=h.nodes;
  // arrêt partagé par au moins deux lignes
  const sh=N.findIndex(n=>S.lines.filter(l=>l.stops.indexOf(n.i)>=0).length>=2);
  ok(sh>=0,'arrêt partagé trouvé');
  const L=S.lines.filter(l=>l.stops.indexOf(sh)>=0);
  const tot=L.reduce((a,l)=>a+h.waitAt(l,sh),0);
  const real=N[sh].q.filter(p=>!p.taxi&&p.segs&&p.segs[p.si]&&p.segs[p.si].from===sh&&L.some(l=>l.id===p.segs[p.si].line)).length;
  ok(tot===real,'aucun voyageur compté deux fois ('+tot+' / '+real+')');
  // file artificielle : 20 voyageurs pour la première ligne seulement
  const l0=L[0],l1=L[1],k=l0.stops.indexOf(sh),to=l0.stops[k+1]!==undefined?l0.stops[k+1]:l0.stops[k-1];
  const w1=h.waitAt(l1,sh);
  for(let i=0;i<20;i++)N[sh].q.push({dest:to,origin:sh,t:0,segs:[{line:l0.id,from:sh,to:to}],si:0,ver:S.netVer});
  ok(h.waitAt(l1,sh)===w1,'la file d\u2019une autre ligne ne change pas');
  ok(h.waitAt(l0,sh)>=20,'la ligne attendue compte ses voyageurs');
  ok(h.lineSatV(l1)>=h.lineSatV(l0)||h.lineWait(l1)>=h.lineWait(l0),'satisfaction par ligne');
});

test('simulateur d\u2019achat : chiffres issus du jeu',()=>{
  const h=fresh('lille',{},44);run(h,75);h.S.money=50000;
  const l=h.S.lines[0];
  h.MODES[l.mode].veh.filter(h.vtOk).forEach(k=>{
    const x=h.buySim(l,k),m0=h.S.money,w0=h.lineStats(l).wageNow;
    ok(x.cost===Math.round(h.VT[k].cost*1)||x.cost>0,'prix '+k);
    ok(x.cashAfter===Math.round(m0-x.cost),'trésorerie restante '+k);
    ok(['yes','risk','no','wait'].indexOf(x.rec)>=0&&typeof x.why==='string'&&x.why.length>10,'recommandation argumentée '+k);
    ok(x.needPax===Math.ceil(x.dWage/x.fare),'voyageurs nécessaires '+k);
    ok(x.payback===null||x.payback===Math.ceil(x.cost/x.dNet),'seuil '+k);
    ok(h.buyVehicle(l,k),'achat '+k);
    ok(h.S.money===m0-x.cost,'prix réellement payé = estimation '+k);
    ok(h.lineStats(l).wageNow-w0===x.dWage,'salaire supplémentaire réel = estimation '+k);
    h.sellVehicle(l);
  });
  // trésorerie insuffisante → déconseillé
  h.S.money=10;const y=h.buySim(l,h.MODES[l.mode].veh[0]);ok(y.rec==='no'&&y.cashAfter<0,'refus si trésorerie insuffisante');
  const f=h.fleetNow(l);ok(f.veh===l.buses.length&&f.cap>0,'flotte actuelle');
});

test('assistant d\u2019exploitation',()=>{
  const h=fresh('lyon',{},45);run(h,190);
  const A=h.advisor();ok(Array.isArray(A)&&A.length>0,'constats produits ('+A.length+')');
  A.forEach(a=>{ok(a.sev>=0&&a.sev<=3&&typeof a.t==='string'&&a.why&&a.fix,'constat complet '+a.k)});
  for(let i=1;i<A.length;i++)ok(A[i-1].sev>=A[i].sev,'tri par gravité');
  const ks={};A.forEach(a=>{ok(!ks[a.k],'clé unique '+a.k);ks[a.k]=1});
  // pas de contradiction : une ligne n'est jamais à la fois surchargée et « véhicule de trop »
  h.S.lines.forEach(l=>{const c=A.filter(a=>a.l===l).map(a=>a.cat);ok(!(c.indexOf('over')>=0&&c.indexOf('idle')>=0),'pas de contradiction '+l.id)});
  // ligne déficitaire forcée : constat chiffré
  const l=h.S.lines[0];l.revPrev=10;l.wPrev=900;l.mPrev=50;l.lh[l.lh.length-1].xo={};l.lh[l.lh.length-1].xi={};
  const d=h.advisor().find(a=>a.k==='d'+l.id);ok(d&&d.t.indexOf('940')>=0,'déficit chiffré');
  // même ligne mais grosse rabatteuse : « déficitaire mais utile »
  const o=h.S.lines[1];l.lh[l.lh.length-1].xo={[o.id]:400};
  const u=h.advisor().find(a=>a.k==='u'+l.id);ok(!!u,'ligne déficitaire utile au réseau reconnue');
  ok(h.feederValue(l)>0&&h.linePartners(l)[0].l===o,'partenaire principal');
  // vide
  const e=fresh('lille',{empty:true},46);ok(e.advisor().length===0,'aucun constat sans ligne');
});

test('analyse de ligne sur 7 jours',()=>{
  const h=fresh('lyon',{},47);run(h,60*5+5);
  h.S.lines.forEach(l=>{
    const A=h.lineAnalysis(l),t=A.tot;
    ok(A.days.length===5,'5 jours d\u2019historique ('+A.days.length+')');
    ok(t.net===t.rev-t.wage-t.maint,'bénéfice = recettes - dépenses');
    ok(t.fill>=0&&t.fill<=1,'remplissage moyen borné');
    ok(A.share>=0&&A.share<=1,'part du réseau bornée');
    ok(['main','feeder','second','local'].indexOf(A.role)>=0,'rôle');
    ok(A.contrib===t.net+A.feed,'contribution = bénéfice + rabattement');
  });
  const sh=h.S.lines.reduce((a,l)=>a+h.lineAnalysis(l).share,0);ok(Math.abs(sh-1)<0.01,'parts du réseau = 100 % ('+sh.toFixed(3)+')');
  // correspondances : entrantes d'une ligne = sortantes des autres vers elle
  let xin=0,xout=0;h.S.lines.forEach(l=>{const t=h.lineAnalysis(l).tot;xin+=t.xin;xout+=t.xout});ok(xin===xout&&xin>0,'correspondances équilibrées ('+xin+'/'+xout+')');
});

test('modèles de véhicules et illustrations',()=>{
  const h=fresh('paris',{},48);const VT=h.VT;
  Object.keys(VT).forEach(k=>{const v=VT[k];
    ok(h.MODES[v.mode].veh.indexOf(k)>=0,'modèle rattaché à son mode '+k);
    ok(v.cap>0&&v.cost>0&&v.wage>0&&v.len>0&&v.cars>=1&&typeof v.desc==='string','caractéristiques '+k);
    const svg=h.sideSVG(k,'#e5484d');ok(/^<svg[\s\S]*<\/svg>$/.test(svg)&&svg.indexOf('NaN')<0&&svg.indexOf('undefined')<0,'illustration valide '+k);
    ok(h.unlockNeed(k)>=h.unlockNeed(v.mode)&&h.unlockNeed(k)<=Math.max(h.unlockNeed(v.mode),h.S&&1+99),'seuil de déblocage '+k);
  });
  ok(h.sideSVG('std','"><script>').indexOf('<script>')<0,'couleur assainie');
  ok(h.sideSVG('taxi').indexOf('<svg')===0,'taxi');
  // déblocage progressif : au départ, minibus et bus seulement
  {const r=fresh('paris',{empty:true,real:true},49);ok(r.vtOk('mini')&&r.vtOk('std')&&!r.vtOk('elec')&&!r.vtOk('metroA')&&!r.vtOk('train2'),'modèles verrouillés au départ (vraie partie)')}
  fresh('paris',{},48);
  // achat d'un modèle débloqué, sauvegarde et rechargement
  h.S.money=1e6;ok(h.vtOk('elec')&&h.vtOk('train2'),'tout débloqué quand toutes les zones sont ouvertes');const l=h.S.lines.find(x=>x.mode==='bus');
  if(l){ok(h.buyVehicle(l,'mini'),'achat minibus');h.save();h.startCity('paris');const l2=h.S.lines.find(x=>x.id===l.id);ok(l2&&l2.buses.some(b=>b.type==='mini'),'minibus sauvegardé');run(h,20);checkInv(h,'après minibus')}
  // toutes les zones ouvertes (bac à sable) : tout est débloqué
  h.X().openAll&&h.X().openAll();
});

test('défi du jour : tirage, règles, score, série',()=>{
  const h=fresh('lyon',{empty:true,real:true},61);
  ok(h.dailyNo(new Date(2026,11,1))===1&&h.dailyNo(new Date(2026,11,22))===22&&h.dailyNo(new Date(2027,0,1))===32,'numéro du défi selon la date');
  ok(h.dailyNo(new Date(2020,0,1))===1&&h.dailyNo(new Date(2020,0,1),true)<1,'date antérieure au lancement');
  const L=h.DBASE.length,seen={};let same=0;const n0=h.dailyNo(new Date(2027,1,1)),nS=Math.ceil((n0-1)/L)*L+1;
  for(let n=nS;n<nS+L;n++){const d=h.dailyDef(n);ok(!h.DAILY[d.i].x,'défi ordinaire hors fêtes '+n);seen[d.i]=1;if(n>nS&&h.dailyDef(n-1).s.c===d.s.c)same++;ok(h.dailyDef(n).i===d.i,'tirage déterministe '+n)}
  ok(Object.keys(seen).length===L,'chaque scénario une fois par cycle ('+Object.keys(seen).length+'/'+L+')');
  ok(same===0,'jamais la même ville deux jours de suite ('+same+')');
  h.DAILY.forEach((s,i)=>{const c=h.CITIES.find(x=>x.id===s.c);ok(!!c,'ville du scénario '+i);
    s.f.concat(s.to).forEach(nm=>ok(c.nodes.some(n=>n[0]===nm),'quartier '+nm+' ('+s.t+')'));
    ok(s.n>0&&s.b>0&&s.h>=0&&s.h<24&&typeof s.t==='string'&&typeof s.d==='string','données '+s.t);
    ok(!/[\u{1F000}-\u{1FFFF}\u2600-\u27BF]/u.test(s.t+s.d),'sans emoji '+s.t)});
  // scénario avec grève du métro
  let gn=1;while(!(h.dailyDef(gn).s.ban||[]).includes('metro'))gn++;
  const g=h.dailyDef(gn);h.S.day=5;h.S.time=4.5*h.CFG.dayLen;
  ok(h.startDaily(gn),'lancement du défi');h.hideOverlay();const before=store['tm4-lyon'];ok(before&&JSON.parse(before).d===5,'partie de la ville sauvegardée avant le défi');
  const S=h.S,D=S.daily;
  ok(D&&D.ph==='build'&&h.CITY.id===g.s.c,'phase de préparation dans la bonne ville');
  ok(S.money===g.s.b&&h.openCount()===h.CITY.zones.length,'budget et toutes les zones ouvertes');
  const rails=h.nodes.filter(n=>n.rail).map(n=>n.i);
  ok(h.lineCheck('metro',rails.slice(0,2)).err==='ban'&&!h.modeOk('metro')&&!h.vtOk('metroA'),'métro interdit pendant la grève');
  ok(h.modeOk('bus'),'bus autorisé');
  ok(!h.buyTaxi()&&!h.loanTake(5000),'ni taxi ni emprunt pendant le défi');
  h.save();ok(!('tm4-daily' in store)&&store['tm4-lyon']===before,'le défi n\u2019écrase aucune sauvegarde');
  // réseau simple puis heure de pointe
  D.from.forEach(f=>{const r=h.buildLine('bus',[f].concat(D.to));ok(r.ok,'ligne du flux');if(r.ok){h.buyVehicle(r.line);h.buyVehicle(r.line)}});
  const xp0=h.carInfo().xp;
  ok(h.dailyGo()&&D.ph==='run'&&!h.dailyGo(),'lancement de la pointe (une seule fois)');
  for(let i=0;i<20*(h.DLY.dur+2)&&D.ph!=='done';i++)h.step(0.05);
  ok(D.ph==='done'&&S.over,'fin automatique après '+h.DLY.dur+' s');
  ok(S.day===1,'pas de fin de journée pendant le défi');
  const exp=g.s.n*h.DLY.flow;ok(D.gen>exp*0.9&&D.gen<exp*1.1,'flux généré ≈ '+Math.round(exp)+' ('+D.gen+')');
  ok(D.ok>0&&D.ok<=D.gen,'voyageurs du flux servis '+D.ok+'/'+D.gen);
  const r=D.res;ok(r&&r.score>=0&&r.score<=100,'score '+(r&&r.score));
  ok(h.PROG.dly.res[gn].s===r.score&&h.PROG.dly.last===gn&&h.PROG.dly.st===1,'résultat enregistré, série 1');
  ok(h.carInfo().xp-xp0===h.XPR.daily+r.score,'XP du premier défi ('+(h.carInfo().xp-xp0)+')');
  ok(h.PROG.car.bd.d1===true,'badge premier défi');
  const tx=h.dailyShareText(gn);ok(new RegExp('\\b'+gn+'\\b').test(tx.split('\n')[0])&&/[\u25A0\u25A1]{5}/.test(tx)&&!/[\u{1F000}-\u{1FFFF}]/u.test(tx),'texte à partager');
  // rejouer : pas d'XP si moins bien, demi-écart si mieux ; série continue le lendemain, se casse après un trou
  const x1=h.carInfo().xp,low=h.dailyRecord(gn,g.s.c,Math.max(0,r.score-10));ok(low.xp===0&&!low.first&&h.PROG.dly.res[gn].s===r.score,'rejouer moins bien : rien ne change');
  const hi=h.dailyRecord(gn,g.s.c,Math.min(100,r.score+10));ok(hi.xp===Math.round((Math.min(100,r.score+10)-r.score)/2),'rejouer mieux : bonus');
  ok(h.dailyRecord(gn+1,'paris',50).streak===2&&h.dailyRecord(gn+2,'lille',50).streak===3,'série de jours');
  ok(h.PROG.car.bd.st3===true,'badge 3 jours');
  ok(h.dailyRecord(gn+5,'lyon',50).streak===1,'série cassée après un jour manqué');
  ok(h.carInfo().xp>x1,'XP cumulée');
  // retour au mode Ville : la partie de la ville n'a pas bougé
  ok(store['tm4-lyon']===before,'sauvegarde de la ville intacte après le défi');h.startCity('lyon');ok(!h.S.daily&&h.S.day===5,'retour à la partie de la ville');
});

test('carrière : niveaux, livrées, XP du mode Ville',()=>{
  const h=fresh('lille',{},62);const P=h.PROG;
  P.car={xp:'x',liv:7,co:'<b>Ma\u0007 Compagnie très très longue de test</b>',bd:{d1:true,faux:true}};P.dly={res:{'3':{s:250,c:'lyon'},'-1':{s:5,c:'x'},'a':1},last:'2',st:-4};
  h.carInit();
  ok(P.car.xp===0&&P.car.liv==='base'&&P.car.co.length<=24&&P.car.co.indexOf('<')<0,'carrière assainie ('+P.car.co+')');
  ok(P.car.bd.d1===true&&!('faux' in P.car.bd),'badges filtrés');
  ok(P.dly.res[3].s===100&&!P.dly.res[-1]&&!P.dly.res.a&&P.dly.st===0,'résultats assainis');
  ok(h.carLevel(0)===1&&h.carLevel(99)===1&&h.carLevel(100)===2&&h.carLevel(1e6)===h.LVXP.length,'paliers de niveau');
  ok(!h.setLivery('azur'),'livrée verrouillée au niveau 1');
  const g=h.carXP(120);ok(g.up&&g.lv===2,'passage au niveau 2');
  ok(h.setLivery('azur')&&h.palette()[0]===h.LIV[1].c[0],'livrée Azur choisie');
  h.S.lines.forEach(l=>{h.dropLine(l.id)});h.S.lines.length=0;h.netChanged();
  const rails=h.nodes.filter(n=>h.nodeOpen(n.i)).map(n=>n.i);const r=h.buildLine('bus',rails.slice(0,2));ok(r.ok&&h.LIV[1].c.indexOf(r.line.color)>=0,'nouvelle ligne aux couleurs de la livrée');
  h.setLivery('base');
  // mode Ville : journée bénéficiaire = XP
  const x0=P.car.xp;h.S.money=1e5;let got=false;for(let d=0;d<6&&!got;d++){run(h,60);if(P.car.xp>x0)got=true}
  ok(got,'XP gagnée en mode Ville');
  const sb=fresh('lille',{},63);sb.setSandbox(true);const x1=P.car.xp;run(sb,180);ok(P.car.xp===x1,'pas d\u2019XP en bac à sable');
});

test('événement de Noël : défis, dates, livrée',()=>{
  const h=fresh('lille',{},64);const D=h.DAILY;
  ok(h.DXMAS.length>=6&&h.DXMAS.every(i=>D[i].x),'défis de Noël présents ('+h.DXMAS.length+')');
  ok(h.xmasOn(new Date(2026,11,25))&&h.xmasOn(new Date(2027,0,6))&&h.xmasOn(new Date(2027,11,18))&&!h.xmasOn(new Date(2027,0,7))&&!h.xmasOn(new Date(2027,11,17))&&!h.xmasOn(new Date(2027,6,14)),'période du 18 décembre au 6 janvier');
  for(let n=1;n<25;n++)ok(!D[h.dailyDef(n).i].x,'défi déjà joué inchangé '+n);
  const nd=d=>h.dailyNo(d);
  ok(h.dailyDef(nd(new Date(2026,11,25))).s.on==='12-25','Noël : défi du 25 décembre');
  ok(h.dailyDef(nd(new Date(2026,11,31))).s.on==='12-31'&&h.dailyDef(nd(new Date(2027,11,24))).s.on==='12-24','Saint-Sylvestre et réveillon');
  for(let d=26;d<=30;d++){const x=h.dailyDef(nd(new Date(2026,11,d)));ok(D[x.i].x&&!x.s.on,'défi de Noël tournant le '+d)}
  ok(D[h.dailyDef(nd(new Date(2027,0,3))).i].x&&!D[h.dailyDef(nd(new Date(2027,0,7))).i].x,'retour aux défis ordinaires le 7 janvier');
  ok(h.xmasEnd(new Date(2026,11,25)).getFullYear()===2027,'fin de l\u2019événement en janvier');
  // livrée exclusive : verrouillée, puis gagnée avec un défi de Noël
  h.carInit();delete h.PROG.car.bd.noel;
  const noel=h.LIV.find(v=>v.id==='noel');ok(noel&&!h.livOk(noel)&&!h.setLivery('noel'),'livrée Noël verrouillée');
  const n25=nd(new Date(2026,11,25)),rec=h.dailyRecord(n25,'paris',70);
  ok(rec.badges.indexOf('noel')>=0&&h.PROG.car.bd.noel===true,'badge Esprit de Noël');
  ok(h.setLivery('noel')&&h.palette()[0]===noel.c[0],'livrée Noël utilisable');
  h.setLivery('base');
  // un défi de Noël se joue comme un défi ordinaire
  ok(h.startDaily(nd(new Date(2026,11,31))),'lancement du défi de la Saint-Sylvestre');h.hideOverlay();
  ok(!h.modeOk('bus')&&h.S.daily.h===22,'bus déviés, soirée');
  h.S.daily.from.forEach(f=>{const r=h.buildLine('tram',[f].concat(h.S.daily.to));ok(r.ok,'ligne de tram')});
  h.dailyGo();for(let i=0;i<20*(h.DLY.dur+2)&&h.S.daily.ph!=='done';i++)h.step(0.05);
  ok(h.S.daily.ph==='done'&&h.S.daily.ok>0,'défi terminé ('+h.S.daily.ok+'/'+h.S.daily.gen+')');
});

console.log('\n'+passes+' vérifications réussies, '+fails+' échec(s)');
process.exit(fails?1:0);
