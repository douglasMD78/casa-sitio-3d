// Zoneamento visual sem alterar a malha de paredes.
export function socialVirtual(salas){
 const [c,j,e]=['cozinha','jantar','estar'].map(id=>salas.find(s=>s.id===id));
 if(!c||!j||!e||c.z1!==j.z0||j.z1!==e.z0||c.x0!==j.x0||j.x0!==e.x0||c.x1!==j.x1||j.x1!==e.x1)return null;
 return {x0:c.x0,x1:c.x1,z0:c.z0,z1:e.z1,base:[j.z0-c.z0,e.z0-c.z0],ids:[c.id,j.id,e.id]};
}
export function validarDivisoes(s,v){return !!s&&Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>0&&v[1]>v[0]&&v[1]<s.z1-s.z0;}
export function tracosVirtuais(s,v){return validarDivisoes(s,v)?v.map((z,i)=>({id:i,nome:i===0?'Cozinha / jantar':'Jantar / estar',x0:s.x0,x1:s.x1,z:s.z0+z,dist:z})):[];}
