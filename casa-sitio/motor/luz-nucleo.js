// V55: contrato de emissão. cm, lm, cd, lx; sem DOM/WebGL.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const finite=(v,d)=>typeof v==='number'&&Number.isFinite(v)?v:d;
export const VISUAL_LUX_SCALE=100;
export function spotProfile(angle=90){
 const h=Math.cos(clamp(angle,5,170)*Math.PI/360),outer=Math.max(Math.cos(Math.PI*.499),2*h-1),inner=Math.min(1,2*h-outer);
 const cutoff=Math.acos(outer),start=Math.acos(inner);
 return {outer,inner,cutoff,penumbra:1-start/cutoff,solid:2*Math.PI*(1-(outer+inner)/2)};
}
export function beamCd(lm,angle,cos){
 const s=spotProfile(angle),t=clamp((cos-s.outer)/(s.inner-s.outer),0,1);
 return lm/s.solid*t*t*(3-2*t);
}

export function normalizeEmitter(o){
 const spot=o.tipo==='foco',lm=Math.max(0,finite(o.lumens,finite(o.potencia,10)*90)),angle=clamp(finite(o.abertura,80),5,170),profile=spot?spotProfile(angle):null;
 return {pos:[o.x,o.y,o.z],spot,lm,angle,kelvin:finite(o.temperatura,3000),cd:lm/(spot?profile.solid:4*Math.PI),outer:spot?profile.outer:0,inner:spot?profile.inner:1,estimated:!Number.isFinite(o.lumens),dir:[0,-1,0]};
}
export function localToWorld(p,e,s){
 const [x,y,z]=p,q=e.frame==='frente'?[e.x0+x,e.z1-z]:e.frame==='esquerda'?[e.x0+z,e.z0+x]:e.frame==='direita'?[e.x1-z,e.z0+x]:[e.x0+x,e.z0+z];
 return [s.x+q[0],e.y0+y,s.z+q[1]];
}
// Extrai os emissores das mesmas chamadas M.luz do catálogo, sem montar malhas.
export function recordEmitters(r,s,on=true){
 if(!r?.env||!(r.def?.camada==='iluminacao'||r.def?.emiteLuz===true))return [];
 const p=r.p,src=[],noop=()=>{},M=new Proxy({emissivo:()=>null,luz:o=>{const q=normalizeEmitter(o);if(!q.pos.every(Number.isFinite))throw Error('Fonte inválida: '+p.id);src.push({...q,pos:localToWorld(q.pos,r.env,s),id:p.id,key:p.id+'#'+src.length,room:s.id,tipo:q.spot?'cone':'omni',ang:q.angle,name:p.nome||p.id,circuit:p.circuito||'Projeto',fixtureType:p.tipo,on,canonical:true});}},{get:(o,k)=>o[k]||noop});
 r.def.construir(M,p,{...r.env});return src;
}
export function sampleDirect(point,l,transmit=()=>1){
 const pos=l.pos||l.p,delta=pos.map((v,i)=>v-point[i]),dist=Math.hypot(...delta);
 if(dist<2||!Number.isFinite(dist))return null;
 const u=delta.map(v=>v/dist),spot=l.spot??l.tipo!=='omni',dir=l.dir||[0,-1,0],cos=-u.reduce((n,v,i)=>n+v*dir[i],0);
 let cd=l.cd;
 if(!Number.isFinite(cd))cd=spot?beamCd(l.lm,l.ang??l.angle??80,cos):l.lm/(4*Math.PI);
 else if(spot){const t=clamp((cos-l.outer)/Math.max(.000001,l.inner-l.outer),0,1);cd*=t*t*(3-2*t);}
 if(!(cd>0))return null;const tr=transmit(point,delta);return tr>0?{u,e:cd*tr/(dist/100)**2}:null;
}
export function directOnNormal(point,normal,l,transmit){const a=sampleDirect(point,l,transmit);return a?Math.max(0,a.u.reduce((n,v,i)=>n+v*normal[i],0))*a.e:0;}
