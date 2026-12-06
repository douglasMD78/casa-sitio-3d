import { rotuloAcao } from './interacao-direta.js?v=114';
// Interface: gera o HTML dos painéis. Não guarda estado; quem manda é o app.js.
import { cm, metros } from './base.js';
import { ilhaProfundidadeFixa } from './ilha-fixa.js?v=107';
import { pivoPortal, passagemPortal, sentidoP2, MODOS_P2, rotuloSentidoP2 } from './portal-farmhouse.js?v=106';
import { cotasPosicao, podeEditarCota, dimensoesEditaveis } from './posicionamento.js?v=107';
import { TIPOS } from './catalogo.js?v=107';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const CAMADAS = [['moveis', 'Móveis'], ['decoracao', 'Decoração'], ['eletrica', 'Elétrica'], ['iluminacao', 'Iluminação'], ['hidraulica', 'Hidráulica'], ['forro', 'Forro']];
export const VISOES = {
  completa:    { nome: 'Completa',    cam: { moveis: 1, decoracao: 1, eletrica: 1, iluminacao: 1, hidraulica: 1, forro: 1, etiquetas: 1 } },
  moveis:      { nome: 'Só móveis',   cam: { moveis: 1, decoracao: 1, eletrica: 0, iluminacao: 1, hidraulica: 0, forro: 0, etiquetas: 0 } },
  eletricista: { nome: 'Eletricista', cam: { moveis: 1, decoracao: 0, eletrica: 1, iluminacao: 1, hidraulica: 0, forro: 0, etiquetas: 1 } },
  gesseiro:    { nome: 'Gesseiro',    cam: { moveis: 1, decoracao: 0, eletrica: 0, iluminacao: 1, hidraulica: 0, forro: 1, etiquetas: 1 } },
  pedreiro:    { nome: 'Pedreiro',    cam: { moveis: 0, decoracao: 0, eletrica: 1, iluminacao: 0, hidraulica: 1, forro: 0, etiquetas: 1 } },
};
const STATUS = { definido: 'Definido', proposta: 'Proposta', 'a-confirmar': 'A confirmar' };
const ROTULOS = {
  nome: 'Nome', parede: 'Parede', daEsquerda: 'Da esquerda', daDireita: 'Da direita', dosFundos: 'Dos fundos', daFrente: 'Da frente', doPiso: 'Do piso',
  afastamento: 'Afastamento da parede', frentePara: 'Frente virada para', largura: 'Largura', comprimento: 'Comprimento', profundidade: 'Profundidade', altura: 'Altura',
  material: 'Material', corpo: 'Material do corpo', frente: 'Material das frentes', chapa: 'Espessura da chapa', rodape: 'Rodapé', recuo: 'Recuo da base', frontao: 'Frontão',
  modelo: 'Modelo', dobradica: 'Dobradiça', status: 'Situação', obs: 'Observação', uso: 'Uso', amperagem: 'Amperagem (A)', tensao: 'Tensão (V)', circuito: 'Circuito',
  modulos: 'Módulos', teclas: 'Teclas', comanda: 'Comanda', potencia: 'Potência (W)', temperatura: 'Temperatura de cor (K)', sensor: 'Sensor de presença', ligada: 'Ligada',
  diametro: 'Diâmetro', queda: 'Queda', niveis: 'Níveis (altura do apoio)', divisorias: 'Divisórias', laterais: 'Laterais', tampo: 'Tampo', cuba: 'Cuba', cooktop: 'Cooktop',
  itens: 'Itens', decor: 'Decoração', dentroDe: 'Dentro de', sobre: 'Sobre', atrasDe: 'Atrás de', agua: 'Água', base: 'Base', puxador: 'Puxador', tamanho: 'Tamanho',
  peitoril: 'Peitoril', folhas: 'Folhas', abrePara: 'Abre para', lado: 'Lado', correPara: 'Corre para', estado: 'Estado', comodo: 'Cômodo', tipo: 'Tipo',
};
const EM_CM = new Set(['daEsquerda', 'daDireita', 'dosFundos', 'daFrente', 'doPiso', 'afastamento', 'largura', 'comprimento', 'profundidade', 'altura', 'chapa', 'rodape', 'recuo', 'frontao', 'diametro', 'queda', 'peitoril']);
const OPCOES = { parede: ['fundos', 'frente', 'esquerda', 'direita'], frentePara: ['fundos', 'frente', 'esquerda', 'direita'], status: ['definido', 'proposta', 'a-confirmar'] };
const rot = k => ROTULOS[k] || k;
const val = (k, v) => (typeof v === 'number' ? cm(v) + (EM_CM.has(k) ? ' cm' : '') : typeof v === 'boolean' ? (v ? 'sim' : 'não') : Array.isArray(v) && v.every(x => typeof x !== 'object') ? v.map(x => (typeof x === 'number' ? cm(x) : x)).join(', ') : typeof v === 'object' ? JSON.stringify(v) : String(v));
const chip = st => (st ? `<span class="chip st-${esc(st)}">${esc(STATUS[st] || st)}</span>` : '');

export function listaComodos(salas,foco,contagem){
 const grupos=[['Social',['cozinha','jantar','estar']],['Íntimo',['suite','suite-entrada','closet','banho-suite','banho-social','quarto1','quarto2','corredor']],['Serviço',['despensa','lavanderia']],['Externo',['varanda-frente','varanda-lateral']]],used=new Set();
 const item=s=>{used.add(s.id);const c=contagem[s.id]||{};return '<button class="item '+(foco===s.id?'ativo':'')+'" data-acao="comodo" data-id="'+esc(s.id)+'" '+(foco===s.id?'aria-current="true"':'')+'><span>'+esc(s.nome)+'</span><small>'+metros(s.largura)+' × '+metros(s.profundidade)+' m'+(c.erros?' · ⚠ '+c.erros:'')+'</small></button>';};
 let h='<button class="item room-all '+(!foco?'ativo':'')+'" id="btCasa" data-acao="casa"><span>Casa inteira</span></button>';
 for(const [name,ids] of grupos){const ss=ids.map(id=>salas.find(s=>s.id===id)).filter(Boolean);if(ss.length)h+='<section class="room-group"><h3>'+name+'</h3>'+ss.map(item).join('')+'</section>';}
 const outros=salas.filter(s=>!used.has(s.id));if(outros.length)h+='<section class="room-group"><h3>Outros ambientes</h3>'+outros.map(item).join('')+'</section>';
 return h+'<p id="semComodos" hidden class="sub">Nenhum cômodo encontrado.</p>';
}
export function painelOcultas(ocultas=[],compacto=false){
 const grupos=new Map();for(const p of ocultas){if(!grupos.has(p.comodo))grupos.set(p.comodo,[]);grupos.get(p.comodo).push(p);}
 const lista=[...grupos].sort(([a],[b])=>a.localeCompare(b,'pt-BR')).map(([nome,ps])=>'<section class="ocultas-grupo"><h4>'+esc(nome)+' · '+ps.length+'</h4>'+ps.map(p=>{
  const vinc=p.dependencias.length>0,acao=vinc?'mostrar-vinculada':'mostrar-peca';
  return '<button class="oculta-item" data-acao="'+acao+'" data-id="'+esc(p.id)+'" title="'+esc(vinc?'Restaurar esta peça e seus móveis de apoio':'Restaurar apenas esta peça')+'"><span class="oculta-icone" aria-hidden="true">↗</span><span class="oculta-nome"><strong>'+esc(p.nome)+'</strong><small>'+esc(p.id)+'</small>'+(vinc?'<small>Oculta junto com '+esc(p.dependencias.join(', '))+'</small>':'')+'</span><span class="oculta-restaurar">'+(vinc?'Mostrar com apoio':'Mostrar')+'</span></button>';
 }).join('')+'</section>').join('');
 return (compacto?'':'<div class="menu-heading"><strong>Peças ocultas · '+ocultas.length+'</strong><button data-acao="fechar-paineis" aria-label="Fechar lista de ocultas">×</button></div>')+
 (ocultas.length?'<p class="sub">Toque em qualquer item para voltar a exibi-lo. Os demais continuam ocultos.</p><div class="ocultas-lista">'+lista+'</div><div class="botoes"><button data-acao="mostrar-todas-pecas">Mostrar todas ('+ocultas.length+')</button></div><p class="sub">Peças vinculadas acompanham seu apoio; a camada correspondente precisa estar ligada.</p>':'<p class="sub">Nenhuma peça ocultada. Selecione um objeto e escolha Ocultar peça.</p>');
}
function painelDivisaoSocial(E,s){
 const total=s.z1-s.z0,t=[E.divisoes[0],E.divisoes[1]-E.divisoes[0],total-E.divisoes[1]],nomes=['Cozinha','Sala de jantar','Sala de estar'],cores=['#d1dfd2','#e3d8c6','#cbdbe7'],tr=E.travasDivisoes||[false,false,false],nLivres=tr.filter(x=>!x).length;
 const metros=x=>(x/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:3});
 const barra='<div class="divisao-barra" aria-label="Distribuição dos ambientes">'+t.map((x,i)=>'<div style="flex:'+x+';background:'+cores[i]+'" title="'+nomes[i]+' '+metros(x)+' m">'+(x>=total*.12?metros(x)+' m':'')+'</div>').join('')+'</div>';
 return '<div class="divisao-editor divisao-social"><strong>Divisão dos ambientes</strong><p class="divisao-total">Comprimento total fixo <b>'+metros(total)+' m</b></p>'+barra+
 t.map((v,i)=>'<div class="divisao-ambiente"><div><strong>'+nomes[i]+'</strong><small>'+metros(v)+' m</small></div><label><input aria-label="Comprimento de '+nomes[i]+' em centímetros" type="number" step="0.1" min="0.1" max="'+total+'" data-divisao="'+i+'" value="'+Math.round(v*10)/10+'" '+(tr[i]||nLivres<2?'disabled':'')+'><small>cm</small></label><button data-acao="divisoes-trava" data-id="'+i+'" class="'+(tr[i]?'ativo':'')+'" aria-pressed="'+tr[i]+'" title="'+(tr[i]?'Destravar':'Fixar')+' '+nomes[i]+'">'+(tr[i]?'🔒 Fixo':'🔓 Fixar')+'</button></div>').join('')+
 (nLivres<2?'<p class="sub">Destrave pelo menos dois ambientes para alterar a distribuição.</p>':'<p class="sub">Fixe um ambiente e ajuste os outros dois. O total permanece constante.</p>')+
 '<label class="divisao-compensa">Compensar diferença em<select data-compensacao-divisoes="1"><option value="auto" '+(E.compensacaoDivisoes==='auto'?'selected':'')+'>Automático (proporcional)</option>'+nomes.map((n,i)=>'<option value="'+i+'" '+(E.compensacaoDivisoes===String(i)?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+
 '<p class="sub">Quando a referência de compensação estiver travada ou for o próprio campo editado, o ajuste usa os outros ambientes livres.</p><button data-acao="divisoes-reset">Restaurar padrão e destravar</button><small>Linhas: '+cm(E.divisoes[0])+' / '+cm(E.divisoes[1])+' cm desde os fundos da cozinha. Apenas zoneamento visual; não muda paredes, móveis ou limites oficiais.</small></div>';
}
function painelGuias(E){
 const ctx=E.guiasContexto,lista=E.guias||[],n=lista.filter(g=>g.escopo===ctx).length;
 const fields=g=>['pos','inicio','fim'].map((k,i)=>'<label>'+[g.eixo==='h'?'Posição Z':'Posição X','Início','Fim'][i]+'<input type="number" step=".1" min="0" value="'+g[k]+'" data-guia-campo="'+k+'" data-guia-id="'+esc(g.id)+'"></label>').join('');
 return '<section class="guias-livres"><h3>Guias personalizadas</h3><label class="eixo-central-check"><input type="checkbox" data-guias-on="1" '+(E.guiasOn?'checked':'')+'><span>Exibir guias personalizadas ('+lista.length+')</span></label><div class="botoes"><button data-acao="guia-criar" data-id="h">+ Horizontal</button><button data-acao="guia-criar" data-id="v">+ Vertical</button><button data-acao="guia-criar" data-id="auto">+ Auto</button></div><p class="sub">Marque A e B na vista superior. Continue traçando ou encerre com Guias/Esc. Referências independentes do projeto.</p><p class="sub">Neste ambiente: '+n+' guia(s). Posição e extremos em cm, desde a esquerda e os fundos do ambiente (ou do vão social).</p>'+lista.map(g=>'<details class="guia-item"><summary>'+esc(g.nome)+' · '+(g.eixo==='h'?'H':'V')+' · '+cm(g.fim-g.inicio)+' cm'+(g.visivel?'':' · oculta')+'</summary><small>'+esc(g.escopo==='social'?'Vão social':g.escopo)+'</small><label class="guia-nome">Nome<input type="text" maxlength="60" data-guia-id="'+esc(g.id)+'" data-guia-campo="nome" value="'+esc(g.nome)+'"></label><div class="guia-coords">'+fields(g)+'</div><div class="guia-acoes"><label><input type="checkbox" data-guia-campo="visivel" data-guia-id="'+esc(g.id)+'" '+(g.visivel?'checked':'')+'> Visível</label><button data-acao="guia-apagar" data-id="'+esc(g.id)+'">Excluir</button></div></details>').join('')+'</section>';
}
export function painelCamadas(E,ocultas=[],social=null) {
  return `<h3>Visão por profissional</h3><div class="grade">${Object.entries(VISOES).map(([k, v]) => `<button class="${E.visao === k ? 'ativo' : ''}" data-acao="visao" data-id="${k}">${v.nome}</button>`).join('')}</div>
  <h3>Camadas</h3><div class="grade"><button class="${!E.foco && E.telhado ? 'ativo' : ''}" data-acao="telhado" aria-pressed="${Boolean(!E.foco && E.telhado)}" title="Exibir ou ocultar a cobertura da casa">Telhado</button>${CAMADAS.map(([k, n]) => `<button class="${E.cam[k] ? 'ativo' : ''}" data-acao="camada" data-id="${k}">${n}</button>`).join('')}</div>
  <h3>Linhas invisíveis</h3>${social?'<label class="eixo-central-check"><input type="checkbox" data-eixo-central="1" '+(E.eixoCentralOn?'checked':'')+'><span><strong>Linha central longitudinal</strong><small>Eixo a '+cm((social.x1-social.x0)/2)+' cm de cada parede lateral</small></span></label>':''}<div class="botoes"><button class="${E.divisoesOn?'ativo':''}" data-acao="divisoes-toggle" aria-pressed="${!!E.divisoesOn}">${E.divisoesOn?'Ocultar':'Mostrar'} linhas invisíveis</button></div>${E.divisoesOn&&social?painelDivisaoSocial(E,social):''}
  ${painelGuias(E)}
  <h3>Peças ocultas (${ocultas.length})</h3>${painelOcultas(ocultas,true)}
  <h3>Paredes</h3><div class="grade">${[['auto', 'Maquete'], ['inteiras', 'Inteiras'], ['ocultas', 'Ocultas']].map(([k, n]) => `<button class="${E.paredes === k ? 'ativo' : ''}" data-acao="paredes" data-id="${k}">${n}</button>`).join('')}</div>
  <h3>Apoio</h3><p class="sub">As etiquetas têm um comando geral independente no menu principal.</p><div class="grade"><button class="${E.pessoa ? 'ativo' : ''}" data-acao="pessoa">Pessoa em escala</button></div><div class="botoes"><button data-acao="fechar-paineis">Fechar</button></div>`;
}

export function painelConferencia(problemas, nomes) {
  if (!problemas.length) return '<h3>Conferência</h3><p class="ok">Nenhum problema encontrado nos dados.</p>';
  const n = t => problemas.filter(p => p.nivel === t).length;
  return `<h3>Conferência</h3><p class="sub">${n('erro')} erro(s) · ${n('aviso')} aviso(s) · ${n('info')} informação(ões)</p>` +
    problemas.map(p => `<button class="prob ${p.nivel}" data-acao="ir" data-comodo="${esc(p.comodo || '')}" data-id="${esc(p.id || '')}"><b>${p.nivel === 'erro' ? 'Erro' : p.nivel === 'aviso' ? 'Aviso' : 'Info'}</b><span>${p.comodo ? `<em>${esc(nomes[p.comodo] || p.comodo)}</em> ` : ''}${esc(p.msg)}</span></button>`).join('');
}

function linhas(pares) { return `<dl>${pares.filter(Boolean).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`; }

function campo(k, v, mats) {
  const id = `c-${esc(k)}`, rem = `<button class="x" data-acao="rem-campo" data-k="${esc(k)}" title="Remover campo">×</button>`;
  if (typeof v === 'number') return `<label for="${id}">${esc(rot(k))}</label><div class="num"><button data-acao="passo" data-k="${esc(k)}" data-d="-1">−</button><input id="${id}" type="number" step="0.5" inputmode="decimal" value="${v}" data-k="${esc(k)}"><button data-acao="passo" data-k="${esc(k)}" data-d="1">+</button>${rem}</div>`;
  if (typeof v === 'boolean') return `<label for="${id}">${esc(rot(k))}</label><div class="num"><input id="${id}" type="checkbox" ${v ? 'checked' : ''} data-k="${esc(k)}">${rem}</div>`;
  if (typeof v === 'string') {
    if (OPCOES[k]) return `<label for="${id}">${esc(rot(k))}</label><div class="num"><select id="${id}" data-k="${esc(k)}">${OPCOES[k].map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>${rem}</div>`;
    const lista = ['material', 'corpo', 'frente', 'estrutura', 'estofado'].includes(k) ? ' list="lista-materiais"' : '';
    return `<label for="${id}">${esc(rot(k))}</label><div class="num"><input id="${id}" type="text" value="${esc(v)}" data-k="${esc(k)}"${lista}>${rem}</div>`;
  }
  return `<label for="${id}">${esc(rot(k))} <small>(lista/objeto em JSON)</small></label><div class="num"><textarea id="${id}" data-k="${esc(k)}" data-json="1" rows="${Math.min(8, JSON.stringify(v, null, 1).split('\n').length)}">${esc(JSON.stringify(v, null, 1))}</textarea>${rem}</div>`;
}

function painelPosicao(p,r,sala,forro,ligados=[],folgas=[],modoCotas='obstaculos',ancoraDim='inicio'){
 const c=cotasPosicao(r,sala,forro),fixo=c.fix==='teto'||c.fix==='pontoPiso';
 const nomes={esquerda:'Esquerda',direita:'Direita',fundos:'Fundos',frente:'Frente',livre:'Livre no cômodo'};
 const opts=['fundos','frente','esquerda','direita',...(r.def.fixacao==='parede'?[]:['livre'])];
 const field=(k,label,v,editable=true)=>'<label class="pos-campo"><span>'+label+'</span><span class="pos-input"><input aria-label="'+label+' (cm)" type="number" inputmode="decimal" step="0.1" min="0" data-pos="'+k+'" value="'+v+'" '+(editable?'':'readonly')+'><small>cm</small></span></label>';
 const select=(k,label,valor,opcoes)=>'<label class="pos-campo"><span>'+label+'</span><select data-pos="'+k+'">'+opcoes.map(w=>'<option value="'+w+'" '+(valor===w?'selected':'')+'>'+nomes[w]+'</option>').join('')+'</select></label>';
 const editDim=dimensoesEditaveis(r),optsModo='<label class="pos-campo"><span>Cotas na maquete</span><select data-cotas-modo="1"><option value="obstaculos" '+(modoCotas==='obstaculos'?'selected':'')+'>Obstáculo mais próximo</option><option value="parede" '+(modoCotas==='parede'?'selected':'')+'>Paredes / limites do cômodo</option></select></label>';
 const orientacao=c.livre?select('orientacao','Frente do móvel',c.orientacao,opts.filter(x=>x!=='livre')):'';
 const parede=fixo?'<p class="sub">Fixação: '+(c.fix==='teto'?'teto':'piso')+'</p>':select('parede','Parede de referência',c.parede||'livre',opts);
 return '<section class="pos-painel"><h4>Posicionamento preciso</h4><p class="sub">'+(c.centro?'Cotas ao eixo da peça.':'Cotas da parede à borda da peça.')+' Edite uma medida e confirme com Enter ou saia do campo.</p>'+optsModo+parede+orientacao+
 '<h4>Dimensões da peça</h4><div class="pos-grid">'+field('dim-largura','Comprimento / largura',c.largura,editDim)+field('dim-profundidade',ilhaProfundidadeFixa(r.p)?'Profundidade fixa 🔒':'Profundidade',c.profundidade,editDim&&!ilhaProfundidadeFixa(r.p))+field('dim-altura','Altura',c.alturaPeca,editDim)+'</div>'+ (editDim?'<label class="pos-campo"><span>Ao mudar tamanho, manter</span><select data-ancora-dim="1">'+[['inicio','Borda inicial'],['centro','Centro'],['fim','Borda final']].map(([v,n])=>'<option value="'+v+'" '+(ancoraDim===v?'selected':'')+'>'+n+'</option>').join('')+'</select></label>':'<p class="sub">Dimensões de modelo fixo: escolha outro modelo, sem deformar produto.</p>')+
 (folgas.length?'<h4>Folgas editáveis · escolha referência</h4>'+folgas.map(f=>'<div class="folga-editor"><label>'+nomes[f.lado]+'<select data-ref-folga="'+f.lado+'">'+f.refs.map(q=>'<option value="'+esc(q.ref)+'" '+(q.ref===f.ref?'selected':'')+'>'+esc(q.nome||q.quem)+' · '+cm(q.dist)+' cm</option>').join('')+'</select></label>'+field('gap-'+f.lado,'Distância',Math.max(0,f.dist),f.mover==='referencia'?f.podeMoverRef:f.podeMoverSel)+ (f.tipo==='peca'?'<label class="mover-folga"><span>Ao editar, mover</span><select data-mover-folga="'+esc(f.lado+'|'+f.ref)+'"><option value="selecionada" '+(f.mover==='selecionada'?'selected':'')+(!f.podeMoverSel?' disabled':'')+'>Peça selecionada</option><option value="referencia" '+(f.mover==='referencia'?'selected':'')+(!f.podeMoverRef?' disabled':'')+'>'+esc(f.nome||f.quem)+'</option></select></label>':'')+'</div>').join(''):'')+
 '<h4>Distâncias às paredes / limites</h4><div class="pos-grid">'+field('esquerda','Esquerda',c.esquerda,podeEditarCota(c,'esquerda',p))+field('direita','Direita',c.direita,podeEditarCota(c,'direita',p))+field('fundos','Fundos',c.fundos,podeEditarCota(c,'fundos',p))+field('frente','Frente',c.frente,podeEditarCota(c,'frente',p))+field('altura',r.def.ponto?'Altura do eixo':'Altura da base',c.altura,c.podeAltura)+'</div>'+
 (c.livre?'<div class="botoes"><button data-acao="pos-centralizar" data-id="x">Centralizar X</button><button data-acao="pos-centralizar" data-id="z">Centralizar Z</button></div>':'')+
 '<p class="pos-info">L × P × A: <b>'+cm(c.largura)+' × '+cm(c.profundidade)+' × '+cm(c.alturaPeca)+' cm</b> · Topo '+cm(c.topo)+' cm · '+(sala.aberto?'Referência superior':'Folga até o forro')+' '+cm(c.forro)+' cm.</p>'+
 '<p class="sub">Campos cinza dependem da fixação. Cotas nominais da caixa fechada; não incluem portas abertas, cadeiras afastadas ou puxadores. Folgas automáticas são do próprio cômodo; para outros ambientes use Medir até outra peça. Contatos de 0 cm continuam disponíveis na lista. Alterações não movem pontos elétricos nem peças independentes.</p>'+
 (ligados.length?'<p class="alerta aviso">Peças vinculadas independentes ('+ligados.map(esc).join(', ')+') não são movidas automaticamente. Confira-as depois.</p>':'')+
 ((p.cuba||p.cooktop||p.lavaLoucas||p.fornoEstudo||p.microondas||p.torre)?'<p class="sub">Componentes embutidos acompanham o móvel; ainda não têm posicionamento individual.</p>':'')+
 '<div class="botoes"><button data-acao="pos-copiar">Copiar cotas</button><button data-acao="desfazer">Desfazer</button><button data-acao="refazer">Refazer</button></div><p class="sub">Alterações ficam no rascunho local. Não alteram a obra nem o GitHub.</p></section>';
}

export function fichaPeca({ p, r, sala, acoes, luz, problemas, editar, mats, folgas, inventario, oculta=false, comandosTeclas=[], forro=280, ligados=[], modoCotas='obstaculos', ancoraDim='inicio',pares=[],refPar='',vaoGeladeira=null,corredorIlha=null }) {
  const e = r.env, def = r.def, W = sala.largura, D = sala.profundidade, ponto = def && def.ponto;
  const cx = (e.x0 + e.x1) / 2, cz = (e.z0 + e.z1) / 2, cy = (e.y0 + e.y1) / 2;
  let h = `<div class="cab"><div><small>${esc(def ? def.rotulo : p.tipo)} · ${esc(p.id || 'sem id')}</small><strong>${esc(p.nome || (def ? def.rotulo : p.tipo))}</strong></div>${chip(p.status)}</div>`;
  if(acoes.length||luz!=null||comandosTeclas.length||['interruptor','interruptor-tomada'].includes(p.tipo))h+='<section class="acoes-prioritarias"><h4>Interagir com o objeto</h4><p class="sub">Use os botões ou clique na parte móvel em 3D, quando disponível.</p>';
  if (acoes.length || luz != null) h += `<div class="botoes">${acoes.map((a, i) => `<button data-acao="acionar" data-i="${i}" aria-pressed="${!!a.alvo}" class="${a.alvo?'ativo':''}">${esc(rotuloAcao(a))}</button>`).join('')}${luz != null ? `<button data-acao="luz" aria-pressed="${!!luz}" class="${luz?'ativo':''}">${luz ? 'Apagar' : 'Acender'}</button>` : ''}${!comandosTeclas.length&&['interruptor','interruptor-tomada'].includes(p.tipo) ? '<button data-acao="interruptor">Acionar interruptor</button>' : ''}</div>`;
  else if (!comandosTeclas.length&&['interruptor','interruptor-tomada'].includes(p.tipo)) h += '<div class="botoes"><button data-acao="interruptor">Acionar interruptor</button></div>';
  if(comandosTeclas.length)h+='<h4>Teclas · '+(p.layoutTeclas==='2x2'?'esquerda para direita, de cima para baixo':'de cima para baixo')+'</h4><div class="botoes">'+comandosTeclas.map((t,i)=>'<button data-acao="interruptor-tecla" data-i="'+i+'" class="'+(t.on?'ativo':'')+'" aria-pressed="'+t.on+'">'+(i+1)+'. '+esc(t.nome)+' · '+(t.on?'Ligada':'Desligada')+'</button>').join('')+'</div><p class="sub">Os comandos repetidos permanecem sincronizados.</p>';
  if(acoes.length||luz!=null||comandosTeclas.length||['interruptor','interruptor-tomada'].includes(p.tipo))h+='</section>';
  if(corredorIlha){const c=corredorIlha;h+='<section class="pos-painel corredor-ilha"><h4>Corredor pia ↔ ilha</h4><label class="pos-campo"><span>Distância entre os tampos</span><span class="pos-input"><input type="number" inputmode="decimal" step="0.1" min="0" max="'+c.max+'" data-pos="corredor-pia-ilha" value="'+c.dist+'" aria-label="Corredor entre pia e ilha em cm"><small>cm</small></span></label><p class="sub"><b>Move somente a ilha.</b> Bancada fixa. Máximo dentro da cozinha: '+cm(c.max)+' cm. Banquetas e pontos elétricos não acompanham automaticamente.</p></section>';}
  if(vaoGeladeira){const v=vaoGeladeira;
   h+='<section class="pos-painel"><h4>Vão reservado da geladeira</h4><label class="pos-campo"><span>Da ponta da bancada à parede direita</span><span class="pos-input"><input aria-label="Vão da geladeira em centímetros" type="number" inputmode="decimal" step="0.1" min="0" data-pos="vao-geladeira" value="'+v.vao+'"><small>cm</small></span></label><p class="pos-info">Bancada <b>'+cm(v.bancada)+' cm</b> · Geladeira '+cm(v.geladeira)+' cm<br>Folga esquerda '+cm(v.esquerda)+' cm · direita '+cm(v.direita)+' cm</p><p class="sub">Editar este vão redimensiona a bancada dos fundos, mantendo a borda esquerda e a geladeira fixas. Enter para aplicar. Não altera a posição da cuba nem da lava-louças. Confira folgas do fabricante.</p></section>';
  }
  if(pares.length){const par=pares.find(q=>q.id===refPar),nomeCurto=q=>q.id.replace(/^(COZ|JAN|EST)-/,'')+' · '+q.nome;
    h+='<section class="pos-painel par-painel"><h4>Medir até outra peça</h4><label class="pos-campo"><span>Referência independente da direção</span><select data-par-medida="1"><option value="">Escolher peça…</option>'+pares.map(q=>'<option value="'+esc(q.id)+'" '+(q.id===refPar?'selected':'')+'>'+esc(nomeCurto(q))+'</option>').join('')+'</select></label>'+
    (par?'<div class="par-resumo"><b>'+cm(par.dist)+' cm</b> · menor distância em planta<br>X '+cm(par.dx)+' cm · Z '+cm(par.dz)+' cm'+(par.vertical>0?' · separação vertical '+cm(par.vertical)+' cm':'')+(par.sobrepoe?' · projeções sobrepostas':'')+'</div><p class="sub">Linha roxa entre pontos mais próximos das caixas nominais; não é passagem livre quando diagonal. Medida projetada no piso.</p>':'')+
    '<details><summary>Ver todas as peças deste cômodo</summary>'+linhas(pares.filter(q=>q.comodo===sala.id).map(q=>[q.id,cm(q.dist)+' cm · X '+cm(q.dx)+' / Z '+cm(q.dz)]))+'</details></section>';
  }
  if(e&&def) h += painelPosicao(p,r,sala,forro,ligados,folgas,modoCotas,ancoraDim);
  h += oculta ? '<p class="sub">Peça ocultada. Restaure no botão Ocultas do menu superior.</p>' : '<div class="botoes"><button data-acao="ocultar-peca">Ocultar peça</button></div>';
  if(p.tipo==='rack-suite-comparador'&&Array.isArray(p.modelos))h+='<p class="obs">Escolha um modelo por vez. Medidas L × P × A:</p>'+linhas(p.modelos.map(t=>[t.nome,esc(t.largura+' × '+t.profundidade+' × '+t.altura+' cm')+' · <a href="'+esc(t.url)+'" target="_blank" rel="noopener noreferrer">Referência</a>']));
  if(p.id==='SUI-TV-COMPARADOR'&&p.raioxTV)h+='<div class="botoes"><button data-acao="raiox-tv">Raio-X TV · tubulação</button></div>';
  if(p.tipo==='abajur'&&luz!=null)h+='<p class="sub">'+(luz?'Ligado':'Desligado')+' · A cena respeita as fontes selecionadas. No campo pré-calculado, a iluminação do ambiente é atualizada após o cálculo.</p>';
  if (inventario && inventario.modelos && inventario.modelos.length) {
    h += `<h4>Inventário · trocar equipamento</h4><div class="novo"><select id="inventarioModelo" aria-label="Modelo de equipamento">${inventario.modelos.map(m => `<option value="${esc(m.id)}" ${p.modelo === m.modelo ? 'selected' : ''}>${esc(m.nome)}</option>`).join('')}</select><button data-acao="trocar-equipamento">Trocar</button></div>`;
    h += '<p class="obs">Um equipamento por posição. A troca preserva parede e local, atualiza as dimensões e permite abrir a porta ou tampa no 3D.</p>';
  }
  if(!editar&&p.estilo==='farmhouse-shaker'){
    const ms=p.organizacaoModular||p.modulos||[];
    h+='<h4>Organização modular · farmhouse</h4>'+linhas(ms.map((m,i)=>['Módulo '+(i+1)+' · '+cm(m.largura)+' cm',esc(m.uso||m.tipo||'')]));
    h+='<p class="obs">Larguras nominais de estudo; conferir linha comercial, estrutura e folgas antes da compra.</p>';
  }
  if(!editar && p.lavaLoucas){
    const f=p.lavaLoucas,n=f.nichoMovel,r=f.nichoAlvenaria;
    h+='<section style="border:1px solid #9aafbc;border-radius:10px;padding:10px;margin:10px 0"><h4>Lava-louças · 14 serviços</h4>';
    h+=linhas([['Equipamento (L × A × P)',cm(f.largura)+' × '+cm(f.altura)+' × '+cm(f.profundidade)+' cm'],['Eixo',cm(f.daEsquerda+f.largura/2)+' cm da esquerda'],['Vão bruto (L × A × P)',cm(n.largura)+' × '+cm(n.alturaLivre)+' × '+cm(n.profundidadeBruta)+' cm'],['Porta aberta',cm(f.porta.angulo)+'° · '+cm(f.porta.projecaoNominal)+' cm de projeção nominal'],['Corredor residual',cm(f.corredorNominal-f.porta.projecaoNominal)+' cm na região da ilha'],['Reserva na alvenaria',cm(r.largura)+' × '+cm(r.altura)+' cm; altura e profundidade a definir']]);
    h+='<p class="obs">Inspecionar nicho oculta a máquina e mostra um contorno provisório na parede. A altura desenhada NÃO é cota executiva. Nenhum recorte estrutural, ponto de água, esgoto ou energia foi executado.</p><p class="obs">'+esc(f.obs)+'</p></section>';
  }
  if(!editar && p.cuba?.detalhada){
    const c=p.cuba,t=c.torneira,re=c.rebaixoItaliano;
    h+='<section style="border:1px solid #9aafbc;border-radius:10px;padding:10px;margin:10px 0"><h4>Pia · cuba e torneira</h4>';
    h+=linhas([['Cuba (L × P × fundo)',cm(c.largura)+' × '+cm(c.profundidade)+' × '+cm(c.fundura)+' cm'],['Eixo da cuba / janela',cm(c.daEsquerda+c.largura/2)+' cm da esquerda'],['Cantos',cm(c.raioCantos)+' cm de raio'],['Rebaixo italiano',cm(re.largura)+' × '+cm(re.profundidade)+' cm; '+cm(re.desnivel)+' cm abaixo do tampo'],['Válvula cesto','Ø '+cm(c.ralo.diametro)+' cm'],['Torneira',esc(t.modelo)],['Fixação',esc(t.fixacao)],['Eixo da torneira',cm(t.eixoDaEsquerda)+' cm da esquerda; '+cm(t.eixoDosFundos)+' cm da parede dos fundos'],['Altura / alcance',cm(t.altura)+' / '+cm(t.alcance)+' cm'],['Giro de estudo',cm(t.giroGraus)+'°']]);
    h+='<p class="obs">'+esc(c.obs)+'</p><p class="obs">'+esc(re.status)+'</p></section>';
  }
  if(!editar && p.fornoEstudo?.modelos?.length===2){
    const f=p.fornoEstudo,selected=acoes.find(a=>a.rotulo==='Modelo A/B')?.alvo?1:0,m=f.modelos[selected],gap=f.corredorNominal-m.projecaoPorta,top=m.base+m.altura;
    h+='<section style="border:1px solid #9aafbc;border-radius:10px;padding:10px;margin:10px 0"><h4>Comparativo de fornos · '+esc(m.id+' — '+m.nome)+'</h4>';
    h+=linhas([['Capacidade',esc(m.capacidade)],['L × A × P',esc(m.largura+' × '+m.altura+' × '+m.profundidade+' cm')],['Base / topo',cm(m.base)+' / '+cm(top)+' cm do piso'],['Abertura','90° · dobradiça inferior'],['Projeção nominal',cm(m.projecaoPorta)+' cm'],['Corredor com porta aberta*',cm(gap)+' cm'],['Folga vertical hipotética',cm(f.fundoCooktopHipoteseDoPiso-top)+' cm'],['Nicho de referência',esc(m.nichoReferencia)],['Ventilação',esc(m.ventilacao)],['Convecção',esc(m.conveccao)]]);
    h+='<p class="obs">'+esc(m.parecer)+'</p><p class="obs">*Nos 20 cm em que o forno e a ilha se sobrepõem em planta. Sem pessoa ou assadeira. Abra a porta e puxe a grade para avaliar o uso. Medidas de estudo, não gabarito de fabricação.</p><p class="obs">'+esc(m.referencia)+'</p></section>';
  }
  for (const pr of problemas) h += `<p class="alerta ${pr.nivel}">${esc(pr.msg)}</p>`;

  if (!editar && p.tipo === 'geladeira-midea-rm905') {
    const ate = [
      ['Parede esquerda', e.x0],
      ['Parede direita', W - e.x1],
      ['Parede dos fundos', e.z0],
      ['Parede da frente', D - e.z1]
    ];
    const bancada = (folgas || []).find(f => f.lado === 'Esquerda' && /BANCADA/i.test(f.quem || ''));
    const folgaBancada = bancada ? bancada.dist : null;
    h += '<section id="rm905-distancias" class="rm905-distancias" style="border:1px solid #9aafbc;border-radius:10px;padding:12px;margin:12px 0">';
    h += '<h4 style="margin:0 0 8px">📐 Distâncias da geladeira</h4>';
    h += '<p class="obs">Medidas da caixa externa da geladeira fechada até as faces internas das paredes e até a bancada. Clique na geladeira para consultar.</p>';
    h += linhas(ate.map(([nome, valor]) => [nome, '<b>' + cm(valor) + ' cm</b>']));
    if (folgaBancada !== null) h += linhas([['Até a bancada Branco Itaúnas', '<b>' + cm(folgaBancada) + ' cm</b>']]);
    h += '<p class="obs">As cotas são estáticas e não incluem o volume varrido pelas portas abertas nem as folgas de ventilação exigidas pelo fabricante.</p></section>';
  }
  if (!editar) {
    const pos = ponto
      ? [['Parede', esc(p.parede || '—')], ['Eixo até a esquerda', `${cm(cx)} cm`], ['Eixo até a direita', `${cm(W - cx)} cm`], ['Eixo até os fundos', `${cm(cz)} cm`], ['Eixo até a frente', `${cm(D - cz)} cm`], ['Eixo até o piso', `<b>${cm(cy)} cm</b>`]]
          .filter(([k]) => !p.parede || (['fundos', 'frente'].includes(p.parede) ? !/fundos|frente/.test(k) : !/esquerda|direita/.test(k)))
      : [p.parede ? ['Parede', esc(p.parede)] : null, ['Medidas (L × P × A)', `<b>${cm(e.L)} × ${cm(e.P)} × ${cm(e.A)} cm</b>`], ['Até a parede esquerda', `${cm(e.x0)} cm`], ['Até a parede direita', `${cm(W - e.x1)} cm`],
         ['Até a parede dos fundos', `${cm(e.z0)} cm`], ['Até a parede da frente', `${cm(D - e.z1)} cm`], ['Base / topo (do piso)', `${cm(e.y0)} / ${cm(e.y1)} cm`]];
    h += '<h4>Posição e medidas</h4>' + linhas(pos);
    if (folgas && folgas.length) h += '<h4>Folga até o obstáculo mais próximo</h4>' + linhas(folgas.map(f => [f.lado, `${cm(f.dist)} cm <small>até ${esc(f.nome||f.quem)}</small>`]));
    const pulo = new Set(['id', 'tipo', 'nome', 'status', 'obs', 'parede', 'daEsquerda', 'daDireita', 'dosFundos', 'daFrente', 'doPiso', 'largura', 'comprimento', 'profundidade', 'altura', 'afastamento']);
    const resto = Object.entries(p).filter(([k]) => !pulo.has(k));
    if (resto.length) h += '<h4>Especificação</h4>' + linhas(resto.map(([k, v]) => [rot(k), esc(val(k, v))]));
    if (p.obs) h += `<p class="obs">${esc(p.obs)}</p>`;
    return h;
  }
  h += '<h4>Editar</h4><div class="form">' + Object.entries(p).filter(([k]) => k !== 'id' && k !== 'tipo' && !(k==='profundidade'&&ilhaProfundidadeFixa(p))).map(([k, v]) => campo(k, v, mats)).join('') + '</div>';
  h += `<div class="novo"><input id="novoK" placeholder="novo campo (ex.: daDireita)" list="lista-campos"><input id="novoV" placeholder="valor"><button data-acao="add-campo">Adicionar</button></div>`;
  h += '<div class="botoes"><button data-acao="duplicar">Duplicar peça</button><button class="perigo" data-acao="remover">Remover peça</button></div>';
  return h;
}

export function fichaAbertura({ a, acoes, salas }) {
  const tipo = { porta: 'Porta', vao: 'Vão livre', janela: 'Janela' }[a.tipo] || a.tipo;
  let h = `<div class="cab"><div><small>${esc(tipo)} · ${esc(a.id)}</small><strong>${esc(a.nome || tipo)}</strong></div>${chip(a.status)}</div>`;
  if (acoes.length) h += `<div class="botoes">${acoes.map((x, i) => `<button data-acao="acionar" data-i="${i}">${esc(rotuloAcao(x))}</button>`).join('')}</div>`;
  if (['P1','P2'].includes(a.id)) {
    const atual=String(a.altura),portal=a.modelo==='portal-farmhouse';
    h+='<h4>Portal farmhouse · alturas</h4><div class="botoes">'+['210','240'].map(m=>`<button data-acao="estudo-portal" data-portal="${a.id}" data-id="${m}" aria-pressed="${portal&&atual===m}" class="${portal&&atual===m?'ativo':''}">${m==='210'?'2,10 m · sem bandeira':'2,40 m · com bandeira'}${portal&&atual===m?' ✓':''}</button>`).join('')+'</div><p class="sub">Mesma folha e laterais de vidro liso. A opção 2,40 m acrescenta somente a bandeira superior (estudo virtual de verga).</p>';
  }
  if(a.id==='P2'){const modo=sentidoP2(a);h+='<h4>Sentido de abertura</h4><div class="botoes">'+MODOS_P2.map(m=>'<button data-acao="p2-sentido" data-id="'+m+'" aria-pressed="'+(modo===m)+'" class="'+(modo===m?'ativo':'')+'">'+rotuloSentidoP2(m)+(modo===m?' ✓':'')+'</button>').join('')+'</div><p class="sub">Compare os três cenários, sem alterar o vão ou o desenho das folhas. A abertura interna de 180° exige ferragens e espaço compatíveis com as laterais do portal. Clique em Abrir para avaliar a circulação. Ângulos de estudo; confirme dobradiças, batentes e interferências na obra.</p>';}
  const pivo=pivoPortal(a);if(pivo){const [l,r]=passagemPortal(a)[0];h+='<h4>Porta pivotante</h4>'+linhas([['Eixo a partir da borda direita',cm(pivo.recuo)+' cm'],['Projeção interna a 90°',cm(pivo.longo)+' cm'],['Passagem principal a 90° (estimada)',cm(r-l)+' cm']]);}

  const pos = ['daEsquerda', 'daDireita', 'dosFundos', 'daFrente'].filter(k => typeof a[k] === 'number').map(k => [rot(k), `${cm(a[k])} cm`]);
  h += '<h4>Medidas</h4>' + linhas([['Vão (L × A)', `<b>${cm(a.largura)} × ${cm(a.altura)} cm</b>`], a.tipo === 'janela' ? ['Peitoril', `${cm(a.peitoril ?? 90)} cm`] : null, ['Cômodo / parede', `${esc((salas[a.comodo] || {}).nome || a.comodo)} · ${esc(a.parede)}`], ...pos]);
  const pulo = new Set(['id', 'tipo', 'nome', 'status', 'obs', 'comodo', 'parede', 'largura', 'altura', 'peitoril', 'daEsquerda', 'daDireita', 'dosFundos', 'daFrente']);
  const resto = Object.entries(a).filter(([k]) => !pulo.has(k));
  if (resto.length) h += '<h4>Especificação</h4>' + linhas(resto.map(([k, v]) => [rot(k), esc(val(k, v))]));
  if (a.obs) h += `<p class="obs">${esc(a.id==='P2'?a.obs.replace('abertura externa de 180°','abertura original externa de 180° (sentido alternável no estudo)'):a.obs)}</p>`;
  h += '<p class="obs">Portas e janelas ficam em <code>dados/casa.json</code>.</p>';
  return h;
}

export function fichaComodo({ sala, dados, res, forro, problemas, editar, sujo, alteracoes, servidor }) {
  const porCamada = {}, st = {};
  for (const r of res) { const c = r.def ? r.def.camada : 'desconhecido'; porCamada[c] = (porCamada[c] || 0) + 1; if (r.p.status) st[r.p.status] = (st[r.p.status] || 0) + 1; }
  const nomes = Object.fromEntries(CAMADAS);
  let h = `<div class="cab"><div><small>Cômodo · rev. ${esc(dados.revisao || '—')}</small><strong>${esc(sala.nome)}</strong></div></div>`;
  h += linhas([['Medidas internas', `<b>${metros(sala.largura)} × ${metros(sala.profundidade)} m</b>`], ['Área', `${((sala.largura * sala.profundidade) / 10000).toFixed(2).replace('.', ',')} m²`],
    sala.aberto ? null : ['Forro', `${metros(forro)} m ${dados.forro && dados.forro.status ? chip(dados.forro.status) : ''}`],
    ['Peças', res.length ? Object.entries(porCamada).map(([k, n]) => `${n} ${esc((nomes[k] || k).toLowerCase())}`).join(' · ') : 'vazio'],
    Object.keys(st).length ? ['Situação', Object.entries(st).map(([k, n]) => `${n} ${esc((STATUS[k] || k).toLowerCase())}`).join(' · ')] : null]);
  if (dados.forro && dados.forro.obs) h += `<p class="obs">${esc(dados.forro.obs)}</p>`;
  if (dados.obs) h += `<p class="obs">${esc(dados.obs)}</p>`;
  const er = problemas.filter(p => p.nivel === 'erro').length, av = problemas.filter(p => p.nivel === 'aviso').length;
  if (er || av) h += `<p class="alerta ${er ? 'erro' : 'aviso'}">${er} erro(s) e ${av} aviso(s) neste cômodo. <button class="link" data-acao="conferencia">Ver</button></p>`;
  if (editar) {
    h += `<h4>Adicionar peça</h4><div class="novo"><select id="novoTipo">${Object.entries(TIPOS).map(([k, d]) => `<option value="${k}">${esc(d.rotulo)}</option>`).join('')}</select><input id="novoId" placeholder="ID (ex.: COZ-ILHA)"><button data-acao="add-peca">Adicionar</button></div>`;
    h += '<p class="obs">Toque numa peça da maquete para editar as medidas.</p>';
    h += formTextura();
  }
  if (sujo) {
    h += `<h4>Alterações não publicadas</h4><ul class="alt">${alteracoes.slice(0, 40).map(a => `<li>${esc(a)}</li>`).join('')}</ul>`;
    h += `<div class="botoes">${servidor ? '<button class="primario" data-acao="salvar">Salvar no servidor</button>' : ''}<button class="${servidor ? '' : 'primario'}" data-acao="baixar">Baixar ${esc(sala.id)}.json</button><button data-acao="copiar">Copiar alterações</button><button class="perigo" data-acao="descartar">Descartar</button></div>`;
    if (!servidor) h += `<p class="obs">Para publicar: envie o arquivo baixado para <code>dados/comodos/</code> no servidor, substituindo o anterior.</p>`;
  }
  return h;
}

// Botão que abre o painel "Nova textura por foto" (o formulário fica fixo no index.html,
// fora da ficha, para não perder a foto escolhida quando a ficha é redesenhada).
export const formTextura = () => '<h4>Materiais</h4><div class="botoes"><button data-acao="abrir-textura">Nova textura por foto</button></div>';

export function fichaCasa({ casa, salas, total, problemas, editar, servidor }) {
  const area = salas.filter(s => !s.aberto).reduce((t, s) => t + s.largura * s.profundidade, 0) / 10000;
  const er = problemas.filter(p => p.nivel === 'erro').length, av = problemas.filter(p => p.nivel === 'aviso').length;
  return `<div class="cab"><div><small>Rev. ${esc(casa.revisao)} · ${esc(casa.data || '')}</small><strong>${esc(casa.projeto)}</strong></div></div>` +
    linhas([['Área interna', `<b>${area.toFixed(2).replace('.', ',')} m²</b>`], ['Pé-direito', `${metros(casa.peDireito)} m`], ['Paredes', `${cm(casa.espessuraParede)} cm`], ['Peças lançadas', String(total)], ['Fonte', esc(casa.fonte || '—')]]) +
    (er || av ? `<p class="alerta ${er ? 'erro' : 'aviso'}">${er} erro(s) e ${av} aviso(s) nos dados. <button class="link" data-acao="conferencia">Ver</button></p>` : '') +
    '<p class="obs">Toque num cômodo para abrir o detalhe. Um dedo gira, dois dedos aproximam e movem.</p>' + (editar ? formTextura() : '');
}
