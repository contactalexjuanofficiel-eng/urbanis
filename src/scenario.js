// Scénario de test injecté uniquement dans out/test.html : window.TM_SCENARIO(cityId, opts)
window.TM_SCENARIO=function(cityId,opts){
  opts=opts||{};
  var h=window.__TM_HOOK();h.startCity(cityId||'lyon');var S=h.S,n=h.nodes;
  h.hideOverlay();h.endTutorial();S.ovl=false;
  var a=n.map(function(){return[]});h.edges.forEach(function(e){a[e.a].push(e.b);a[e.b].push(e.a)});
  var colors=['#e4572e','#2e86ab','#17a398','#8e5ea2','#e09f1f','#5f9e3d'];
  function mk(mode,stops,nv){var l={id:++S.lineSeq,mode:mode,color:colors[S.lineSeq%colors.length],stops:stops,legs:[],buses:[],rev:0,revPrev:0,pax:0};h.buildLegs(l);for(var i=0;i<nv;i++)h.addVeh(l);S.lines.push(l);h.netChanged();return l}
  if(opts.empty){S.money=10000;return h}
  var st=[0];for(var k=0;k<5;k++){var nx=a[st[st.length-1]].filter(function(j){return st.indexOf(j)<0})[0];if(nx===undefined)break;st.push(nx)}
  mk('bus',st,4);
  var off=n.filter(function(x){return x.rail}).map(function(x){return x.i});
  if(off.length>=3)mk('metro',[off[0],off[1],off[2]],2);
  if(off.length>=5)mk('train',[off[1],off[3],off[4]],1);
  var st2=[st[2]];for(var k2=0;k2<4;k2++){var nx2=a[st2[st2.length-1]].filter(function(j){return st2.indexOf(j)<0&&st.indexOf(j)<0})[0];if(nx2===undefined)break;st2.push(nx2)}
  if(st2.length>1)mk('tram',st2,2);
  for(var i=0;i<4;i++)h.addTaxi();
  S.money=opts.money||40000;h.refreshUI();
  return h;
};
// États d'interface pour les captures : TM_UI('build'|'modes'|'lines'|'line'|'taxis'|'quartier'|'menu:bilan'|'menu:missions'|'menu:villes'|'menu:reglages'|'menu:aide'|'win'|'lose'|'daycard'|'tut'|'welcome')
window.TM_UI=function(st){
  var h=window.__TM_HOOK(),S=h.S,P=st.split(':');
  var tab=function(id){var b=document.querySelector('#tabs [data-tab='+id+']');b&&b.click()};
  switch(P[0]){
    case 'modes':tab('build');break;
    case 'build':tab('build');h.startBuild('bus');var s=S.lines[0]?S.lines[0].stops:[0,1,2];[0,1,2,3].forEach(function(i){if(h.nodes[i].x!==undefined&&S.build&&S.build.stops.indexOf(i)<0)S.build.stops.push(i)});h.refreshUI();break;
    case 'lines':tab('lines');break;
    case 'line':tab('lines');S.sel=S.lines[0].id;tab('lines');if(!document.querySelector('#sheet.open'))tab('lines');break;
    case 'taxis':tab('taxis');break;
    case 'quartier':var p=h.nodeScreen(+P[1]||0);h.tap(p.cx,p.cy);break;
    case 'menu':h.UI.menuTab=P[1]||'bilan';h.openMenu();break;
    case 'win':h.showWin(2,h.CITY.id==='lyon'?{name:'Marseille'}:null);break;
    case 'lose':h.showLose();break;
    case 'daycard':h.dayCard(3,5200,2100,true);break;
    case 'tut':h.startTutorial();break;
    case 'welcome':break;
  }
  return h;
};
