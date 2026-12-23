const CACHE='dpls-v3';
const SHELL=['./','index.html','manifest.json','icon-192.png','icon-512.png','game.js'];
const LIBS=['https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging.js','https://fonts.googleapis.com/css2?family=Mukta:wght@400;600;700;800&display=swap'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>Promise.all([c.addAll(SHELL).catch(()=>{}),...LIBS.map(u=>fetch(u,{mode:'cors'}).then(r=>r.ok&&c.put(u,r)).catch(()=>{}))])))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
const timeout=(p,ms)=>new Promise((res,rej)=>{const t=setTimeout(()=>rej(new Error('timeout')),ms);p.then(v=>{clearTimeout(t);res(v)},x=>{clearTimeout(t);rej(x)})});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  // ॲपचे पान: आधी नेटवर्क (नवीन आवृत्ती), नेटवर्क नसल्यास फोनमधील प्रत
  if(r.mode==='navigate'&&u.origin===self.location.origin){
    const isApp=/\/(index\.html)?$/.test(u.pathname);
    e.respondWith(timeout(fetch(r),6000).then(res=>{if(res.ok&&isApp){const c=res.clone();caches.open(CACHE).then(x=>x.put('index.html',c))}return res}).catch(()=>caches.match('index.html').then(m=>m||caches.match('./'))));
    return;
  }
  // Firebase SDK, fonts, Google sign-in script: फोनमधील प्रत, मागे नवीन आणणे
  const lib=u.hostname==='www.gstatic.com'&&u.pathname.startsWith('/firebasejs/')||u.hostname==='fonts.googleapis.com'||u.hostname==='fonts.gstatic.com'||(u.hostname==='accounts.google.com'&&u.pathname==='/gsi/client');
  // गेमची फाइल: आधी नेटवर्क (नवीन बदल लगेच), नेटवर्क नसल्यास किंवा उशीर झाल्यास फोनमधील प्रत
  if(u.origin===self.location.origin&&/\/game\.js$/.test(u.pathname)){
    const key=u.origin+u.pathname;
    e.respondWith(caches.open(CACHE).then(c=>{
      const net=fetch(key,{cache:'no-cache'}).then(res=>{if(res.ok)c.put(key,res.clone());return res});
      const old=()=>c.match(key);
      return timeout(net,4000).then(res=>res.ok?res:old().then(m=>m||res)).catch(()=>old().then(m=>m||net));
    }));
    return;
  }
  const shell=u.origin===self.location.origin&&/\.(png|json|webmanifest)$/.test(u.pathname);
  if(lib||shell){
    e.respondWith(caches.open(CACHE).then(c=>c.match(r).then(m=>{const net=fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res}).catch(()=>m);return m||net})));
  }
});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(x){}
  const n=d.notification||{},data=d.data||{},link=data.link||(d.fcmOptions&&d.fcmOptions.link)||'/live-sports/';
  e.waitUntil(self.registration.showNotification(n.title||'Digambar Parab Live Sports',{body:n.body||'',icon:n.icon||'icon-192.png',badge:'icon-192.png',tag:n.tag||(data.mid?'m-'+data.mid:'dpls'),data:{link}}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const link=(e.notification.data&&e.notification.data.link)||'/live-sports/';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{
    for(const w of ws){if(w.url.includes('/live-sports/')&&'focus' in w){return w.focus()}}
    return self.clients.openWindow(link);
  }));
});
