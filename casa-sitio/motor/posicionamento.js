// Cotas em cm, a partir da mesma caixa nominal utilizada pelo motor.
import { resolver, EIXO, OPOSTA } from './base.js';
import { ilhaProfundidadeFixa, PROFUNDIDADE_ILHA } from './ilha-fixa.js?v=107';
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

// Cotas direcionais: a interseção transversal determina o trecho real da folga.
export function referenciasFolga(r,s,registros,limites={x0:0,x1:s.largura,z0:0,z1:s.profundidade}){
 const e=r.env;if(!e||r.def.ponto||['teto','pontoPiso'].includes(r.def.fixacao))return [];
 const ep=.001,defs=[['esquerda','x0','x1','z0','z1',-1],['direita','x1','x0','z0','z1',1],['fundos','z0','z1','x0','x1',-1],['frente','z1','z0','x0','x1',1]];
 return defs.map(([lado,borda,op,t0,t1,dir])=>{
  const eixo=borda[0],meio=(e[t0]+e[t1])/2,make=(lim,t,quem,nome,ref,tipo)=>({lado,dist:r3(dir*(lim-e[borda])),quem,nome,ref,tipo,lim,dir,p0:eixo==='x'?[e[borda],t]:[t,e[borda]],p1:eixo==='x'?[lim,t]:[t,lim]});
  const parede=make(limites[borda],meio,'parede '+lado,'Parede / limite '+lado,'parede','parede'),refs=[parede];
  for(const q of registros){
   const o=q.env;if(!o||q.p.id===r.p.id||!q.def?.colide||q.p.dentroDe===r.p.id||r.p.dentroDe===q.p.id||q.p.sobre===r.p.id||r.p.sobre===q.p.id||o.y0>=e.y1-.5||o.y1<=e.y0+.5)continue;
   const lo=Math.max(e[t0],o[t0]),hi=Math.min(e[t1],o[t1]);if(hi-lo<=ep)continue;
   const v=dir*(o[op]-e[borda]);if(v<-.5||v>parede.dist+.5)continue;
   refs.push(make(o[op],(lo+hi)/2,q.p.id,q.p.nome||q.p.id,q.p.id,'peca'));
  }
  refs.sort((a,b)=>a.dist-b.dist||(a.tipo==='peca'?-1:1));return {lado,refs};
 });
}
export function alterarFolga(r,s,forro,f,valor){
 const v=Number(valor);if(valor===''||!Number.isFinite(v)||v<0)throw Error('Informe uma folga não negativa.');
 const c=cotasPosicao(r,s,forro);
 // Uma distância a um obstáculo desloca a peça, não o obstáculo.
 return alterarPosicao(r,s,forro,f.lado,r3(c[f.lado]+v-f.dist));
}
export function dimensoesEditaveis(r){
 const t=r.p.tipo,fixo=r.def.ponto||r.p.categoriaInventario||/geladeira|freezer|lava-loucas|lavadora|tanquinho|tv-comparador|rack-suite-comparador|sofa-biblioteca-8|modulo-alto-fischer|persiana|comparador/.test(t);
 return !fixo;
}
export function redimensionarPeca(r,s,forro,campo,valor,ancora='inicio'){
 if(!dimensoesEditaveis(r))throw Error('Dimensões vinculadas ao modelo; use o seletor de equipamento ou modelo.');
 const v=Number(valor);if(!['largura','profundidade','altura'].includes(campo)||valor===''||!Number.isFinite(v)||v<=0)throw Error('Informe uma dimensão positiva em cm.');
 if(campo==='profundidade'&&ilhaProfundidadeFixa(r.p)&&v!==PROFUNDIDADE_ILHA)throw Error('Profundidade da ilha fixada em 100 cm por decisão de projeto.');
 const p=JSON.parse(JSON.stringify(r.p)),e=r.env,def=r.def,antes={largura:e.L,profundidade:e.P,altura:e.A};
 if(Math.abs(antes[campo]-v)<.001)return p;
 p[campo]=r3(v);if(campo==='largura')delete p.comprimento;
 const L=p.largura??p.comprimento??e.L,P=p.profundidade??e.P,A=p.altura??e.A;
 if(p.tipo==='ilha-gravacao'&&(L<95||P<86||A<82))throw Error('Ilha com Fischer e torre: mínimo visual 95 × 86 × 82 cm; abaixo disso, redesenhe os módulos.');
 if(p.tipo==='conjunto-jantar-duas-opcoes'&&(L<120||P<65||A<65))throw Error('Mesa de seis lugares: reduza somente dentro do envelope de estudo (120 × 65 × 65 cm).');
 if(p.cuba&&(L<(p.cuba.daEsquerda||0)+p.cuba.largura+3||P<(p.cuba.dosFundos||0)+p.cuba.profundidade+3))throw Error('A cuba sairia do tampo.');
 if(p.cooktop&&(L<(p.cooktop.daEsquerda??p.cooktop.dosFundos??0)+p.cooktop.largura+12||P<p.cooktop.profundidade+10))throw Error('O cooktop perderia espaço no tampo.');
 if(p.lavaLoucas&&(P<60||A<88||L<(p.lavaLoucas.daEsquerda||0)+p.lavaLoucas.largura))throw Error('A lava-louças não cabe no envelope proposto.');
 if(p.fornoEstudo&&P<60)throw Error('Profundidade insuficiente para o forno de estudo.');
 if(campo==='largura'&&Array.isArray(p.modulos)&&p.modulos.length&&p.modulos.every(m=>Number.isFinite(m.largura))){
  const ms=p.modulos,delta=L-ms.reduce((a,m)=>a+m.largura,0);
  // Conserva os módulos técnicos e posições iniciais. Ajusta apenas o último módulo não técnico.
  let i=ms.length-1,resto=delta;
  // Aproveita o filete terminal antes de modificar gavetas ou outros módulos.
  if(ms[i]?.tipo==='filete'&&Math.abs(resto)>.001){const novo=ms[i].largura+resto;if(novo>=1&&novo<=10){ms[i].largura=r3(novo);resto=0;}else if(novo<1){resto+=ms[i].largura-1;ms[i].largura=1;}}
  while(i>=0&&ms[i].tipo==='filete')i--;
  if(Math.abs(resto)>.001){if(i<0||ms[i].tipo==='vazio'||ms[i].largura+resto<20)throw Error('Módulos fixos: ajuste a composição antes de mudar o comprimento.');ms[i].largura=r3(ms[i].largura+resto);}
 }
 if(p.tipo==='ilha-gravacao'&&Array.isArray(p.organizacaoModular)&&p.organizacaoModular.length===2)p.organizacaoModular[1].largura=r3(L-70);
 const q=resolver(p,s,def,forro),f=ancora==='centro'?.5:ancora==='fim'?1:0;
 if(!['teto','pontoPiso'].includes(def.fixacao)){
  if(!p.parede||EIXO[p.parede]==='x')setEixo(p,'x',e.x0+(e.x1-e.x0-q.x1+q.x0)*f);
  if(!p.parede||EIXO[p.parede]==='z')setEixo(p,'z',e.z0+(e.z1-e.z0-q.z1+q.z0)*f);
 }
 const z=resolver(p,s,def,forro),ep=.001;
 if(z.erros.length||z.x0< -ep||z.z0< -ep||z.y0< -ep||z.x1>s.largura+ep||z.z1>s.profundidade+ep||z.y1>forro+ep)throw Error('Dimensão ultrapassa o cômodo ou o forro.');
 return p;
}

export function escolherFolga(refs,ref){
 return refs.find(f=>f.ref===ref)||refs.find(f=>f.tipo==='peca'&&f.dist>.05)||refs.find(f=>f.tipo==='parede')||refs[0];
}
// Distância mínima entre projeções retangulares, incluindo cantos diagonais.
export function distanciaPlanta(a,b){
 const eixo=(a0,a1,b0,b1)=>a1<b0?[a1,b0]:b1<a0?[a0,b1]:[(Math.max(a0,b0)+Math.min(a1,b1))/2,(Math.max(a0,b0)+Math.min(a1,b1))/2];
 const x=eixo(a.x0,a.x1,b.x0,b.x1),z=eixo(a.z0,a.z1,b.z0,b.z1),dx=r3(Math.abs(x[1]-x[0])),dz=r3(Math.abs(z[1]-z[0]));
 return {dx,dz,dist:r3(Math.hypot(dx,dz)),p0:[x[0],z[0]],p1:[x[1],z[1]],sobrepoe:Math.min(a.x1,b.x1)>Math.max(a.x0,b.x0)&&Math.min(a.z1,b.z1)>Math.max(a.z0,b.z0)};
}
// Pontos geométricos nominais em cm: cantos, meios de arestas, centros de faces.
export function pontosCaixa(e){
 const xs=[e.x0,(e.x0+e.x1)/2,e.x1],ys=[e.y0,(e.y0+e.y1)/2,e.y1],zs=[e.z0,(e.z0+e.z1)/2,e.z1],out=[];
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)for(let k=0;k<3;k++){const n=[i,j,k].filter(v=>v===1).length;if(n===3)continue;out.push({x:xs[i],y:ys[j],z:zs[k],tipo:['canto','meio da aresta','centro da face'][n]});}return out;
}

// Ajuste do vão pela extremidade direita da bancada, sem mover eletrodomésticos.
export function ajustarVaoDireito(r,s,forro,valor){
 if(r.p.tipo!=='bancada'||r.p.parede!=='fundos')throw Error('Selecione uma bancada apoiada na parede dos fundos.');
 const v=Number(valor);if(String(valor).trim()===''||!Number.isFinite(v)||v<0)throw Error('Informe o vão desejado em centímetros.');
 const largura=s.largura-r.env.x0-v;
 return redimensionarPeca(r,s,forro,'largura',largura,'inicio');
}

export function moverReferenciaFolga(r,s,forro,f,valor){
 const v=Number(valor);if(String(valor).trim()===''||!Number.isFinite(v)||v<0)throw Error('Informe uma folga não negativa.');
 const lado=OPPOSTA_MEDIDA[f.lado];
 if(!lado||f.tipo!=='peca')throw Error('Esta referência não pode ser movida.');
 const c=cotasPosicao(r,s,forro);
 return alterarPosicao(r,s,forro,lado,r3(c[lado]+v-f.dist));
}
const OPPOSTA_MEDIDA={esquerda:'direita',direita:'esquerda',fundos:'frente',frente:'fundos'};
// Eixo Z: bancada fixa e ilha móvel, sem depender do obstáculo automático.
export function corredorPiaIlha(b,i,s,forro,valor){
 const v=Number(valor);if(String(valor).trim()===''||!Number.isFinite(v)||v<0)throw Error('Informe um corredor não negativo.');
 if(!b?.env||!i?.env||b.p.parede!=='fundos'||i.p.parede)throw Error('Selecione uma bancada dos fundos e uma ilha livre.');
 if(Math.min(b.env.x1,i.env.x1)-Math.max(b.env.x0,i.env.x0)<=.001)throw Error('Bancada e ilha não têm sobreposição no eixo X.');
 return alterarPosicao(i,s,forro,'fundos',r3(b.env.z1+v));
}

export function transladarGrupo(registros,s,forro,principal,novo){
 const r=registros.find(q=>q.p.id===principal);if(!r)throw Error('Peça principal indisponível.');
 const e=resolver(novo,s,r.def,forro),dx=r3(e.x0-r.env.x0),dz=r3(e.z0-r.env.z0),dy=r3(e.y0-r.env.y0);
 return registros.map(q=>{
  if(q.p.id===principal)return novo;
  let p=q.p,rr=q;
  for(const [campo,delta] of [['esquerda',dx],['fundos',dz],['altura',dy]]){
   if(Math.abs(delta)<.001)continue;
   try{p=alterarPosicao(rr,s,forro,campo,r3(cotasPosicao(rr,s,forro)[campo]+delta));rr={...q,p,env:resolver(p,s,q.def,forro)};}
   catch(err){throw Error((q.p.nome||q.p.id)+': '+err.message+' Nenhuma peça foi movida.');}
  }return p;
 });
}
