(function(){
  // Simulation du contrat window.TM_X / TM_UPG de la sim (test uniquement, pas dans out/index.html)
  var zs=[
    {id:'z1',name:'Centre',open:true,nodes:[0,1,2],contract:{id:'c1',title:'Premiers pas',conds:[{label:'Ouvrir 1 ligne',pct:100}],pct:100,reward:{money:1500}}},
    {id:'z2',name:'Rive gauche',open:false,nodes:[3,4,5],contract:{id:'c2',title:'Relier le centre',conds:[{label:'Desservir 8 quartiers',pct:62},{label:'Satisfaction 70 %',pct:90},{label:'Gagner 20 000 €',pct:35}],pct:62,reward:{money:12000},unlocks:['metro']}},
    {id:'z3',name:'Périphérie nord',open:false,nodes:[6,7,8],contract:{id:'c3',title:'Réseau métropolitain',conds:[{label:'Avoir 3 lignes',pct:100},{label:'Couverture 60 %',pct:48}],pct:74,reward:{money:30000},unlocks:['train']}}
  ];
  var debt=20000,price=1;
  window.__zopen=function(id){zs.forEach(function(z){if(z.id===id)z.open=true})};
  window.TM_X={
    zones:{list:function(){return zs},openCount:function(){return zs.filter(function(z){return z.open}).length}},
    contracts:function(){return zs.filter(function(z){return !z.open}).map(function(z){return z.contract})},
    unlocked:function(m){return !((m==='metro'&&!zs[1].open)||(m==='train'&&!zs[2].open))},
    depots:{list:function(){return [{name:'Dépôt 1',used:50,cap:50,node:2}]},build:function(){return true},cap:function(){return 50},used:function(){return 50},cost:function(){return 25000}},
    loan:{take:function(n){debt+=n;return true},repay:function(n){debt-=n;return true},state:function(){return{debt:debt,max:50000-debt,rate:0.01}}},
    ticket:{get:function(){return price},set:function(m){price=m}},
    subsidy:function(){return {amount:3600,pct:40}},
    milestones:function(){return [{id:'a',name:'3 bus électriques',pct:0,reward:5000},{id:'b',name:'10 lignes en service',pct:80,reward:22500},{id:'c',name:'100 000 km parcourus',pct:62,reward:45000}]},
    coverage:function(){return {pct:60.7,byNode:{}}}
  };
  var lv=[0,1];
  window.TM_UPG=window.TM_UPG||{};
  window.TM_UPG.networkList=function(){return [
    {id:'n1',name:'Embarquement rapide',desc:'Les véhicules restent moins longtemps aux arrêts.',levels:[{label:'−15 %',cost:10000},{label:'−30 %',cost:25000}],level:lv[0]},
    {id:'n2',name:'Exploitation efficace',desc:'Carburant et entretien moins chers.',levels:[{label:'−10 %',cost:15000},{label:'−20 %',cost:40000}],level:lv[1]}]};
  window.TM_UPG.buyNetwork=function(id){var i=id==='n1'?0:1;lv[i]++;return true};
})();
