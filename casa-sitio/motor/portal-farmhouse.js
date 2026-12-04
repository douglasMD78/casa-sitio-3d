// Geometria compartilhada dos portais em cm.
export const ehPortal=a=>a?.modelo==='portal-farmhouse';
export function layoutPortal(a){
 const W=a.largura,H=a.altura,f=a.portal.fixo,E=3,J=4,top=H-(a.portal.bandeira>0?a.portal.bandeira+8:3),base=1.2,lo=f+J/2,hi=W-f-J/2,folhas=a.folhas===2?2:1,comp=(hi-lo)/folhas-.3;
 const vidros=[[E+4,f-J/2-4,15,top-7],[W-f+J/2+4,W-E-4,15,top-7]],tw=(W-2*E-3*J)/4;
 if(a.portal.bandeira>0)for(let i=0;i<4;i++){const x=E+i*(tw+J);vidros.push([x+1,x+tw-1,top+4,H-E-1]);}
 const nFixos=vidros.length;
 if(a.portal.centro==='vidro')for(let i=0;i<folhas;i++){const x=lo+i*(hi-lo)/folhas;vidros.push([x+7,x+comp-7,49,top-9]);}
 return {W,H,f,E,J,top,base,lo,hi,folhas,comp,vidros,nFixos};
}
// P1: eixo na própria folha, 20 cm da borda direita vista da varanda.
export function pivoPortal(a){
 if(!ehPortal(a)||a.id!=='P1'||a.folhas!==1||!(a.portal.pivo>0))return null;
 const q=layoutPortal(a),recuo=Math.min(a.portal.pivo,q.comp/2),x=q.hi-.15-recuo;
 return {x,z:0,recuo,longo:q.comp-recuo,esp:2.25,angulo:(a.angulo||90)*Math.PI/180};
}
// Polígono da folha no plano horizontal, usando a mesma rotação que a montagem.
export function pontosPivo(a,v){
 const p=pivoPortal(a);if(!p)return [];
 const b=p.angulo*v,c=Math.cos(b),s=Math.sin(b);
 return [[-p.longo,-p.esp],[p.recuo,-p.esp],[p.recuo,p.esp],[-p.longo,p.esp]].map(([x,z])=>[p.x+c*x-s*z,p.z+s*x+c*z]);
}
export function passagemPortal(a){
 const q=layoutPortal(a),p=pivoPortal(a);return p?[[q.lo,p.x-p.esp],[p.x+p.esp,q.hi]]:[[q.lo,q.hi]];
}
export function mascaraPortal(a,aberto=false){const q=layoutPortal(a),{W,H,lo,hi,top,base}=q,vidro=q.vidros.filter((r,i)=>!aberto||i<q.nFixos),livre=aberto?passagemPortal(a).map(([x0,x1])=>[x0,x1,base,top-.5]):[],rs=[...vidro,...livre],xs=[...new Set([0,W,...rs.flatMap(r=>r.slice(0,2))])].sort((a,b)=>a-b),ys=[...new Set([0,H,...rs.flatMap(r=>r.slice(2,4))])].sort((a,b)=>a-b),opaco=[];
 for(let i=0;i<xs.length-1;i++)for(let k=0;k<ys.length-1;k++){const x=(xs[i]+xs[i+1])/2,y=(ys[k]+ys[k+1])/2;if(!rs.some(r=>x>r[0]&&x<r[1]&&y>r[2]&&y<r[3]))opaco.push([xs[i],xs[i+1],ys[k],ys[k+1]]);}return {vidro,livre,opaco};}
export function transmisPortal(a,x,y,aberto,tr){const q=layoutPortal(a);if(aberto&&passagemPortal(a).some(([l,h])=>x>l&&x<h)&&y>q.base&&y<q.top-.5)return 1;return q.vidros.some((r,i)=>(!aberto||i<q.nFixos)&&x>r[0]&&x<r[1]&&y>r[2]&&y<r[3])?tr:0;}

// Aplica a alternativa somente na cópia em memória da arquitetura.
export function aplicarEstudoPortais(casa,modo,id=null){const cfg=casa.estudoPortais?.opcoes?.[modo];if(!cfg)return false;for(const a of casa.aberturas){if(!['P1','P2'].includes(a.id)||!a.portal||id&&a.id!==id)continue;a.altura=cfg.altura;a.portal.bandeira=cfg.bandeira;}return true;}

 // Alternativa de montagem P2: não altera dimensões, marco nem a porta principal.
export const MODOS_P2=['fora','dentro','dentro180'];
export const rotuloSentidoP2=modo=>modo==='fora'?'Para fora · 180°':modo==='dentro180'?'Para dentro · 180°':'Para dentro · 90°';
export function sentidoP2(a){return a?.abrePara==='jantar'||a?.abrePara==='dentro'?(a.angulo===180?'dentro180':'dentro'):'fora';}
export function aplicarSentidoP2(a,modo){
 if(a?.id!=='P2'||!MODOS_P2.includes(modo))return false;
 a.abrePara=modo==='fora'?'varanda-lateral':'jantar';
 a.angulo=modo==='dentro'?90:180;
 return true;
}
