// Estudos reversíveis de cocção na bancada esquerda, em cm.
export const COOKTOP_PADRAO='e';
export const COOKTOP_LAYOUTS={e:{nome:'E · 21,65 cm · padrão',inicio:21.65},a:{nome:'A · 35 cm',inicio:35},b:{nome:'B · 30 cm',inicio:30},c:{nome:'C · 25 cm',inicio:25},d:{nome:'D · 22 cm',inicio:22}};
const r=n=>Math.round(n*100)/100;
export function layoutCoccaoAtual(d){const b=d?.pecas?.find(p=>p.id==='COZ-BANCADA-ESQUERDA');return Object.keys(COOKTOP_LAYOUTS).find(k=>Math.abs((b?.cooktop?.daEsquerda??b?.cooktop?.dosFundos)-COOKTOP_LAYOUTS[k].inicio)<.01)||'';}
export function aplicarLayoutCoccao(d,id,ilhaEnv=null,bancadaEnv=null){
 if(d.marcenaria113?.modo){const modo=d.marcenaria113.modo;return aplicarArmarios113(aplicarLayoutCoccao(aplicarArmarios113(d,'livre'),id,ilhaEnv,bancadaEnv),modo);}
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

export const ARMARIOS113={
 a:{nome:'A · Econômica',desc:'Portas e prateleiras, menor quantidade de ferragens; prioridade aos módulos comerciais.'},
 b:{nome:'B · Funcional',desc:'Gavetões para panelas, gaveteiro de talheres e louças em aéreo; equilíbrio entre organização e custo.'},
 c:{nome:'C · Organização completa',desc:'Gavetas divididas, módulo vertical, zonas independentes e mais separação de utensílios.'},
 d:{nome:'D · Otimizada para instalações',desc:'Gavetões 80 + gaveteiro 40 (posição E), acessos técnicos ao lado do forno, pia com portas e aéreos 80 + 50. Pontos existentes preservados.'}
};
const porta=(w,uso,prateleiras=1,portas=w>60?2:1)=>({tipo:'portas',largura:w,uso,prateleiras,portas});
const gav=(w,uso,gavetas=3)=>({tipo:'gavetas',largura:w,uso,gavetas});
const vazio=(w,uso)=>({tipo:'vazio',largura:w,uso});
const filete=w=>({tipo:'filete',largura:w,uso:'Ajuste / arremate sob medida'});
const IDS_MAR=['COZ-AEREO-DEPURADOR','COZ-AEREO-ESQUERDA-2'];
function encaixar113(disponivel,preferidos,uso){
 let resto=r(disponivel),ms=[];
 for(const p of preferidos){if(p.largura<=resto+.001){ms.push(p);resto=r(resto-p.largura);}}
 // Restos menores que 20 cm são arremates, não módulos comerciais fictícios.
 while(resto>=20){const w=[60,50,40,30,20].find(x=>x<=resto);ms.push(porta(w,uso));resto=r(resto-w);}
 if(resto>.001)ms.push(filete(resto));return ms;
}
export function aplicarArmarios113(d,modo){
 const n=JSON.parse(JSON.stringify(d)),p=n.pecas.find(q=>q.id==='COZ-BANCADA-FUNDOS'),b=n.pecas.find(q=>q.id==='COZ-BANCADA-ESQUERDA');
 if(!p?.cuba||!p.lavaLoucas||!b?.fornoEstudo||!b.cooktop)throw Error('Bancadas ou equipamentos indisponíveis.');
 if(n.marcenaria113){
  const base=n.marcenaria113;for(const id of IDS_MAR){const old=base.aereos.find(q=>q.id===id),i=n.pecas.findIndex(q=>q.id===id);if(old&&i>=0)n.pecas[i]=old;}
  n.pecas=n.pecas.filter(q=>q.id!=='COZ-MAR-DEPURADOR-SLIM');delete p.marcenariaEstudo;delete b.marcenariaEstudo;delete n.marcenaria113;
 }
 if(modo==='livre')return n;
 if(!ARMARIOS113[modo])throw Error('Alternativa de armários desconhecida.');
 const a=n.pecas.find(q=>q.id===IDS_MAR[0]),dir=n.pecas.find(q=>q.id===IDS_MAR[1]);if(!a||!dir)throw Error('Aéreos de referência indisponíveis.');
 if(p.altura!==90||b.altura!==90||p.profundidade<58||b.profundidade<58)throw Error('Estudo exige bancadas de 90 cm de altura e profundidade mínima 58 cm.');
 const canto=p.profundidade,dl=p.lavaLoucas.nichoMovel.inicio,df=r(dl+p.lavaLoucas.nichoMovel.largura),fimCuba=p.cuba.daEsquerda+p.cuba.largura;
 if(dl-canto<40||df>p.cuba.daEsquerda-2||df+100<fimCuba+2||p.largura<df+100+20)throw Error('Composição pia/lava-louças precisa ser revista para as medidas atuais.');
 const m0=b.fornoEstudo.modulo.inicio,m1=r(m0+b.fornoEstudo.modulo.largura);
 if(m0<0||b.largura-m1<40)throw Error('Reserva de cocção incompatível com o comprimento atual.');
 const lim=modo==='c'?porta(40,'Limpeza e lixeira removível',0):modo==='d'?{...porta(40,'Limpeza e lixeira removível; acesso lateral da lava-louças a estudar',0),fundo:false}:porta(40,'Limpeza, lixeira e acessórios',1);
 const msP=[vazio(canto,'Canto cego / apoio independente'),lim,...(dl-canto-40>.001?[filete(r(dl-canto-40))]:[]),vazio(r(df-dl),'Lava-louças — livre até o piso'),porta(100,'Cuba, sifão e filtro — sem prateleira fixa',0,2)];
 if(modo==='d'){msP[msP.length-1]={...msP[msP.length-1],fundo:false,uso:'Cuba, sifão, filtro e registros — portas e fundo aberto para inspeção; elétrica a validar'};}
 const prefP=modo==='a'?[porta(50,'Louças e recipientes')]:['b','d'].includes(modo)?[gav(50,'Talheres, facas e panos',3)]:[gav(30,'Talheres e medidores',3),porta(20,'Tábuas e acessórios verticais',0)];
 msP.push(...encaixar113(p.largura-df-100,prefP,'Apoio da pia'));
 const msB=[...(m0>.001?[vazio(m0,'Faixa de canto / suporte a definir')]:[])];
 if(modo==='d')msB.push({tipo:'tecnico-porta',largura:25,uso:'Acesso técnico esquerdo — tomadas forno/cooktop; frente ilustrativa, sem casco'},vazio(60,'Forno — vão técnico sem base ou apoio homologado'),{tipo:'tecnico-porta',largura:25,uso:'Reserva técnica direita — ventilação e manutenção; frente ilustrativa'});else msB.push(vazio(m1-m0,'Reserva técnica forno e cooktop — sem apoio homologado'));
 const prefB=modo==='a'?[porta(100,'Panelas e frigideiras',1,2),porta(80,'Panelas e frigideiras',1,2)]:modo==='b'?[gav(80,'Panelas, frigideiras e tampas',2),gav(60,'Panelas e tampas',2),porta(20,'Tábuas e assadeiras',0)]:[gav(60,'Panelas e frigideiras',2),gav(40,'Utensílios de cocção',3),porta(20,'Assadeiras verticais',0)];
 // Escolher a maior alternativa principal que caiba; não duplicar o gavetão principal.
 let disp=r(b.largura-m1),principal=prefB.find(q=>q.largura<=disp),resto=principal?r(disp-principal.largura):disp;if(principal)msB.push(principal);
 const secund=modo==='c'?[gav(40,'Espátulas, pegadores e medidores',3),porta(20,'Assadeiras verticais',0)]:modo==='b'?[porta(20,'Tábuas e tampas',0)]:[];
 if(modo==='d'){msB.splice(msB.length-(principal?1:0));const livre=r(b.largura-m1);const par=[[80,40],[80,30],[60,40],[60,30],[50,40],[40,30]].find(([w,v])=>w+v<=livre+.001);if(!par)throw Error('Espaço insuficiente para os gaveteiros da opção D.');msB.push(...encaixar113(livre,[gav(par[0],'Panelas, frigideiras e tampas',2),gav(par[1],'Espátulas, pegadores e medidores',3)],'Apoio da cocção'));}else msB.push(...encaixar113(resto,secund,'Panelas e utensílios'));
 const cfg=ms=>({modo,modulos:ms,profundidade:56,avançoFrontal:2,baseAltura:12,recuoPes:8});
 p.marcenariaEstudo=cfg(msP);b.marcenariaEstudo=cfg(msB);
 if(modo==='d')configurarCanto119(p,b);
 n.marcenaria113={modo,aereos:[a,dir].map(q=>JSON.parse(JSON.stringify(q)))};
 const eixo=b.dosFundos+b.fornoEstudo.eixoLocal,ae0=r(eixo-40),ae1=r(eixo+40),fim=r(b.dosFundos+b.largura),espaco=r(fim-ae1);
 if(ae0<b.dosFundos||espaco<40)throw Error('Aéreo de 80 cm não cabe na posição atual.');
 Object.assign(a,{dosFundos:ae0,largura:80,doPiso:174,altura:70,nome:'Aéreo 80 · reserva técnica depurador slim',modulos:[porta(80,'Reserva técnica — sem armazenamento até validar',0,2)],obs:'Aéreo de estudo, fixação e saída de ar do depurador não homologadas. Altura proposta; conferir manual.'});
 if(modo==='d'){a.modulos[0].fundo=false;a.obs+=' Fundo aberto no estudo D; ponto existente junto à divisória. Não representa acesso elétrico aprovado.';}
 const sup=modo==='a'?[porta(120,'Louças e copos',2,2),porta(100,'Louças e copos',2,2),porta(80,'Louças e copos',2,2)]:modo==='b'?[porta(80,'Pratos e bowls',2,2),porta(40,'Copos e xícaras',2)]:[porta(60,'Pratos e bowls',2,2),porta(40,'Copos e xícaras',2),porta(20,'Acessórios leves',2)];
 // Em A, selecionar apenas um módulo principal.
 let upp=modo==='a'?[sup.find(q=>q.largura<=espaco)].filter(Boolean):sup;
 if(modo==='d'){const par=[[80,50],[80,40],[60,50],[60,40],[50,40]].find(([w,v])=>w+v<=espaco+.001);if(!par)throw Error('Espaço insuficiente nos aéreos da opção D.');upp=[{...porta(par[0],'Pratos, bowls e travessas',2,2),fundo:false},porta(par[1],'Copos e xícaras',2)];}
 Object.assign(dir,{dosFundos:ae1,largura:espaco,doPiso:174,altura:70,nome:'Aéreos · '+ARMARIOS113[modo].nome,modulos:encaixar113(espaco,upp,'Louças de uso diário'),obs:'Composição nominal de módulos; modelo comercial, fixação e folgas de calor a confirmar.'});
 if(modo==='d'){dir.obs+=' Primeiro módulo com fundo aberto para estudo de acesso; não cortar divisória nem deslocar tomada sem aprovação.'; corrigirFrentes118(n);}
 n.pecas.push({id:'COZ-MAR-DEPURADOR-SLIM',tipo:'caixa',nome:'Depurador slim 80 cm · referência visual',parede:'esquerda',dosFundos:ae0,doPiso:166,largura:80,profundidade:50,altura:8,material:'eletro-inox',status:'proposta',obs:'Volume de referência, não modelo comprado; 80 cm para cooktop 76,7 cm. Conferir manual, altura sobre queimadores, fixação e ventilação.'});
 return n;
}

// V116: restaurar comprimento anterior ao alinhamento V112, preservando a posição inicial.
export function restaurarBancada116(d){
 const b=d?.pecas?.find(p=>p.id==='COZ-BANCADA-ESQUERDA');if(!b)return false;
 const modo=d.marcenaria113?.modo;
 if(b.largura===235&&(!modo||Math.abs((b.marcenariaEstudo?.modulos||[]).reduce((s,m)=>s+m.largura,0)-235)<.001))return false;
 const n=modo?aplicarArmarios113(d,'livre'):JSON.parse(JSON.stringify(d));
 const p=n.pecas.find(q=>q.id===b.id);
 if(!p.cooktop||!p.fornoEstudo||!p.fornoEstudo.semMarcenaria)throw Error('Composição de cocção incompatível.');
 p.largura=235;
 p.obs=(p.obs||'')+' V116: restaurado comprimento original anterior à V112, 235 cm, início z65 e fim z300 na configuração nominal. Ponta avança 15 cm em relação à ilha quando corredor pia–ilha é 120 cm. Cooktop, forno e ilha preservados.';
 const final=modo?aplicarArmarios113(n,modo):n;
 d.pecas=final.pecas;if(final.marcenaria113)d.marcenaria113=final.marcenaria113;else delete d.marcenaria113;
 return true;
}

// V118: mesma profundidade nominal nos aéreos D; preserva módulos, eixos e tomadas.
export function corrigirFrentes118(d){
 if(d?.marcenaria113?.modo!=='d')return false;
 const a=d.pecas.find(p=>p.id==='COZ-AEREO-DEPURADOR'),dir=d.pecas.find(p=>p.id==='COZ-AEREO-ESQUERDA-2');
 if(!a||!dir)return false;
 const mudou=a.profundidade!==35||dir.profundidade!==35;
 a.profundidade=35;dir.profundidade=35;
 return mudou;
}

function configurarCanto119(p,b){
 const f=p.marcenariaEstudo,g=b.marcenariaEstudo;if(f?.modo!=='d'||g?.modo!=='d')return;
 const faceB=r(b.profundidade-g.avançoFrontal),faceP=r(p.profundidade-f.avançoFrontal);
 // Face da pia termina no encontro da frente lateral, sem ocupar o corredor.
 f.canto119={tipo:'cego-tecnico',inicio:r(faceB),fim:r(p.profundidade),retorno:r(p.profundidade-faceP),alturaBase:f.baseAltura};
 g.canto119={tipo:'cego-tecnico',inicio:0,fim:r(b.fornoEstudo.modulo.inicio),alturaBase:g.baseAltura};
}
// Restaurar o encontro original. Coordenadas nominais, não acrescentar pedra ao corredor.
export function restaurarEncontro119(d){
 const p=d?.pecas?.find(q=>q.id==='COZ-BANCADA-FUNDOS'),b=d?.pecas?.find(q=>q.id==='COZ-BANCADA-ESQUERDA');
 if(!p||!b)return false;
 if(![p.profundidade,b.profundidade,p.largura,b.largura].every(Number.isFinite)||p.profundidade<58||b.profundidade<58||p.largura<176||p.profundidade+b.largura>330||!b.cooktop||!b.fornoEstudo)throw Error('Encontro em L: dimensões locais precisam de revisão.');
 const posOk=p.parede==='fundos'&&p.daEsquerda===0&&!p.daDireita&&!p.afastamento&&b.parede==='esquerda'&&b.dosFundos===p.profundidade&&!b.daFrente&&!b.afastamento;
 const modo=d.marcenaria113?.modo;
 const n=JSON.parse(JSON.stringify(d));
 const pp=n.pecas.find(q=>q.id===p.id),bb=n.pecas.find(q=>q.id===b.id);
 if(!posOk){
  Object.assign(pp,{parede:'fundos',daEsquerda:0,afastamento:0});delete pp.daDireita;delete pp.dosFundos;delete pp.daFrente;
  Object.assign(bb,{parede:'esquerda',dosFundos:pp.profundidade,afastamento:0});delete bb.daFrente;delete bb.daEsquerda;delete bb.daDireita;
  // Reposicionar somente a cocção vinculada à bancada restaurada; posição local selecionada não muda.
  const opt=layoutCoccaoAtual(n);if(!opt)throw Error('Posição de cooktop personalizada: conferir antes de restaurar o canto.');
  const recomp=aplicarLayoutCoccao(n,opt);n.pecas=recomp.pecas;if(recomp.marcenaria113)n.marcenaria113=recomp.marcenaria113;
 }
 if(modo==='d'){
  const p2=n.pecas.find(q=>q.id===p.id),b2=n.pecas.find(q=>q.id===b.id);
  configurarCanto119(p2,b2);corrigirFrentes118(n);
 }
 if(JSON.stringify(n)===JSON.stringify(d))return false;
 d.pecas=n.pecas;if(n.marcenaria113)d.marcenaria113=n.marcenaria113;return true;
}
