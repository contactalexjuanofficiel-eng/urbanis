// Bots d'équilibrage. usage : node tools/bots.js [villes,] [stratégies,] [graines]
//   QA_ROOT=/chemin/autre/projet node tools/bots.js   (pour comparer avec la base de départ)
// Chaque run : partie vide, un bot joue (décision toutes les 3 s de jeu), s'arrête à la victoire / faillite / jour max.
const fs=require('fs'),path=require('path');
const ROOT=process.env.QA_ROOT||path.resolve(__dirname,'..');
const MAXDAY=Number(process.env.MAXDAY||90);
const store={};
let W_=400,H_=800;
const stub=()=>new Proxy(function(){},{get:(t,p)=>p==='parentElement'?stub():p==='getBoundingClientRect'?()=>({width:W_,height:H_,left:0,top:0}):p==='classList'?{add(){},remove(){},toggle(){}}:p==='style'?{}:p==='dataset'?{}:p==='getContext'?()=>stub():p==='appendChild'?()=>{}:()=>stub(),set:()=>true,apply:()=>stub()});
global.document={getElementById:()=>stub(),querySelector:()=>stub(),querySelectorAll:()=>[],createElement:()=>stub(),addEventListener(){},readyState:'complete',hidden:false,createTextNode:()=>stub()};
global.window={devicePixelRatio:1,addEventListener(){}};
global.localStorage={getItem:k=>(k in store)?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.performance={now:()=>0};global.requestAnimationFrame=()=>{};
const html=fs.readFileSync(path.join(ROOT,'out/test.html'),'utf8');
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).forEach(s=>(0,eval)(s));
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function mkBot(h,cfg){
  const S=()=>h.S,N=h.nodes,M=h.MODES,VT=h.VT,TAXI=h.TAXI||{cost:1800,max:12};
  const adj=N.map(()=>[]);h.edges.forEach(e=>{adj[e.a].push(e.b);adj[e.b].push(e.a)});
  const w=N.map(n=>n.base*n.att);
  const pk=()=>{const a=N[0],b=N[1];return 1}; // placeholder
  const km=(a,b)=>Math.hypot(N[a].x-N[b].x,N[a].y-N[b].y);
  function lineCost(mode,n){return n*M[mode].stop+VT[M[mode].first].cost}
  const COL=['#e4572e','#2e86ab','#17a398','#e09f1f','#8e5ea2','#5f9e3d','#d6537a','#3f6fd1'];
  function mkLine(mode,stops){
    const s=S(),c=lineCost(mode,stops.length);
    if(s.money<c||s.lines.length>=8)return null;
    if(h.buildLine){const r=h.buildLine(mode,stops);if(r&&r.ok){(s.built=s.built||[]).push(mode[0]+'@'+s.day);return r.line}return null}
    const l={id:++s.lineSeq,mode,color:COL[s.lines.length%8],stops:stops.slice(),legs:[],buses:[],rev:0,revPrev:0,pax:0};
    h.buildLegs(l);h.addVeh(l);s.lines.push(l);s.money-=c;h.netChanged();return l;
  }
  const op=i=>{const x=h.X&&h.X();return !x||!x.nodeOpen||x.nodeOpen(i)};
  function linkPath(t){ // plus court chemin entre les deux lieux du contrat de ville, prolongé à 3 arrêts au moins
    if(!t)return null;const prev={},q=[t[0]];prev[t[0]]=-1;
    while(q.length){const u=q.shift();if(u===t[1])break;adj[u].forEach(j=>{if(!(j in prev)&&op(j)){prev[j]=u;q.push(j)}})}
    if(!(t[1] in prev))return t;const p=[];for(let u=t[1];u>=0;u=prev[u])p.unshift(u);
    if(p.length<3){const ex=adj[p[p.length-1]].find(j=>op(j)&&p.indexOf(j)<0);if(ex!==undefined)p.push(ex)}
    return p;
  }
  function servedSet(){const o={};S().lines.forEach(l=>l.stops.forEach(i=>o[i]=(o[i]||0)+1));return o}
  function bestPath(mode,k){
    const sv=servedSet(),has=S().lines.length>0;let best=null,bs=-1;
    function score(p){
      let sc=0,shared=0;
      p.forEach(i=>{if(sv[i]){shared++;sc+=w[i]*0.35}else sc+=w[i]});
      if(has&&shared===0)return -1;
      if(has&&shared===p.length)return -1;
      return sc*(has&&shared>=1?1.15:1)/(1+0.0*p.length);
    }
    function dfs(p){
      if(p.length===k){const sc=score(p);if(sc>bs){bs=sc;best=p.slice()}return}
      adj[p[p.length-1]].forEach(j=>{if(p.indexOf(j)<0&&op(j)){p.push(j);dfs(p);p.pop()}});
    }
    for(let i=0;i<N.length;i++)if(op(i))dfs([i]);
    return best?{stops:best,score:bs}:null;
  }
  function freePath(mode,k,railOnly){ // métro/train : liaison directe entre pôles forts
    const sv=servedSet();
    let cand=N.map((n,i)=>i).filter(i=>op(i)&&(!railOnly||N[i].rail)).sort((a,b)=>w[b]-w[a]).slice(0,railOnly?N.length:10);
    let best=null,bs=-1;
    const minSep=(mode==='train'?5:2.2)*N[0].x*0+ (mode==='train'?5:2.2); // km
    const pxKm=h.pxKm?h.pxKm():null;
    function comb(start,cur){
      if(cur.length===k){
        // ordre le long de l'axe principal
        let far=[0,1],fd=-1;for(let a=0;a<k;a++)for(let b=a+1;b<k;b++){const d=km(cur[a],cur[b]);if(d>fd){fd=d;far=[a,b]}}
        const A=N[cur[far[0]]],B=N[cur[far[1]]],dx=B.x-A.x,dy=B.y-A.y;
        const ord=cur.slice().sort((p,q)=>((N[p].x-A.x)*dx+(N[p].y-A.y)*dy)-((N[q].x-A.x)*dx+(N[q].y-A.y)*dy));
        let sc=0,shared=0,len=0;ord.forEach((i,ix)=>{if(sv[i]){shared++;sc+=w[i]*0.8}else sc+=w[i];if(ix)len+=km(ord[ix-1],i)});
        if(S().lines.length&&shared===0&&mode!=='train')sc*=0.6;
        sc*= (mode==='train'?Math.sqrt(len):1);
        if(sc>bs){bs=sc;best=ord}
        return;
      }
      for(let i=start;i<cand.length;i++){cur.push(cand[i]);comb(i+1,cur);cur.pop()}
    }
    comb(0,[]);return best?{stops:best,score:bs}:null;
  }
  function pressure(l){ // passagers en attente aux arrêts de la ligne / capacité
    let q=0;l.stops.forEach(i=>q+=N[i].q.length);
    let cap=0;l.buses.forEach(b=>cap+=VT[b.type].cap);
    return q/Math.max(1,cap);
  }
  function wages(){const s=S();let t=0;s.lines.forEach(l=>l.buses.forEach(b=>t+=Math.round(VT[b.type].wage*h.CITY.wage)));t+=s.taxis.length*Math.round(110*h.CITY.wage);return t}
  function addVehicle(l,pref){
    const s=S(),opts=M[l.mode].veh;let t=opts[0];
    if(l.mode==='bus'&&pref&&l.buses.length>=3)t='art';
    if(s.money<VT[t].cost)return false;
    s.money-=VT[t].cost;h.addVeh(l,t);return true;
  }
  function buyTaxi(){const s=S();if(s.taxis.length>=TAXI.max||s.money<TAXI.cost)return false;s.money-=TAXI.cost;h.addTaxi();return true}
  const st={t:0};
  const bot={
    tick(){
      const s=S();if(s.over||s.won)return;
      const res=cfg.reserve!==undefined?cfg.reserve:1.2;
      const keep=wages()*res+(cfg.floor||0);
      if(h.linkTargets&&!cfg.noRenew){const lt=linkPath(h.linkTargets());if(lt&&s.money>=c0cost(h,lt)+keep*0.5&&h.buildLine('bus',lt).ok)return}
      if(h.renewLine&&!cfg.noRenew)s.lines.forEach(l=>{if(h.wornN(l)&&s.money>keep*1.5)h.renewLine(l)});
      cfg.act(bot,{s,h,N,M,VT,w,keep,lineCost,mkLine,bestPath,freePath,pressure,addVehicle,buyTaxi,wages});
    },
    st
  };
  return bot;
}

// ---------- stratégies ----------
const STR={};
// joueur passif : une ligne de 4 arrêts, un bus, plus rien
STR.passif={noRenew:true,act(b,c){const s=c.s;if(!s.lines.length&&!b.st.done){const p=c.bestPath('bus',4);if(p&&c.mkLine('bus',p.stops))b.st.done=1}}};
// bus seul : lignes de bus puis véhicules, jusqu'à 6 lignes
function growBus(c,maxLines,k){
  const s=c.s;
  if(s.lines.length<maxLines&&s.money>=c.lineCost('bus',k)+c.keep){
    const p=c.bestPath('bus',k);if(p&&c.mkLine('bus',p.stops))return true;
  }
  let bl=null,bp=1.2;s.lines.forEach(l=>{const p=c.pressure(l);if(p>bp&&l.buses.length<8){bp=p;bl=l}});
  if(bl&&s.money>=VT_cost(c,bl)+c.keep){return c.addVehicle(bl,true)}
  return false;
}
function VT_cost(c,l){return c.VT[c.M[l.mode].veh[l.buses.length>=3&&l.mode==='bus'?1:0]].cost}
STR.bus={act(b,c){growBus(c,6,5)}};
STR.busTaxi={act(b,c){
  const s=c.s;
  if(s.lines.length>=2&&s.taxis.length<4&&s.money>1800+c.keep)c.buyTaxi();
  growBus(c,6,5);
}};
STR.taxi={act(b,c){const s=c.s;if(s.money>=1800+c.keep*0.5)c.buyTaxi()}};
// progression : bus -> tram -> métro -> train
function progress(c,opt){
  const s=c.s,h=c.h,modes={};s.lines.forEach(l=>modes[l.mode]=(modes[l.mode]||0)+1);
  const nm=m=>modes[m]||0;
  // 1. premières lignes de bus
  if(nm('bus')<(opt.busLines||3)&&s.money>=c.lineCost('bus',5)+c.keep){const p=c.bestPath('bus',5);if(p&&c.mkLine('bus',p.stops))return}
  // 2. tram
  if(opt.tram&&nm('tram')<opt.tram&&s.money>=c.lineCost('tram',4)+c.keep+(opt.tramBuf||0)){const p=c.bestPath('tram',4);if(p&&c.mkLine('tram',p.stops))return}
  // 3. métro
  if(opt.metro&&nm('metro')<opt.metro&&s.money>=c.lineCost('metro',4)+c.keep+(opt.metroBuf||0)){const p=c.freePath('metro',4,false);if(p&&c.mkLine('metro',p.stops))return}
  // 4. train
  if(opt.train&&nm('train')<opt.train&&s.money>=c.lineCost('train',3)+c.keep+(opt.trainBuf||0)){
    const p=c.freePath('train',3,true)||c.freePath('train',2,true);if(p&&c.mkLine('train',p.stops))return}
  if(opt.taxis&&s.lines.length>=2&&s.taxis.length<opt.taxis&&s.money>1800+c.keep){c.buyTaxi();return}
  // 5. véhicules sur les lignes les plus chargées
  let bl=null,bp=opt.press||1.2;s.lines.forEach(l=>{const p=c.pressure(l)/(l.mode==='bus'?1:0.8);if(p>bp&&l.buses.length<(l.mode==='bus'?7:6)){bp=p;bl=l}});
  if(bl){
    const t=c.M[bl.mode].veh[bl.mode==='bus'&&bl.buses.length>=3?1:0];
    if(s.money>=c.VT[t].cost+c.keep){s.money-=c.VT[t].cost;h.addVeh(bl,t);return}
  }
  if(s.lines.length<8&&s.money>c.lineCost('bus',5)+c.keep*1.5){const p=c.bestPath('bus',5);if(p)c.mkLine('bus',p.stops)}
}
STR.progres={act(b,c){progress(c,{busLines:3,tram:2,metro:2,train:1,taxis:2,tramBuf:1000,metroBuf:3000,trainBuf:6000})}};
STR.metroTrain={act(b,c){progress(c,{busLines:2,tram:0,metro:2,train:1,taxis:0,metroBuf:2000,trainBuf:4000})}};
STR.tram={act(b,c){progress(c,{busLines:2,tram:3,metro:0,train:0,taxis:2,tramBuf:500})}};
// joueur « malin » : investit tôt dans les modes lourds sur les gros axes, taxis pour combler
STR.malin={act(b,c){progress(c,{busLines:2,tram:2,metro:2,train:1,taxis:3,tramBuf:0,metroBuf:1500,trainBuf:3000,press:0.9})}};
// joueur moyen : bus + un tram plus tard
STR.moyen={act(b,c){progress(c,{busLines:3,tram:1,metro:0,train:0,taxis:1,tramBuf:4000,press:1.8})}};

function c0cost(h,st){return st.length*300+2500}
function run(strategy,city,seed,maxDay){
  {const o=window.__TM_HOOK().S;if(o)o.over=true}
  Object.keys(store).forEach(k=>delete store[k]);
  Math.random=rng(seed*7919+13);
  const h=window.TM_SCENARIO(city,{empty:true,real:!!process.env.REAL});
  if(process.env.GOALX){h.CITY.goal=h.CITIES.filter(c=>c.id===city)[0]._g0||(h.CITIES.filter(c=>c.id===city)[0]._g0=h.CITY.goal);h.CITY.goal=h.CITY.goal*Number(process.env.GOALX)}
  const cfg=STR[strategy],bot=mkBot(h,cfg);
  let acc=0,days=[],lastDay=1;
  while(!h.S.won&&!h.S.over&&h.S.day<=maxDay){
    h.step(0.05);acc+=0.05;
    if(acc>=3){acc=0;bot.tick()}
    if(h.S.day!==lastDay){lastDay=h.S.day;days.push(Math.round(h.S.money))}
  }
  const S=h.S;
  return {cdone:S.cdone,zopen:Object.keys(S.zopen||{}).filter(k=>S.zopen[k]).length,cov:Math.round(h.coverage().pct),strategy,city,seed,day:S.day,won:S.won,over:S.over,money:Math.round(S.money),served:S.served,lost:S.lost,sat:+S.sat.toFixed(2),lines:S.lines.map(l=>l.mode[0]+l.buses.length).join(',')+' '+(S.built||[]).join(' '),taxis:S.taxis.length,taxiRev:Math.round(S.taxiRev||0),days};
}
// joueur « expert » : retour sur investissement estimé, épargne pour les modes lourds quand le réseau de bus est mûr
function expertAct(opt){return {act(b,c){
  const s=c.s,h=c.h,g=h.CITY.goal;
  const last=(s.lastRev-s.lastWage)||300;
  const daysLeft=Math.max(1,(g-s.money)/Math.max(300,last));
  const nm=m=>s.lines.filter(l=>l.mode===m).length;
  const unserved=c.N.filter(n=>!s.lines.some(l=>l.stops.indexOf(n.i)>=0)).length;
  const K=c.keep;
  const cost={tram:c.lineCost('tram',4)+1500,metro:c.lineCost('metro',4)+2000,train:c.lineCost('train',3)+3000};
  // prochain objectif lourd
  let target=b.st.target||null;
  const want=(m,n,pay)=>opt[m]&&nm(m)<n&&s.lines.length>=opt.lines&&daysLeft>pay;
  if(target&&(nm(target)>=opt[target]||daysLeft<opt['pay'+target[0].toUpperCase()+target.slice(1)]*0.6))target=null;
  if(!target){
    if(want('tram',opt.tram,opt.payTram))target='tram';
    else if(want('metro',opt.metro,opt.payMetro)&&c.N.length>=18)target='metro';
    else if(want('train',opt.train,opt.payTrain))target='train';
  }
  b.st.target=target;
  const urgent=(l)=>c.pressure(l)>1.6;
  const wantLine=s.lines.length<(opt.maxBus||6)&&unserved>=2&&daysLeft>9&&!(target&&s.lines.length>=opt.lines);
  // 1. lignes de bus
  if(s.lines.length<2||(unserved>=2&&daysLeft>9&&s.lines.length<(opt.maxBus||6)&&!(target&&s.lines.length>=opt.lines))){
    if(s.money>=c.lineCost('bus',5)+K){const p=c.bestPath('bus',5);if(p&&c.mkLine('bus',p.stops))return}
  }
  // 2. véhicules rentables (urgents même si on épargne)
  let bl=null,bsc=0;s.lines.forEach(l=>{
    const nv=l.buses.length;if(nv>=(l.mode==='bus'?7:5))return;
    const pr=c.pressure(l);const perVeh=l.revPrev/nv;const wg=Math.round(c.VT[l.buses[0].type].wage*h.CITY.wage);
    if((target||wantLine)&&!urgent(l))return;
    if(pr>0.9&&(perVeh>1.7*wg||(s.day<=4&&l.revPrev===0&&pr>1.3))){const sc=pr*perVeh;if(sc>bsc){bsc=sc;bl=l}}
  });
  if(bl&&daysLeft>6){const t=c.M[bl.mode].veh[bl.mode==='bus'&&bl.buses.length>=3?1:0];if(s.money>=c.VT[t].cost+K){s.money-=c.VT[t].cost;h.addVeh(bl,t);return}}
  // 3. taxis
  if(opt.taxis&&unserved>=3&&s.taxis.length<opt.taxis&&s.money>1800+K&&daysLeft>10){c.buyTaxi();return}
  // 4. mode lourd
  if(target==='tram'&&s.money>=cost.tram+K){const p=c.bestPath('tram',4);if(p&&c.mkLine('tram',p.stops))return}
  if(target==='metro'&&s.money>=cost.metro+K){const p=c.freePath('metro',4,false);if(p&&c.mkLine('metro',p.stops))return}
  if(target==='train'&&s.money>=cost.train+K){const p=c.freePath('train',3,true)||c.freePath('train',2,true);if(p&&c.mkLine('train',p.stops))return}
  // 5. bus supplémentaire si rien d'autre et argent abondant
}}}
STR.expert=expertAct({lines:3,tram:0,metro:0,train:0,taxis:2});            // bus + taxis, sans mode lourd
STR.expertT=expertAct({lines:3,tram:2,metro:0,train:0,taxis:2,payTram:10});
STR.expertM=expertAct({lines:4,tram:1,metro:2,train:0,taxis:2,payTram:18,payMetro:22});
STR.expertR=expertAct({lines:4,tram:1,metro:2,train:1,taxis:2,payTram:10,payMetro:12,payTrain:18});
// joueur « casuel » : ne regarde le jeu qu'une fois par jour, 3 lignes de bus, quelques véhicules, jamais de mode lourd
STR.casuel={reserve:2.5,act(b,c){
  b.st.n=(b.st.n||0)+1;if(b.st.n%20!==1)return;
  const s=c.s;
  if(s.lines.length<3&&s.money>=c.lineCost('bus',4)+c.keep){const p=c.bestPath('bus',4);if(p&&c.mkLine('bus',p.stops))return}
  let bl=null,bp=1.6;s.lines.forEach(l=>{const p=c.pressure(l);if(p>bp&&l.buses.length<4){bp=p;bl=l}});
  if(bl&&s.money>=2500+c.keep)c.addVehicle(bl,false);
}};
module.exports={run,STR};
if(process.env.CURVE&&require.main===module){const CS=(process.argv[2]||'lille,bordeaux,lyon,marseille,paris').split(','),SS=(process.argv[3]||'expert').split(','),N=+process.argv[4]||3;
  CS.forEach(c=>SS.forEach(sn=>{const cur=[];for(let sd=1;sd<=N;sd++){const r=run(sn,c,sd,+process.env.MAXDAY||45);r.days.forEach((m,i)=>{(cur[i]=cur[i]||[]).push(m)})}
    console.log(c.padEnd(10),sn.padEnd(8),[8,10,12,14,16,18,20,22,24,26,28,30,34,38,42,46].map(d=>d+':'+(cur[d-1]?Math.round(cur[d-1].reduce((a,x)=>a+x,0)/cur[d-1].length/1000)+'k':'-')).join(' '))}));process.exit(0)}
if(require.main===module){
  const CITIES=(process.argv[2]||'lille,bordeaux,lyon,marseille,paris').split(',');
  const STRS=(process.argv[3]||Object.keys(STR).join(',')).split(',');
  const SEEDS=Number(process.argv[4]||3);
  const verbose=!!process.env.V;
  const out={};
  console.log('strat'.padEnd(10)+CITIES.map(c=>c.padStart(12)).join(''));
  STRS.forEach(sn=>{
    let row=sn.padEnd(10);
    CITIES.forEach(c=>{
      const rs=[];for(let sd=1;sd<=SEEDS;sd++)rs.push(run(sn,c,sd,MAXDAY));
      const wins=rs.filter(r=>r.won),avg=wins.length?wins.reduce((a,r)=>a+r.day,0)/wins.length:0;
      const bk=rs.filter(r=>r.over).length;
      row+=((wins.length?avg.toFixed(1):'-')+(wins.length<SEEDS?'('+wins.length+'/'+SEEDS+(bk?' F'+bk:'')+')':'')).padStart(12);
      if(verbose)rs.forEach(r=>console.log('  ',JSON.stringify(Object.assign({},r,{days:r.days.slice(0,40)}))));
    });
    console.log(row);
  });
}
