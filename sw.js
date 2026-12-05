self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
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
