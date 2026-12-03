// Cotas em cm, a partir da mesma caixa nominal utilizada pelo motor.
import { resolver, EIXO, OPOSTA } from './base.js';
const lados=['esquerda','direita','fundos','frente'];
const eixoX=w=>w==='esquerda'||w==='direita';
const r3=v=>Math.round(v*1000)/1000;
const limitar=(v,a,b)=>Math.max(a,Math.min(b,v));
export function cotasPosicao(r,s,forro){
 const e=r.env,p=r.p,fix=r.def.fixacao,centro=!!r.def.ponto||fix==='teto'||fix==='pontoPiso';
 const cx=(e.x0+e.x1)/2,cz=(e.z0+e.z1)/2,cy=(e.y0+e.y1)/2;
 const parede=fix==='teto'||fix==='pontoPiso'?null:p.parede||null;
 return {centro,parede,fix,livre:!parede&&fix!=='teto'&&fix!=='pontoPiso',esquerda:r3(centro?cx:e.x0),direita:r3(s.largura-(centro?cx:e.x1)),fundos:r3(centro?cz:e.z0),frente:r3(s.profundidade-(centro?cz:e.z1)),altura:r3(r.def.ponto?cy:e.y0),base:r3(e.y0),topo:r3(e.y1),forro:r3(forro-e.y1),cx,cz,cy,orientacao:OPOSTA[e.frame]||'frente',largura:r3(e.L),profundidade:r3(e.P),alturaPeca:r3(e.A),podeAltura:fix!=='teto'&&fix!=='pontoPiso'&&(!r.def.doPisoFixo||p.tipo==='prateleiras')};
}
export function podeEditarCota(c,lado,p){return !c.parede||eixoX(c.parede)!==eixoX(lado)||c.fix!=='parede'||Number(p.afastamento)>0;}
function limparPos(p){for(const k of ['daEsquerda','daDireita','dosFundos','daFrente','afastamento'])delete p[k];}
function setEixo(p,eixo,valor){const [a,b]=eixo==='x'?['daEsquerda','daDireita']:['dosFundos','daFrente'];delete p[b];p[a]=r3(valor);}
export function alterarPosicao(r,s,forro,campo,valor){
 const p=JSON.parse(JSON.stringify(r.p)),def=r.def,e=r.env,c=cotasPosicao(r,s,forro),W=s.largura,D=s.profundidade;
 if(campo==='parede'||campo==='orientacao'){
  if(c.fix==='teto'||c.fix==='pontoPiso')throw Error('Use as cotas X e Z.');
  if(campo==='parede'){
   if(valor==='livre'&&def.fixacao==='parede')throw Error('Esta peça exige uma parede.');
   if(valor!=='livre'&&!lados.includes(valor))throw Error('Parede inválida.');
   if((p.parede||'livre')===valor)return p;
   limparPos(p);
   if(valor==='livre'){delete p.parede;p.frentePara=OPOSTA[e.frame]||'frente';}
   else {p.parede=valor;delete p.frentePara;}
  }else{
   if(c.parede||!lados.includes(valor))throw Error('Escolha posição livre para girar.');
   if(c.orientacao===valor)return p;
   limparPos(p);p.frentePara=valor;
  }
  const e2=resolver(p,s,def,forro),dx=e2.x1-e2.x0,dz=e2.z1-e2.z0;
  if(dx>W+.001||dz>D+.001)throw Error('A peça não cabe nessa orientação.');
  const cx=limitar(c.cx,dx/2,W-dx/2),cz=limitar(c.cz,dz/2,D-dz/2);
  const x=c.centro?cx:cx-dx/2,z=c.centro?cz:cz-dz/2;
  if(!p.parede){setEixo(p,'x',x);setEixo(p,'z',z);}
  else {setEixo(p,EIXO[p.parede],EIXO[p.parede]==='x'?x:z);p.afastamento=0;}
 }else{
  const v=Number(valor);if(valor===''||!Number.isFinite(v)||v<0)throw Error('Informe uma distância não negativa em centímetros.');
  if(campo==='altura'){
   if(!c.podeAltura)throw Error('A altura depende da fixação ou do modelo.');
   if(def.doPisoFixo){const delta=v-c.base;p.niveis=(p.niveis||[150]).map(n=>r3(n+delta));}
   else p.doPiso=r3(v);
  }else if(lados.includes(campo)){
   if(!podeEditarCota(c,campo,p))throw Error('Escolha outra parede para mudar a fixação.');
   const x=eixoX(campo),total=x?W:D,extent=x?e.x1-e.x0:e.z1-e.z0,offset=c.centro?0:extent/2;
   const mid=campo==='esquerda'||campo==='fundos'?v+offset:total-v-offset;
   if(c.parede&&EIXO[c.parede]!== (x?'x':'z')){
    const af=c.parede==='esquerda'||c.parede==='fundos'?mid-extent/2:total-mid-extent/2;
    if(af<-.001)throw Error('A peça atravessaria a parede.');
    p.afastamento=r3(Math.max(0,af));
   }else setEixo(p,x?'x':'z',mid-(c.centro?0:extent/2));
  }else throw Error('Cota desconhecida.');
 }
 const q=resolver(p,s,def,forro),eps=.001;
 if(q.erros.length||q.x0< -eps||q.z0< -eps||q.y0< -eps||q.x1>W+eps||q.z1>D+eps||q.y1>forro+eps)throw Error('A peça ultrapassaria os limites do cômodo ou do forro.');
 return p;
}
