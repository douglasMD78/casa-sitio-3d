// Segmentos auxiliares em cm, relativos à origem do ambiente ou vão social.
const r=v=>Math.round(v*10)/10;
export function guiaValida(g,b){
 return !!b&&!!g&&typeof g.id==='string'&&typeof g.escopo==='string'&&['h','v'].includes(g.eixo)&&typeof g.visivel==='boolean'&&typeof g.nome==='string'&&[g.pos,g.inicio,g.fim].every(Number.isFinite)&&g.pos>=0&&g.pos<=(g.eixo==='h'?b.z1-b.z0:b.x1-b.x0)&&g.inicio>=0&&g.fim>g.inicio&&g.fim<=(g.eixo==='h'?b.x1-b.x0:b.z1-b.z0);
}
export function criarGuia(b,escopo,eixo,A,B,id){
 if(!b||!['h','v','auto'].includes(eixo)||![A.x,A.z,B.x,B.z].every(Number.isFinite))throw Error('Pontos inválidos.');
 if(eixo==='auto')eixo=Math.abs(B.x-A.x)>=Math.abs(B.z-A.z)?'h':'v';
 const x=eixo==='h',coord=x?'x':'z',fix=x?'z':'x',lim=x?b.x1-b.x0:b.z1-b.z0,limFix=x?b.z1-b.z0:b.x1-b.x0;
 const clamp=(n,max)=>Math.max(0,Math.min(max,r(n)));
 const s=clamp(A[coord],lim),t=clamp(B[coord],lim),g={id,escopo,eixo,pos:clamp(A[fix],limFix),inicio:Math.min(s,t),fim:Math.max(s,t),visivel:true,nome:'Guia '+id.replace(/^G/,'')};
 if(!guiaValida(g,b))throw Error('Marque um segundo ponto mais distante no eixo escolhido.');
 return g;
}
export function pontosGuia(g,b){
 if(!guiaValida(g,b))return null;
 return g.eixo==='h'?[[b.x0+g.inicio,b.z0+g.pos],[b.x0+g.fim,b.z0+g.pos]]:[[b.x0+g.pos,b.z0+g.inicio],[b.x0+g.pos,b.z0+g.fim]];
}
