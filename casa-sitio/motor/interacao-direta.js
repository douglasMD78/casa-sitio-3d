export function acaoDireta(hit,raiz){const acoes=raiz?.userData?.acoes||[];for(let g=hit;g;g=g.parent){const a=g.userData?.acaoDireta;if(a&&acoes.includes(a))return a;if(g===raiz)break;}return null;}
export function permiteCliqueDireto({modo,editar,multi,modificador,regua,guia}){return modo==='interagir'&&!editar&&!multi&&!modificador&&!regua&&!guia;}
export function rotuloAcao(a){if(a.alvo)return a.rotuloAberto||'Fechar · '+a.rotulo.replace(/^Abrir\s+/i,'');return a.rotuloFechado||(/^Abrir\b/i.test(a.rotulo)?a.rotulo:'Abrir · '+a.rotulo);}
