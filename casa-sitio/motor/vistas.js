// Contexto geométrico independente do renderizador.
const grupos=[['closet','suite','suite-entrada','banho-suite'],['cozinha','jantar','estar'],['despensa','lavanderia','varanda-lateral'],['varanda-lateral','varanda-frente']];
export function vizinhos(s,salas,t=15){
 const o=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c),g=(a,b,c,d)=>Math.max(c-b,a-d,0);
 return salas.filter(q=>q.id!==s.id&&((g(s.x0,s.x1,q.x0,q.x1)<=t+.1&&o(s.z0,s.z1,q.z0,q.z1)>1)||(g(s.z0,s.z1,q.z0,q.z1)<=t+.1&&o(s.x0,s.x1,q.x0,q.x1)>1))).map(q=>q.id);
}
export function conjunto(id,modo,salas,t=15){
 const m=new Map(salas.map(s=>[s.id,s]));if(!m.has(id))return [];
 if(modo==='isolada')return [id];if(modo==='casa')return [id,...salas.filter(s=>s.id!==id).map(s=>s.id)];
 const ids=new Set([id,...vizinhos(m.get(id),salas,t)]);
 for(const g of grupos)if(g.includes(id))for(const k of g)if(m.has(k))ids.add(k);
 if(id==='corredor')for(const k of ['cozinha','jantar','estar'])if(m.has(k))ids.add(k);
 if(modo==='ampla')for(const k of [...ids])for(const n of vizinhos(m.get(k),salas,t))ids.add(n);
 return [...ids];
}
export function chaveDivisoria(f){const ids=[...new Set(f.lados.map(l=>l.sala))].sort();return ids.length>1?ids.join('|'):'';}
export function ocultarDivisoria(k,ids,foco,corte){if(!corte||!k)return false;const v=k.split('|');return v.includes(foco)&&v.every(i=>ids.includes(i));}
export function limitesProximos(b,s,modo){if(modo!=='integrada'||!s)return {...b};return {x0:Math.max(b.x0,s.x0-260),x1:Math.min(b.x1,s.x1+260),z0:Math.max(b.z0,s.z0-260),z1:Math.min(b.z1,s.z1+260)};}
