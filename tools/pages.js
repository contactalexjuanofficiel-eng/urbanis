// Prépare la version GitHub Pages installable (PWA) à partir de dist/index.html :
//   node tools/pages.js <dossier de sortie>
// Écrit index.html (liens vers le manifeste et les icônes en fichiers + enregistrement du service worker),
// manifest.webmanifest, icônes PNG (192, 512, maskable, apple-touch-icon), sw.js et .nojekyll.
// Le jeu lui-même (dist/index.html) reste un fichier unique sans réseau : seul l'hébergement ajoute le hors-connexion.
const fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..');
const OUT=path.resolve(process.argv[2]||path.join(ROOT,'out/pages'));
fs.mkdirSync(OUT,{recursive:true});
let html=fs.readFileSync(path.join(ROOT,'dist/index.html'),'utf8');
const ver=(html.match(/Urbanis · v([\d.]+)/)||[])[1]||'1';
const hash=require('crypto').createHash('sha1').update(html).digest('hex').slice(0,8);

const ICON='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="#1f2933"/><path d="M12 46 26 30l10 8 16-18" fill="none" stroke="#e0a100" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="46" r="5.5" fill="#fff"/><circle cx="26" cy="30" r="5.5" fill="#2e86ab" stroke="#fff" stroke-width="2.5"/><circle cx="36" cy="38" r="5.5" fill="#17a398" stroke="#fff" stroke-width="2.5"/><circle cx="52" cy="20" r="5.5" fill="#fff"/></svg>';
// version « maskable » : fond plein, motif réduit dans la zone sûre (80 %)
const MASK='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#1f2933"/><g transform="translate(9.6 9.6) scale(.7)"><path d="M12 46 26 30l10 8 16-18" fill="none" stroke="#e0a100" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="46" r="5.5" fill="#fff"/><circle cx="26" cy="30" r="5.5" fill="#2e86ab" stroke="#fff" stroke-width="2.5"/><circle cx="36" cy="38" r="5.5" fill="#17a398" stroke="#fff" stroke-width="2.5"/><circle cx="52" cy="20" r="5.5" fill="#fff"/></g></svg>';

const manifest={name:'Urbanis · gestionnaire de transports',short_name:'Urbanis',description:'Construis le réseau de transports de villes françaises.',
  id:'./',start_url:'./',scope:'./',display:'standalone',orientation:'any',background_color:'#1b2321',theme_color:'#1b2321',lang:'fr',
  icons:[{src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
         {src:'icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]};

const sw=`// Urbanis ${ver} (${hash}) : met le jeu en cache pour jouer hors connexion
const C='urbanis-${hash}',F=['./','index.html','manifest.webmanifest','icon-192.png','icon-512.png','icon-maskable-512.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const nav=e.request.mode==='navigate';
  // page : réseau d'abord (mise à jour), cache si hors connexion ; fichiers : cache d'abord
  if(nav)e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put('index.html',cp));return r}).catch(()=>caches.match('index.html')));
  else e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));
});
`;

html=html.replace(/<link rel="manifest" href="[^"]*">/,'<link rel="manifest" href="manifest.webmanifest">')
  .replace(/<link rel="apple-touch-icon" href="[^"]*">/,'<link rel="apple-touch-icon" href="apple-touch-icon.png">');
if(!html.includes('manifest.webmanifest'))throw new Error('lien du manifeste introuvable');
html=html.replace('</body>','<script>try{if("serviceWorker"in navigator&&(location.protocol==="https:"||location.hostname==="localhost"))navigator.serviceWorker.register("sw.js").catch(function(){})}catch(e){}</script>\n</body>');

(async()=>{
  const {chromium}=require('playwright');
  const b=await chromium.launch();const p=await b.newPage();
  async function png(svg,size,file,round){
    await p.setViewportSize({width:size,height:size});
    await p.setContent('<html><body style="margin:0;background:transparent">'+svg.replace('<svg ','<svg width="'+size+'" height="'+size+'" ')+'</body></html>');
    await p.screenshot({path:path.join(OUT,file),omitBackground:!!round,clip:{x:0,y:0,width:size,height:size}});
  }
  await png(ICON,192,'icon-192.png',true);
  await png(ICON,512,'icon-512.png',true);
  await png(MASK,512,'icon-maskable-512.png',false);
  await png(MASK,180,'apple-touch-icon.png',false);
  await b.close();
  fs.writeFileSync(path.join(OUT,'index.html'),html);
  fs.writeFileSync(path.join(OUT,'manifest.webmanifest'),JSON.stringify(manifest,null,1));
  fs.writeFileSync(path.join(OUT,'sw.js'),sw);
  fs.writeFileSync(path.join(OUT,'.nojekyll'),'');
  console.log('pages prêtes dans',OUT,'· version',ver,'· cache',hash);
})();
