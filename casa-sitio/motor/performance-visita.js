// V56: diagnóstico sem contar ociosidade como FPS. GPU somente em benchmark.
export function criarMedidorFrame(renderer,mostrar,pedir,emMovimento=()=>false){
 const gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
 let last=0,frames=[],cpu=[],idle=null,test=null,query=null,pending=[],lastText='';
 const say=s=>{if(s!==lastText){lastText=s;mostrar(s);}};
 function clearQueries(){if(query){try{gl.endQuery(ext.TIME_ELAPSED_EXT);}catch{}gl.deleteQuery(query);query=null;}for(const q of pending)gl.deleteQuery(q);pending=[];}
 function poll(){
  if(!ext)return;
  while(pending.length&&gl.getQueryParameter(pending[0],gl.QUERY_RESULT_AVAILABLE)){
   const q=pending.shift(),bad=gl.getParameter(ext.GPU_DISJOINT_EXT);
   if(!bad&&test)test.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);gl.deleteQuery(q);
   if(bad&&test){test.disjoint=true;test.gpu=[];}
  }
 }
 function start(){
  clearTimeout(idle);clearQueries();last=0;frames=[];cpu=[];test={start:0,prev:0,frames:[],cpu:[],gpu:[],disjoint:false};say('Benchmark: aquecendo GPU…');pedir();
 }
 function before(t){
  if(!test)return;
  if(!test.start)test.start=t;poll();
  if(ext&&!test.disjoint&&t-test.start>=600&&pending.length<4){query=gl.createQuery();if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);}
 }
 function after(t,ms,calls,moving){
  if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);pending.push(query);query=null;}
  if(test){
   if(t-test.start>=600){if(test.prev)test.frames.push(t-test.prev);test.prev=t;test.cpu.push(ms);}
   if(t-test.start<4600){pedir();return;}
   poll();const f=test.frames,mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0,p95=a=>{const q=[...a].sort((x,y)=>x-y);return q[Math.max(0,Math.ceil(q.length*.95)-1)]||0;};
   const fps=f.length?1000/mean(f):0,gpu=test.gpu.length&&!test.disjoint?mean(test.gpu).toFixed(1)+' ms GPU':'GPU n/d';
   say('Teste: '+fps.toFixed(1)+' FPS · p95 '+p95(f).toFixed(1)+' ms · CPU envio '+mean(test.cpu).toFixed(1)+' ms · '+gpu+' · '+calls+' draws');
   clearQueries();test=null;last=0;frames=[];cpu=[];return;
  }
  if(moving){if(last&&(t-last<250||emMovimento())){frames.push(t-last);cpu.push(ms);}else{frames=[];cpu=[];}last=t;if(frames.length>=12){const mean=frames.reduce((a,b)=>a+b,0)/frames.length;say(Math.round(1000/mean)+' FPS em movimento · '+(cpu.reduce((a,b)=>a+b,0)/cpu.length).toFixed(1)+' ms CPU envio · '+calls+' draws');frames=[];cpu=[];}}
  else{last=0;frames=[];cpu=[];}
  clearTimeout(idle);if(moving)idle=setTimeout(()=>{if(!test&&!emMovimento()){last=0;frames=[];cpu=[];say('Em repouso · renderização sob demanda');}},350);
 }
 function stop(){clearTimeout(idle);if(ext)clearQueries();test=null;last=0;frames=[];cpu=[];}
 return {start,before,after,stop,get running(){return !!test;},gpuSupported:!!ext};
}
// Cache persistente: conteúdo exato da geometria/emissores e versão do algoritmo.
// Nunca bloqueia a renderização; erro/privacidade/quota viram cache miss.
const DB='casa-sitio-luz-v56d',STORE='campos';let promise=null;
function db(){if(!promise)promise=new Promise((resolve,reject)=>{if(!globalThis.indexedDB)return reject(Error('IndexedDB indisponível'));const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>{r.result.createObjectStore(STORE,{keyPath:'key'}).createIndex('t','t');};r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('cache bloqueado'));});return promise;}
export async function chaveCampo(world,lights,full,reflected){if(!globalThis.crypto?.subtle)return null;const bytes=new TextEncoder().encode(JSON.stringify([DB,world,lights,full,reflected]));const hash=await crypto.subtle.digest('SHA-256',bytes);return Array.from(new Uint8Array(hash),x=>x.toString(16).padStart(2,'0')).join('');}
export async function lerCampo(key){if(!key)return null;try{const d=await db();return await new Promise((resolve,reject)=>{const r=d.transaction(STORE).objectStore(STORE).get(key);r.onsuccess=()=>resolve(r.result?.r||null);r.onerror=()=>reject(r.error);});}catch{return null;}}
export async function gravarCampo(key,r){if(!key||!r?.data||r.data.byteLength>2*1024*1024)return;try{const d=await db();await new Promise((resolve,reject)=>{const tx=d.transaction(STORE,'readwrite'),s=tx.objectStore(STORE);s.put({key,r,t:Date.now(),bytes:r.data.byteLength});const q=s.index('t').openKeyCursor(null,'prev');let count=0;q.onsuccess=()=>{const c=q.result;if(!c)return;if(++count>12)s.delete(c.primaryKey);c.continue();};tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}catch{}}
