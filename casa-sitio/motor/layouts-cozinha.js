// Estudos reversíveis de cocção na bancada esquerda, em cm.
export const COOKTOP_PADRAO='e';
export const COOKTOP_LAYOUTS={e:{nome:'E · 21,65 cm · padrão',inicio:21.65},a:{nome:'A · 35 cm',inicio:35},b:{nome:'B · 30 cm',inicio:30},c:{nome:'C · 25 cm',inicio:25},d:{nome:'D · 22 cm',inicio:22}};
const r=n=>Math.round(n*100)/100;
export function layoutCoccaoAtual(d){const b=d?.pecas?.find(p=>p.id==='COZ-BANCADA-ESQUERDA');return Object.keys(COOKTOP_LAYOUTS).find(k=>Math.abs((b?.cooktop?.daEsquerda??b?.cooktop?.dosFundos)-COOKTOP_LAYOUTS[k].inicio)<.01)||'';}
export function aplicarLayoutCoccao(d,id,ilhaEnv=null,bancadaEnv=null){
 const opt=COOKTOP_LAYOUTS[id];if(!opt)throw Error('Alternativa desconhecida.');
 const n=JSON.parse(JSON.stringify(d)),b=n.pecas.find(p=>p.id==='COZ-BANCADA-ESQUERDA'),a=n.pecas.find(p=>p.id==='COZ-AEREO-DEPURADOR'),esq=n.pecas.find(p=>p.id==='COZ-AEREO-ESQUERDA-4'),dir=n.pecas.find(p=>p.id==='COZ-AEREO-ESQUERDA-2');
 if(!b?.cooktop||!b.fornoEstudo||!a||!dir||b.parede!=='esquerda')throw Error('Composição de cocção incompleta.');
 const w=b.cooktop.largura,L=b.largura,base=bancadaEnv?.z0??b.dosFundos,centro=r(opt.inicio+w/2),global=r(base+centro),m0=r(centro-55),m1=r(centro+55);
 if(![w,L,base,m0,m1].every(Number.isFinite)||opt.inicio<12||L-opt.inicio-w<12||m0<0||m1>L)throw Error('A reserva técnica não cabe nesta bancada.');
 const ae0=r(global-a.largura/2),ae1=r(ae0+a.largura),left=esq?.dosFundos??0,right=dir.dosFundos+dir.largura;
 if((esq?ae0-left<20:ae0<0)||right-ae1<20)throw Error('O aéreo não cabe entre os módulos adjacentes.');
 b.modulos=[];b.fornoEstudo.semMarcenaria=true;
 Object.assign(b.cooktop,{daEsquerda:opt.inicio,dosFundos:opt.inicio});b.cooktop.nicho={...b.cooktop.nicho,centroDosFundosComodo:global};
 b.cooktop.obs='Estudo '+opt.nome+': eixo '+global+' cm desde os fundos da cozinha; contorno '+r(base+opt.inicio)+'–'+r(base+opt.inicio+w)+' cm. Gabarito, ventilação, GLP e instalação conforme fabricante; não fabricar.';
 b.fornoEstudo.eixoLocal=centro;b.fornoEstudo.modulo={...b.fornoEstudo.modulo,inicio:m0,largura:110};
 const z0=r(global-30),z1=r(global+30),over=ilhaEnv?Math.max(0,Math.min(z1,ilhaEnv.z1)-Math.max(z0,ilhaEnv.z0)):null,gap=ilhaEnv&&bancadaEnv?r(ilhaEnv.x0-bancadaEnv.x1):null;
 if(gap!==null)b.fornoEstudo.corredorNominal=gap;
 b.fornoEstudo.obs='Forno alinhado ao cooktop; faixa '+z0+'–'+z1+' cm desde os fundos. '+(over===null?'':('Sobreposição longitudinal com a ilha: '+r(over)+' cm. '))+'Porta, ventilação, acesso e compatibilidade do forno são estudo; não executar pontos antes de aprovar.';
 a.dosFundos=ae0;if(a.depuradorFuturo)a.depuradorFuturo.eixoDosFundos=global;a.obs='Aéreo técnico alinhado ao cooktop; eixo '+global+' cm. Ponto elétrico existente permanece fixo; revisar acesso, folgas e modelo.';
 if(esq)esq.largura=r(ae0-left);dir.dosFundos=ae1;dir.largura=r(right-ae1);
 for(const p of [esq,dir].filter(Boolean)){if(p.modulos?.length!==1)throw Error('Aéreos laterais personalizados: ajuste a composição antes de comparar.');p.modulos[0].largura=p.largura;p.nome=p.nome.replace(/Aéreo\s+[\d,.]+/,'Aéreo '+p.largura);}
 return n;
}
export function medirLayoutCoccao(b,ilha,opt){
 const inicio=opt.inicio,largura=b.p.cooktop.largura,centro=r(b.env.z0+inicio+largura/2),z0=r(centro-30),z1=r(centro+30),sobre=ilha?Math.max(0,Math.min(z1,ilha.env.z1)-Math.max(z0,ilha.env.z0)):null,gap=ilha?r(ilha.env.x0-b.env.x1):null;
 return {centro,livreCanto:inicio,livrePonta:r(b.p.largura-inicio-largura),distIlha:ilha?r(ilha.env.z0-z1):null,cooktop:[r(b.env.z0+inicio),r(b.env.z0+inicio+largura)],forno:[z0,z1],sobre:sobre===null?null:r(sobre),gap,aberta:gap!==null&&sobre>0?b.p.fornoEstudo.modelos.map(m=>({id:m.id,livre:r(gap-m.projecaoPorta)})):[]};
}

// Normalização: manter alternativas válidas após a migração única do padrão V110.
export function normalizarCoccao109(d){
 const b=d?.pecas?.find(p=>p.id==='COZ-BANCADA-ESQUERDA');if(!b?.cooktop||!b.fornoEstudo||b.fornoEstudo.semMarcenaria===true&&layoutCoccaoAtual(d))return false;
 // IDs de layouts antigos eram diferentes; comparar pela medida efetiva, não pelo ID.
 const id=layoutCoccaoAtual(d)||COOKTOP_PADRAO;
 const n=aplicarLayoutCoccao(d,id);
 d.pecas=n.pecas;return true;
}

// Aplicar uma única vez na atualização V110, sem alterar ilha, pontos ou outros móveis.
export function definirPadraoCoccao110(d){
 const b=d?.pecas?.find(p=>p.id==='COZ-BANCADA-ESQUERDA');if(!b?.cooktop||!b.fornoEstudo)return false;
 if(layoutCoccaoAtual(d)===COOKTOP_PADRAO&&b.fornoEstudo.semMarcenaria===true)return false;
 const n=aplicarLayoutCoccao(d,COOKTOP_PADRAO);d.pecas=n.pecas;return true;
}

// V111: retirar a marcenaria da pia e do canto acima dela; manter equipamentos e posições.
export function retirarMarcenariaPia111(d){
 const b=d?.pecas?.find(p=>p.id==='COZ-BANCADA-FUNDOS');if(!b)return false;
 const removidos=new Set(['COZ-AEREO-ESQUERDA-1','COZ-AEREO-ESQUERDA-4']);
 const nova=d.pecas.filter(p=>!removidos.has(p.id)&&!(p.parede==='fundos'&&p.tipo==='armario'));
 const mudou=b.semMarcenaria!==true||b.modulos?.length>0||nova.length!==d.pecas.length;
 if(!mudou)return false;
 b.semMarcenaria=true;b.modulos=[];b.base='aberta';
 d.pecas=nova;return true;
}

// V112: encurtar pela ponta voltada ao jantar, sem mover canto, cooktop ou forno.
export function recuarBancada112(d){
 const b=d?.pecas?.find(p=>p.id==='COZ-BANCADA-ESQUERDA');if(!b||b.largura===220)return false;
 if(!b.cooktop||!b.fornoEstudo||!b.fornoEstudo.semMarcenaria)throw Error('Bancada fora da composição de estudo sem marcenaria.');
 const inicio=b.cooktop.daEsquerda??b.cooktop.dosFundos;
 if(!Number.isFinite(inicio)||inicio+b.cooktop.largura+12>220||b.fornoEstudo.modulo.inicio+b.fornoEstudo.modulo.largura>220)throw Error('Equipamentos não cabem na bancada de 220 cm.');
 b.largura=220;return true;
}
