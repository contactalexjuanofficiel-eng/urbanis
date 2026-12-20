// Simulation sans navigateur. usage: node tools/sim.js [largeur hauteur]  (après python3 build.py)
// Charge out/test.html, expose window.__TM_HOOK(). Exemple d'utilisation : voir bas de fichier.
const fs=require('fs'),path=require('path');
const D=path.resolve(__dirname,'..');
const stub=()=>new Proxy(function(){},{get:(t,p)=>p==='parentElement'?stub():p==='getBoundingClientRect'?()=>({width:W_,height:H_,left:0,top:0}):p==='classList'?{add(){},remove(){},toggle(){}}:p==='style'?{}:p==='dataset'?{}:p==='getContext'?()=>stub():p==='appendChild'?()=>{}:()=>stub(),set:()=>true,apply:()=>stub()});
let W_=Number(process.argv[2]||400),H_=Number(process.argv[3]||800);
global.document={getElementById:()=>stub(),querySelector:()=>stub(),querySelectorAll:()=>[],createElement:()=>stub(),addEventListener(){},readyState:'complete',hidden:false,createTextNode:()=>stub()};
global.window={devicePixelRatio:1,addEventListener(){}};
const store={};global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}};
global.performance={now:()=>0};global.requestAnimationFrame=()=>{};
const html=fs.readFileSync(path.join(D,'out/test.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
scripts.forEach(s=>(0,eval)(s));   // eslint-disable-line
global.TM=window.__TM_HOOK();
if(require.main===module){
  const h=TM;
  for(const id of ['lille','bordeaux','lyon','marseille','paris']){
    window.TM_SCENARIO(id);
    const S=h.S;let t0=S.money;
    for(let i=0;i<60*8*20;i++)h.step(0.05);
    console.log(id,'jour',S.day,'Δargent',Math.round(S.money-t0),'pax',S.served,'perdus',S.lost,'sat',S.sat.toFixed(2));
  }
}
