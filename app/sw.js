/* Shows reminders, also when Zatyshok is closed. The push itself is empty: the text is read here, on the phone. No caching. */
self.addEventListener("install",()=>self.skipWaiting());
self.addEventListener("activate",e=>e.waitUntil(self.clients.claim()));
function take(){return new Promise((ok,no)=>{
  const r=indexedDB.open("zatyshok-rem",1);r.onupgradeneeded=()=>r.result.createObjectStore("rem",{keyPath:"id"});r.onerror=()=>no(r.error);
  r.onsuccess=()=>{const db=r.result,tx=db.transaction("rem","readwrite"),st=tx.objectStore("rem"),g=st.getAll();let due=[],en=false;
    g.onsuccess=()=>{const n=Date.now();en=g.result.some(x=>x.id==="~lang"&&x.text==="en");const open=g.result.filter(x=>!x.shown);
      due=open.filter(x=>x.at<=n+9e4&&x.at>n-864e5);
      if(!due.length)due=open.filter(x=>x.at>n&&x.at<n+9e5).sort((a,b)=>a.at-b.at).slice(0,1); /* phone clock runs behind */
      due.forEach(x=>st.put({...x,shown:true}))};
    tx.oncomplete=()=>{db.close();ok({due,en})};tx.onerror=()=>no(tx.error)}})}
self.addEventListener("push",e=>e.waitUntil((async()=>{
  let due=[],en=false;try{({due,en}=await take())}catch(x){}
  const title="🔔 "+(en?"Reminder":"Нагадування"),o={icon:"../icon.png",renotify:true,requireInteraction:true,vibrate:[400,200,400,200,400]};
  if(!due.length)return self.registration.showNotification(title,{...o,body:en?"Open Zatyshok to see your tasks":"Відкрийте «Затишок», щоб побачити справи",tag:"zatyshok"});
  for(const x of due)await self.registration.showNotification(title,{...o,body:x.text,tag:x.id});
})()));
self.addEventListener("notificationclick",e=>{
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>l.length?l[0].focus():self.clients.openWindow("./")));
});
