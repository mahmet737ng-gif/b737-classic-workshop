/* Unified cache: immutable images/fonts and content-revisioned JS/CSS only. */
'use strict';
importScripts('./performance/manifest.js');
try{importScripts('./performance/lossless/manifest.js');}catch{}
const LOSSLESS=typeof B737LosslessAssets==='object'?B737LosslessAssets:null;
let cachePromise;
const openCache=()=>cachePromise??=caches.open(CACHE).catch(()=>{cachePromise=null;return null;});
const PREFIX='b737-unified-perf-',CACHE=PREFIX+B737PerformanceAssets.version+'-'+(LOSSLESS?.version||'base')+'-7-pages-fast-cache';
const STARTUP_HASHES={"/b737-classic-workshop/panel-mosaic-lab/cockpit/assembly.json":"5ca89625b863e9f43ac4bba537e9d949fe967e64064443054216cbc12350509a","/b737-classic-workshop/panel-mosaic-lab/cockpit/boot-trace.js":"e378b6b8d29168c3c91490dd6242773d2f84737d008df242f9a844a41216a31b","/b737-classic-workshop/panel-mosaic-lab/cockpit/performance/boot-lamp-sources.json":"3e45340578798c51b9b6e6c0ac3e6aed536dc0f38dfcbd552565063829dd9947","/b737-classic-workshop/panel-mosaic-lab/cockpit/ecu-boot-01df26c4a6e8899d.js":"e34a22e72c05dcca35e7d891f1299b7381d193ff1140b4af39e2d966090757ce"};
const root=new URL('../../',self.location.href);
const immutable=new Set(Object.values(B737PerformanceAssets.images).flatMap(a=>a.levels.map(l=>new URL(l.url,root).pathname)));
for(const path of Object.values(B737PerformanceAssets.patches))immutable.add(new URL(path,root).pathname);
for(const item of Object.values(LOSSLESS?.images||{}))if(item.pixelIdentical&&item.url)immutable.add(new URL(item.url,root).pathname);
for(const name of ['BoeingCDU-Large.ttf','BoeingCDU-Small.ttf'])immutable.add(new URL('assets/fonts/boeing-cdu/'+name,root).pathname);
function revisioned(u){
 // Explicitly versioned JS/CSS is immutable for that version. Unversioned
 // code, HTML, JSON and URLs with timestamp cache-busters stay network-first.
 if(!/\.(?:js|css)$/.test(u.pathname))return false;
 // A 16-digit ghRelease is the actual content digest produced by the Pages publisher.
 // Do not mistake its 12-digit fallback release identifier for a content hash.
 if(/^[a-f0-9]{16}$/.test(u.searchParams.get('ghRelease')||''))return true;
 if(u.searchParams.has('ts'))return false;
 const version=u.searchParams.get('v')||'';
 return /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/.test(version);
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name);await self.clients.claim();})()));
// Content-verified, query-independent identity for the small set of static
// startup files declared by the Pages publisher. The same preload bytes can
// satisfy the later dynamic script without another network request.
const startupInflight=new Map();
function startupIdentity(req,u){
 const hash=typeof STARTUP_HASHES==='object'&&STARTUP_HASHES[u.pathname];
 if(!hash||req.mode==='navigate'||req.headers.has('range'))return null;
 if([...u.searchParams.keys()].some(k=>!['v','cb','ts','ghRelease'].includes(k)))return null;
 const explicit=u.searchParams.get('ghRelease');
 if(explicit&&explicit!==hash.slice(0,16))return null;
 const key=new URL(u.pathname,u.origin);
 key.searchParams.set('__unifiedDigest',hash);
 return {hash,key:key.href};
}
async function startupVerified(response,hash){
 if(!response?.ok)return false;
 try{
  const sum=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer());
  return Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('')===hash;
 }catch{return false;}
}
function startupFetch(req,identity){
 const {hash,key}=identity;
 if(startupInflight.has(key))return startupInflight.get(key).then(r=>r.clone());
 const task=(async()=>{
  const cache=await openCache();
  if(cache){
   try{
    const hit=await cache.match(key);
    if(hit)return hit;
    // Migrate a previously preloaded copy only if its actual bytes match
    // this release. Never trust an old URL or an old version label alone.
    const previous=await cache.match(req,{ignoreSearch:true});
    if(await startupVerified(previous,hash)){
     await cache.put(key,previous.clone()).catch(()=>{});
     return previous;
    }
   }catch{}
  }
  const reply=await fetch(req);
  if(cache&&await startupVerified(reply,hash)){
   await cache.put(key,reply.clone()).catch(()=>{});
  }
  return reply;
 })();
 startupInflight.set(key,task);
 task.then(()=>startupInflight.delete(key),()=>startupInflight.delete(key));
 return task.then(r=>r.clone());
}
self.addEventListener('fetch',event=>{
 const req=event.request,u=new URL(req.url);if(req.method!=='GET'||u.origin!==root.origin||!u.pathname.startsWith(root.pathname)||u.pathname.includes('/api/'))return;
 const identity=startupIdentity(req,u);
 if(identity){event.respondWith(startupFetch(req,identity));return;}
 // Never cache API calls, browser extensions, private sources or unrelated simulator routes.
 const asset=immutable.has(u.pathname)||revisioned(u),text=/\.(?:html|js|css|json)$/.test(u.pathname)&&!u.searchParams.has('ts')&&!u.pathname.includes('/api/');
 if(!asset&&!text&&req.mode!=='navigate')return;
 let update;
 const task=(async()=>{
  const match=async()=>{
   try{return await (await openCache())?.match(req);}catch{return undefined;}
  };
  const hit=asset?await match():null;
  if(hit)return hit;
  try{
   const reply=await fetch(req);
   if(reply.ok&&reply.type==='basic'){
    const copy=reply.clone();
    update=openCache().then(cache=>cache?.put(req,copy)).catch(()=>{});
    return reply;
   }
   return await match()||reply;
  }catch(error){const fallback=await match();if(fallback)return fallback;throw error;}
 })();
 event.respondWith(task);
 event.waitUntil(task.then(()=>update,()=>{}));
});

// Adopt only resources this client actually used, from HTTP cache only: no extra download.
self.addEventListener('message',event=>{
 if(event.origin!==root.origin||event.data?.type!=='b737:prime-used-textures'||!Array.isArray(event.data.urls))return;
 event.waitUntil((async()=>{let cache;try{cache=await caches.open(CACHE);}catch{return;}
  for(const url of [...new Set(event.data.urls)].slice(0,512)){try{const u=new URL(url);if(u.origin!==root.origin||!u.pathname.startsWith(root.pathname)||(!immutable.has(u.pathname)&&!revisioned(u)))continue;const req=new Request(u.href,{cache:'only-if-cached',mode:'same-origin'});if(await cache.match(req))continue;const reply=await fetch(req);if(reply.ok&&reply.type==='basic')await cache.put(req,reply);}catch{}}
 })());
});
