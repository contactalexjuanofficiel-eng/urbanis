// Équilibrage des défis du jour : joueurs simulés (réactif / basique / paresseux) sur chaque scénario. usage : python3 build.py && node tools/daily_bots.js [indice]
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
const store={};
const stub=()=>new Proxy(function(){},{get:(t,p)=>p==='parentElement'?stub():p==='getBoundingClientRect'?()=>({width:400,height:800,left:0,top:0}):p==='classList'?{add(){},remove(){},toggle(){},contains(){return false}}:p==='style'?{}:p==='dataset'?{}:p==='getContext'?()=>stub():p==='appendChild'?()=>{}:p==='querySelector'?()=>null:()=>stub(),set:()=>true,apply:()=>stub()});
global.document={getElementById:()=>stub(),querySelector:()=>stub(),querySelectorAll:()=>[],createElement:()=>stub(),addEventListener(){},readyState:'complete',hidden:false,createTextNode:()=>stub()};
global.window={devicePixelRatio:1,addEventListener(){}};
global.localStorage={getItem:k=>(k in store)?store[k]:null,setItem:(k,v)=>{store[k]=String(v)},removeItem:k=>{delete store[k]}};
global.performance={now:()=>0};global.requestAnimationFrame=()=>{};
const html=fs.readFileSync(path.join(ROOT,'out/test.html'),'utf8');
[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).forEach(s=>(0,eval)(s));
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const H=window.__TM_HOOK();
function nFor(idx){for(let n=1;n<400;n++)if(H.dailyDef(n).i===idx)return n}
function play(idx,strat,seed){
  Math.random=rng(seed||1);
  H.startDaily(nFor(idx));const S=H.S,D=S.daily,N=H.nodes;H.hideOverlay();
  const allowed=m=>H.modeOk(m);
  const dist=(a,b)=>Math.hypot(N[a].x-N[b].x,N[a].y-N[b].y);
  // lignes : chaque départ vers la destination la plus proche (ou toutes)
  const mk=(mode,stops)=>{const r=H.buildLine(mode,stops);return r.ok?r.line:null};
  const lines=[];
  if(strat==='lazy'){const l=mk('bus',[D.from[0],D.to[0]])||mk('tram',[D.from[0],D.to[0]]);if(l)lines.push(l)}
  else{
    D.from.forEach(f=>{
      const tos=D.to.slice().sort((a,b)=>dist(f,a)-dist(f,b));
      const stops=[f].concat((strat==='good'||strat==='smart')&&D.to.length>1?tos:[tos[0]]);
      let pref=strat==='good'?['tram','bus','metro']:['bus','tram'];
      for(const m of pref){if(!allowed(m))continue;const l=mk(m,stops);if(l){lines.push(l);break}}
    });
  }
  // dépense : véhicules tour à tour en gardant une réserve
  const keep=strat==='good'?0.15*D.budget:strat==='smart'?0.55*D.budget:0;let guard=0;
  while(lines.length&&guard++<200){let any=false;for(const l of lines){if(S.money-H.vcost(H.MODES[l.mode].first)<keep)continue;if(H.buyVehicle(l))any=true}if(!any)break}
  H.dailyGo();
  for(let i=0;i<H.DLY.dur*20+40&&S.daily.ph!=='done';i++){H.step(0.05);
    if(strat==='smart'&&i%60===0){ // réagit : renforce la ligne dont le départ a la plus longue file du flux
      let best=null,bw=12;lines.forEach(l=>{let w=0;l.stops.forEach(st=>N[st].q.forEach(p=>{if(p.ev)w++}));if(w>bw){bw=w;best=l}});
      if(best&&S.money-H.vcost(H.MODES[best.mode].first)>0.25*D.budget)H.buyVehicle(best);}}
  const r=S.daily.res||H.dailyScore();
  return {sc:r.score,fl:Math.round(r.flow*100),gen:r.gen,ok:r.ok,m:r.money,sat:Math.round(r.sat*100),lines:lines.map(l=>l.mode[0]+l.buses.length).join(',')};
}
const only=process.argv[2]?+process.argv[2]:-1;
H.DAILY.forEach((s,i)=>{if(only>=0&&i!==only)return;
  const g=play(i,'smart'),b=play(i,'basic'),z=play(i,'lazy');
  console.log(String(i).padStart(2),s.c.padEnd(9),s.t.slice(0,28).padEnd(28),'good',g.sc,'('+g.fl+'% '+g.ok+'/'+g.gen+' '+g.lines+' m'+g.m+')','basic',b.sc,'('+b.fl+'%)','lazy',z.sc,'('+z.fl+'%)');
});
