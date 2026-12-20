#!/bin/bash
# usage: tools/bench.sh <ville> <largeur> <hauteur> <dpr> [static|zoom|pan] [flush]  -> ms/draw (flush = force la rastérisation logicielle à chaque frame)
D="$(cd "$(dirname "$0")/.." && pwd)"
CITY="${1:-paris}";W="${2:-390}";H="${3:-844}";DPR="${4:-3}";MODE="${5:-static}"
python3 - "$D" "$CITY" "$MODE" $6 <<'P'
import sys
d,city,mode=sys.argv[1:4];flush=len(sys.argv)>4
t=open(d+'/out/test.html',encoding='utf-8').read()
inj="""<script>window.addEventListener('load',function(){(function(){
var out=document.createElement('pre');out.id='bench';document.body.appendChild(out);
try{
var h=TM_SCENARIO('%s');var S=h.S,n=h.nodes;
for(var i=0;i<12;i++)h.addTaxi();
// plus de lignes
var a=n.map(function(){return[]});h.edges.forEach(function(e){a[e.a].push(e.b);a[e.b].push(e.a)});
function mk(mode,st,nv){var l={id:++S.lineSeq,mode:mode,color:['#e4572e','#2e86ab','#17a398','#8e5ea2','#e09f1f','#5f9e3d','#d6537a','#3f6fd1'][S.lineSeq%%8],stops:st,legs:[],buses:[],rev:0,revPrev:0,pax:0};h.buildLegs(l);for(var i=0;i<nv;i++)h.addVeh(l);S.lines.push(l);h.netChanged();return l}
var seed=3;function R(){seed=(seed*16807)%%2147483647;return seed/2147483647}
for(var q=0;q<4;q++){var s0=Math.floor(R()*n.length),st=[s0];for(var k=0;k<5;k++){var c=a[st[st.length-1]].filter(function(j){return st.indexOf(j)<0});if(!c.length)break;st.push(c[Math.floor(R()*c.length)])}if(st.length>1)mk(['bus','tram','bus','tram'][q],st,6)}
for(var i=0;i<400;i++)h.step(0.05);
n.forEach(function(x){for(var j=0;j<(x.i%%3?4:14);j++)x.q.push({dest:0,origin:x.i,t:0,segs:null,si:0,taxi:true})});
S.speed=0;S.sel=S.lines[1].id;
var nv=0;S.lines.forEach(function(l){nv+=l.buses.length});
var FL=%s,cx=document.getElementById('cv').getContext('2d');var EXP='@EXP@';var _di=CanvasRenderingContext2D.prototype.drawImage;if(EXP==='noblit')CanvasRenderingContext2D.prototype.drawImage=function(im){if(im.width>600)return;return _di.apply(this,arguments)};if(EXP==='nospr')CanvasRenderingContext2D.prototype.drawImage=function(im){if(im.width<=600)return;return _di.apply(this,arguments)};var DT=0,ARR=[];var P={};if(h.gfx){h.gfx.prof=P;h.gfx.guard=false}var N=150,t0=performance.now(),mode='%s';
for(var i=0;i<N;i++){if(mode==='zoom'){h.view.z=1+1.5*Math.abs(Math.sin(i/20));}if(mode==='pan'){h.view.px=Math.sin(i/15)*60;h.view.py=Math.cos(i/15)*60}h.step(0.016);var q0=performance.now();h.draw();if(FL)cx.getImageData(0,0,1,1);var dd=performance.now()-q0;DT+=dd;ARR.push(dd)}
var t1=performance.now();
for(var kk in P)P[kk]=(P[kk]/N).toFixed(2);out.textContent=JSON.stringify(P)+' BENCH lines='+S.lines.length+' veh='+nv+' taxis='+S.taxis.length+' nodes='+n.length+' ms/(step+draw)='+((t1-t0)/N).toFixed(2)+' ms/draw(avg)='+(DT/N).toFixed(2)+' median='+ARR.sort(function(a,b){return a-b})[N>>1].toFixed(2)+' p10='+ARR[N/10|0].toFixed(2);
}catch(e){out.textContent='ERR '+e+e.stack}
})()});</script></body>"""%(city,'true' if flush else 'false',mode)
import os
open(d+'/out/_bench.html','w',encoding='utf-8').write(t.replace('</body>',inj.replace('@EXP@',os.environ.get('EXP',''))))
P
timeout 120 google-chrome --headless=new --no-sandbox ${GPUFLAGS:---disable-gpu} --hide-scrollbars --force-device-scale-factor=$DPR --window-size=${W},${H} --dump-dom "file://$D/out/_bench.html" 2>/dev/null | grep -o "<pre id=\"bench\">.*</pre>"
