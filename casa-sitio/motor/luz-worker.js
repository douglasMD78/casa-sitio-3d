// V56c: iluminação estática em cm. Atlas SH com validade explícita por sonda.
import {evaluate,segmentBox,sampleZone} from './decisao-luz.js?v=55';
import {sampleDirect,VISUAL_LUX_SCALE} from './luz-nucleo.js?v=55';
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],delta=(a,b)=>a.map((x,i)=>x-b[i]),limit=(x,a,b)=>Math.min(b,Math.max(a,x));
const basis=([x,y,z])=>[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];
const inBox=(p,b)=>p.every((x,i)=>x>b[2*i]+.05&&x<b[2*i+1]-.05);
function tree(bs){if(!bs.length)return null;const b=[Infinity,-Infinity,Infinity,-Infinity,Infinity,-Infinity];for(const q of bs)for(let i=0;i<3;i++){b[2*i]=Math.min(b[2*i],q[2*i]);b[2*i+1]=Math.max(b[2*i+1],q[2*i+1]);}if(bs.length<=8)return {b,bs};let k=0;for(let i=1;i<3;i++)if(b[2*i+1]-b[2*i]>b[2*k+1]-b[2*k])k=i;bs.sort((a,b)=>a[2*k]+a[2*k+1]-b[2*k]-b[2*k+1]);const n=bs.length>>1;return {b,l:tree(bs.slice(0,n)),r:tree(bs.slice(n))};}
function hit(t,p,d){return !!t&&segmentBox(p,d,t.b)&&(t.bs?t.bs.some(b=>segmentBox(p,d,b)):hit(t.l,p,d)||hit(t.r,p,d));}
function transport(w){
 const boxes=[...w.walls,...w.furniture],accel=tree(boxes.slice()),patches=[];
 function tr(p,d){if(hit(accel,p,d))return 0;let t=1;for(const g of w.glass){if(Math.abs(d[g.axis])<1e-8)continue;const u=(g.plane-p[g.axis])/d[g.axis];if(u<=.0001||u>=.9999)continue;const h=p[1]+u*d[1],v=p[g.along]+u*d[g.along];if(h>g.y0&&h<g.y1&&v>g.u0&&v<g.u1)t*=g.tr;}return t;}
 function add(a,b,u0,u1,v0,v1,k,plane,n,rho,wall=false){const nu=Math.max(1,Math.ceil((u1-u0)/w.patchStep)),nv=Math.max(1,Math.ceil((v1-v0)/w.patchStep)),du=(u1-u0)/nu,dv=(v1-v0)/nv;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const p=[0,0,0];p[k]=plane;p[a]=u0+(i+.5)*du;p[b]=v0+(j+.5)*dv;if(boxes.some(b=>inBox(p,b)))continue;if(wall&&!w.walls.some(b=>inBox(p.map((v,k)=>v-n[k]*2),b)))continue;patches.push({p,n,area:du*dv/10000,rho});}}
 for(const s of w.rooms){const {x0,x1,z0,z1,h}=s;add(0,2,x0,x1,z0,z1,1,.4,[0,1,0],.45);add(0,2,x0,x1,z0,z1,1,h-.4,[0,-1,0],.82);add(2,1,z0,z1,0,h,0,x0+.4,[1,0,0],.72,true);add(2,1,z0,z1,0,h,0,x1-.4,[-1,0,0],.72,true);add(0,1,x0,x1,0,h,2,z0+.4,[0,0,1],.72,true);add(0,1,x0,x1,0,h,2,z1-.4,[0,0,-1],.72,true);}
 for(const b of w.furniture){add(0,2,b[0],b[1],b[4],b[5],1,b[3]+.4,[0,1,0],.55);if(b[2]>2)add(0,2,b[0],b[1],b[4],b[5],1,b[2]-.4,[0,-1,0],.55);add(2,1,b[4],b[5],b[2],b[3],0,b[0]-.4,[-1,0,0],.55);add(2,1,b[4],b[5],b[2],b[3],0,b[1]+.4,[1,0,0],.55);add(0,1,b[0],b[1],b[2],b[3],2,b[4]-.4,[0,0,-1],.55);add(0,1,b[0],b[1],b[2],b[3],2,b[5]+.4,[0,0,1],.55);}
 const links=patches.map((a,i)=>{const row=[];let sum=0;for(let j=0;j<patches.length;j++){if(i===j)continue;const b=patches[j],d=delta(b.p,a.p),r=Math.hypot(...d);if(r<5)continue;const u=dot(a.n,d)/r,v=-dot(b.n,d)/r;if(u<=0||v<=0)continue;const f=Math.min(.8,u*v*b.area/(Math.PI*(r/100)**2))*tr(a.p,d);if(f>.00001){row.push(j,f);sum+=f;}}if(sum>1)for(let k=1;k<row.length;k+=2)row[k]/=sum;return row;});
 return {boxes,patches,links,tr,probeRows:new Map(),probeBytes:0,probeHits:0,probeMisses:0,initialLight:new Map()};
}
function directAt(p,l,tr){return sampleDirect(p,l,tr);}
// O primeiro rebatimento é linear por emissor. Cache em precisão dupla.
function initial(t,l){
 const key=JSON.stringify([l.pos||l.p,l.spot,l.dir,l.cd,l.outer,l.inner,l.lm,l.angle,l.rgb]);
 if(t.initialLight.has(key))return t.initialLight.get(key);
 const v=new Float64Array(t.patches.length*3);
 for(let i=0;i<t.patches.length;i++){const s=t.patches[i],a=directAt(s.p,l,t.tr);if(!a)continue;const e=Math.max(0,dot(s.n,a.u))*a.e*s.rho;for(let c=0;c<3;c++)v[i*3+c]=e*l.rgb[c];}
 t.initialLight.set(key,v);while(t.initialLight.size>80)t.initialLight.delete(t.initialLight.keys().next().value);
 return v;
}
function solve(t,lights,bounces){
 const {patches,links}=t,n=patches.length;let exit=new Float64Array(n*3),total=new Float64Array(n*3);
 for(const l of lights){const v=initial(t,l);for(let i=0;i<v.length;i++)exit[i]+=v[i];}total.set(exit);
 for(let k=1;k<bounces;k++){const next=new Float64Array(n*3);for(let i=0;i<n;i++){const row=links[i];for(let j=0;j<row.length;j+=2)for(let c=0;c<3;c++)next[3*i+c]+=exit[3*row[j]+c]*row[j+1]*patches[i].rho;}for(let i=0;i<next.length;i++)total[i]+=next[i];exit=next;}return total;
}
// Visibilidade e coeficientes SH dependem da geometria, não dos interruptores.
// Limite de 24 MiB; linhas excedentes são calculadas normalmente (mesma resolução).
function probeRow(t,p){
 const key=p.join(',');if(t.probeRows.has(key)){t.probeHits++;return t.probeRows.get(key);}t.probeMisses++;
 const row=[];let solid=0;for(let i=0;i<t.patches.length;i++){const s=t.patches[i],d=delta(s.p,p),r=Math.hypot(...d);if(r<5)continue;const u=d.map(v=>v/r),cos=-dot(u,s.n);if(cos<=0)continue;const f=t.tr(p,d);if(!f)continue;const omega=Math.min(2*Math.PI,cos*s.area/(r/100)**2),b=basis(u);solid+=omega;row.push(i,...b.map(x=>x*omega*f/Math.PI));}
 const scale=Math.min(1,4*Math.PI/Math.max(solid,1e-12));for(let i=0;i<row.length;i+=10)for(let k=1;k<10;k++)row[i+k]*=scale;
 const packed=new Float32Array(row);if(t.probeBytes+packed.byteLength<=24*1024*1024){t.probeRows.set(key,packed);t.probeBytes+=packed.byteLength;}return packed;
}
function probe(t,total,p,lights,full,reflected){
 const out=new Float64Array(27);
 if(reflected){const row=probeRow(t,p);for(let i=0;i<row.length;i+=10){const j=row[i]*3;for(let k=0;k<9;k++){const weight=row[i+1+k];for(let c=0;c<3;c++)out[k*3+c]+=total[j+c]*weight;}}}
 // Janela por banda na componente direta: preserva l0 e reduz lobos negativos.
 if(full)for(const l of lights){const a=directAt(p,l,t.tr);if(!a)continue;const b=basis(a.u);for(let k=0;k<9;k++){const band=k===0?1:k<4?.75:.5;for(let c=0;c<3;c++)out[k*3+c]+=a.e*l.rgb[c]*b[k]*band;}}return out;
}
function half(v){if(!Number.isFinite(v))return 0;const s=v<0?32768:0,x=Math.min(65504,Math.abs(v));if(x<2**-14)return s+Math.round(x/2**-24);let e=Math.floor(Math.log2(x)),m=Math.round((x/2**e-1)*1024);if(m===1024){m=0;e++;}return s+((e+15)<<10)+m;}
// Relocação local: preserva paredes e não copia iluminação de outro cômodo.
export function relocateProbe(p,room,step,walls,furniture){
 if(!room||walls.some(b=>inBox(p,b)))return null;
 const occupied=furniture.filter(b=>inBox(p,b));if(!occupied.length)return p;
 const offsets=[[],[],[]];
 for(const b of occupied)for(let k=0;k<3;k++)for(const side of [0,1]){
  const v=b[2*k+side]+(side?1:-1)*.6;if(Math.abs(v-p[k])<step[k]*.49)offsets[k].push(v);
 }
 const candidates=[];for(const x of [p[0],...new Set(offsets[0])])for(const y of [p[1],...new Set(offsets[1])])for(const z of [p[2],...new Set(offsets[2])])if(x!==p[0]||y!==p[1]||z!==p[2])candidates.push([x,y,z]);
 candidates.sort((a,b)=>Math.hypot(...delta(a,p))-Math.hypot(...delta(b,p)));
 for(const q of candidates)if(q[0]>room.x0+.1&&q[0]<room.x1-.1&&q[1]>.1&&q[1]<room.h-.1&&q[2]>room.z0+.1&&q[2]<room.z1-.1&&!walls.some(b=>inBox(q,b))&&!furniture.some(b=>inBox(q,b)))return q;
 return null;
}
let cache=null,transportBuilds=0;
export function bake(w,lights,{full=false,reflected=true,spacing=55,bounces=3}={}){const start=Date.now(),key=JSON.stringify(w);if(!cache||cache.key!==key){cache={key,t:transport(w)};transportBuilds++;}const t=cache.t,hitsAntes=t.probeHits,missAntes=t.probeMisses,total=reflected?solve(t,lights,bounces):new Float64Array(t.patches.length*3),b=w.bounds,nx=Math.ceil((b[3]-b[0])/spacing),ny=Math.ceil((b[4]-b[1])/spacing),nz=Math.ceil((b[5]-b[2])/spacing),pad=nz+2,depth=7*pad,data=new Uint16Array(nx*ny*depth*4),idx=(x,y,z,c)=>4*(x+nx*(y+ny*z))+c;
 let filled=0,relocated=0;const step=[(b[3]-b[0])/nx,(b[4]-b[1])/ny,(b[5]-b[2])/nz];for(let z=0;z<nz;z++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){const p=[b[0]+(x+.5)*step[0],b[1]+(y+.5)*step[1],b[2]+(z+.5)*step[2]],room=w.rooms.find(s=>p[0]>=s.x0&&p[0]<=s.x1&&p[2]>=s.z0&&p[2]<=s.z1&&p[1]<=s.h);const q=relocateProbe(p,room,step,w.walls,w.furniture);if(!q)continue;if(q!==p)relocated++;const sh=probe(t,total,q,lights,full,reflected);filled++;for(let k=0;k<27;k++)data[idx(x,y,Math.floor(k/4)*pad+z+1,k%4)]=half(sh[k]/VISUAL_LUX_SCALE);
 // Canal 28: validade geométrica, não intensidade. Sonda escura válida vale 1.
 data[idx(x,y,6*pad+z+1,3)]=half(1);}
 for(let k=0;k<7;k++)for(let y=0;y<ny;y++)for(let x=0;x<nx;x++)for(let c=0;c<4;c++){data[idx(x,y,k*pad,c)]=data[idx(x,y,k*pad+1,c)];data[idx(x,y,k*pad+nz+1,c)]=data[idx(x,y,k*pad+nz,c)];}return {data,nx,ny,nz,depth,bounds:b,filled,relocated,patches:t.patches.length,transportBuilds,probeHits:t.probeHits-hitsAntes,probeMisses:t.probeMisses-missAntes,probeBytes:t.probeBytes,ms:Date.now()-start};}
// Medidor usa a mesma geometria, transmissão e reflexão do campo renderizado.
export function measureWorld(world,lights,geo,offset,{body='nenhum',step=15,reflection=false,factor=.8}={}){
 const [ox,oz]=offset,bodyBoxes=(geo.people[body]||[]).map(b=>[b[0]+ox,b[1]+ox,b[2],b[3],b[4]+oz,b[5]+oz]);
 const w=bodyBoxes.length?{...world,furniture:[...world.furniture,...bodyBoxes]}:world;
 const key=JSON.stringify(w);if(!cache||cache.key!==key){cache={key,t:transport(w)};transportBuilds++;}
 const t=cache.t,ls=lights.filter(l=>l.on!==false).map(l=>({...l,rgb:[1,1,1]})),total=reflection?solve(t,ls,3):null,values={};
 function reflected(p){let sum=0,weight=0;for(let i=0;i<t.patches.length;i++){const s=t.patches[i],d=delta(s.p,p),r=Math.hypot(...d);if(r<5)continue;const u=d[1]/r,v=-dot(s.n,d)/r;if(u<=0||v<=0)continue;const f=Math.min(.8,u*v*s.area/(Math.PI*(r/100)**2))*t.tr(p,d);weight+=f;sum+=f*total[i*3];}return sum/Math.max(1,weight);}
 for(const z of geo.zones){let area=0,ds=0,rs=0,min=Infinity,max=0,covered=0;
  for(const q of sampleZone(z,step)){const p=[q.x+ox,q.y,q.z+oz];let d=0;for(const l of ls){const a=directAt(p,l,t.tr);if(a)d+=Math.max(0,a.u[1])*a.e;}const r=total?reflected(p):0,v=(d+r)*factor;area+=q.area;ds+=d*factor*q.area;rs+=r*factor*q.area;min=Math.min(min,v);max=Math.max(max,v);if(v>=z.target)covered+=q.area;}
  const mean=area?(ds+rs)/area:0;values[z.id]={...z,mean,min:area?min:0,max,coverage:area?100*covered/area:0,uniformity:mean?min/mean:0,directMean:area?ds/area:0,reflectedMean:area?rs/area:0};
 }return values;
}
if(typeof self!=='undefined'&&typeof self.postMessage==='function')self.onmessage=e=>{const {id,type}=e.data;try{if(type==='bake'){const r=bake(e.data.world,e.data.lights,e.data.options);self.postMessage({id,type,...r},[r.data.buffer]);}else if(type==='meter'){const {geo,ls,ref,options,world,offset}=e.data,run=xs=>world?measureWorld(world,xs,geo,offset,options):evaluate(geo,xs,options),r=run(ls),b=ref?run(ref):null;for(const o of [r,b])if(o)for(const z of Object.values(o))delete z.cells;self.postMessage({id,type,r,b});}}catch(err){self.postMessage({id,type,error:err.message});}};
