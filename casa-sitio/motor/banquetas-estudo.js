// Prévia de uso: deslocamento em Z, sem editar os dados de marcenaria.
export const ehBanquetaIlha=id=>/^COZ-BANQUETA-\d+$/.test(id);
export function envelopeBanqueta(e,offset){return {...e,z0:e.z0+offset,z1:e.z1+offset};}
export function passagemBanquetas(bancos,mesa){
 if(!bancos.length||!mesa)return null;
 const aligned=bancos.filter(b=>Math.min(b.x1,mesa.x1)-Math.max(b.x0,mesa.x0)>.001);
 if(!aligned.length)return null;
 const b=aligned.reduce((a,q)=>q.z1>a.z1?q:a);
 return {dist:Math.round((mesa.z0-b.z1)*10)/10,x:(Math.max(b.x0,mesa.x0)+Math.min(b.x1,mesa.x1))/2,z0:b.z1,z1:mesa.z0};
}
