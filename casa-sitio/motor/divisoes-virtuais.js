// Zoneamento visual sem alterar a malha de paredes.
export function socialVirtual(salas){
 const [c,j,e]=['cozinha','jantar','estar'].map(id=>salas.find(s=>s.id===id));
 if(!c||!j||!e||c.z1!==j.z0||j.z1!==e.z0||c.x0!==j.x0||j.x0!==e.x0||c.x1!==j.x1||j.x1!==e.x1)return null;
 return {x0:c.x0,x1:c.x1,z0:c.z0,z1:e.z1,base:[j.z0-c.z0,e.z0-c.z0],ids:[c.id,j.id,e.id]};
}
export function validarDivisoes(s,v){return !!s&&Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>0&&v[1]>v[0]&&v[1]<s.z1-s.z0;}
export function tracosVirtuais(s,v){return validarDivisoes(s,v)?v.map((z,i)=>({id:i,nome:i===0?'Cozinha / jantar':'Jantar / estar',x0:s.x0,x1:s.x1,z:s.z0+z,dist:z})):[];}

 // Comprimentos em décimos de cm: a soma é conservada exatamente na grade de edição.
export function tamanhosSociais(s,v){return validarDivisoes(s,v)?[v[0],v[1]-v[0],s.z1-s.z0-v[1]].map(n=>Math.round(n*10)/10):[];}
export function ajustarTamanhoSocial(s,v,travas,i,valor,preferencia='auto'){
 if(!validarDivisoes(s,v)||!Number.isInteger(i)||i<0||i>2)throw Error('Ambiente inválido.');
 if(travas[i])throw Error('Destrave este ambiente antes de editar.');
 const n=Number(valor);if(String(valor).trim()===''||!Number.isFinite(n)||n<.1)throw Error('Informe um comprimento positivo.');
 const total=Math.round((s.z1-s.z0)*10),t=tamanhosSociais(s,v).map(x=>Math.round(x*10)),nv=Math.round(n*10),delta=nv-t[i];
 if(!delta)return v.slice();
 const livres=[0,1,2].filter(j=>j!==i&&!travas[j]);
 if(!livres.length)throw Error('Destrave outro ambiente para compensar a diferença.');
 if(delta>livres.reduce((sum,j)=>sum+t[j]-1,0))throw Error('Não há comprimento suficiente nos ambientes livres.');
 t[i]=nv;
 if(preferencia!=='auto'&&livres.includes(Number(preferencia))){
  const j=Number(preferencia);if(t[j]-delta<1)throw Error('O ambiente escolhido não tem comprimento suficiente. Escolha outro ou distribuição automática.');t[j]-=delta;
 }else if(livres.length===1){t[livres[0]]-=delta;}
 else {
  // Distribuição proporcional, preservando pelo menos 0,1 cm de cada ambiente.
  const [j,k]=livres,capJ=t[j]-1,capK=t[k]-1;
  const parte=delta>0?Math.min(capJ,Math.max(delta-capK,Math.round(delta*capJ/(capJ+capK)))):Math.round(delta*t[j]/(t[j]+t[k]));
  t[j]-=parte;t[k]-=delta-parte;
 }
 if(t.some(n=>n<1)||t.reduce((a,b)=>a+b,0)!==total)throw Error('Comprimentos inválidos.');
 return [t[0]/10,(t[0]+t[1])/10];
}

// Eixo longitudinal do vão social: independente das divisões transversais.
export function eixoCentralSocial(s){
 if(!s||![s.x0,s.x1,s.z0,s.z1].every(Number.isFinite)||s.x1<=s.x0||s.z1<=s.z0)return null;
 return {x:(s.x0+s.x1)/2,z0:s.z0,z1:s.z1};
}
