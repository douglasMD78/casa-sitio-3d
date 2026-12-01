// Estado unificado de luzes. Portas fechadas separam zonas para a prévia imersiva.
export const idsComando=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'&&x):typeof v==='string'&&v?[v]:[];
export function estadoLuz(p,manual,ocupado=false){return manual[p.id]??(p.sensor?ocupado:p.ligada!==false);}
export function zonasAbertas(salas,aberturas,origem){
 const graph=new Map(salas.map(s=>[s.id,new Set()]));
 const link=(a,b)=>{if(a!==b&&graph.has(a)&&graph.has(b)){graph.get(a).add(b);graph.get(b).add(a);}};
 // Ambientes com faces contíguas, sem alvenaria entre eles.
 const ov=(a,b,c,d)=>Math.min(b,d)-Math.max(a,c);
 for(let i=0;i<salas.length;i++)for(let j=i+1;j<salas.length;j++){const a=salas[i],b=salas[j];if(((Math.abs(a.x1-b.x0)<.1||Math.abs(b.x1-a.x0)<.1)&&ov(a.z0,a.z1,b.z0,b.z1)>1)||((Math.abs(a.z1-b.z0)<.1||Math.abs(b.z1-a.z0)<.1)&&ov(a.x0,a.x1,b.x0,b.x1)>1))link(a.id,b.id);}
 for(const a of aberturas){if(a.tipo!=='vao'&&!(a.tipo==='porta'&&a.aberta))continue;for(const u of a.lados)for(const v of a.lados)link(u,v);}
 const seen=new Set();if(!graph.has(origem))return seen;const queue=[origem];seen.add(origem);for(let i=0;i<queue.length;i++)for(const k of graph.get(queue[i]))if(!seen.has(k)){seen.add(k);queue.push(k);}return seen;
}
export function gruposLuz(sala,pecas,estudo){
 const all=pecas.filter(p=>['plafon','spot','pendente','arandela','fita-led','perfil-embutido','abajur'].includes(p.tipo)),used=new Set(),out=[];
 for(const g of (estudo?.grupos||[]).filter(g=>(g.ambiente||'cozinha')===sala)){const ps=g.pontos.map(q=>all.find(p=>p.id===q.id)).filter(Boolean);if(!ps.length)continue;ps.forEach(p=>used.add(p.id));out.push({id:g.id,nome:g.nome,pecas:ps});}
 for(const p of all)if(!used.has(p.id))out.push({id:p.id,nome:p.nome||p.id,pecas:[p]});return out;
}
