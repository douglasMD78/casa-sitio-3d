import {embasamento} from './fachada.js?v=124';
let acabamentoJ1='original';
const opcoesJ1={original:'Original',alvenaria:'Alvenaria em relevo',pedra:'Pedra natural bege',tijolinho:'Tijolinho aparente'};
import { acaoDireta, permiteCliqueDireto, rotuloAcao } from './interacao-direta.js?v=114';
// Casa do Sítio — motor da maquete.
// Este arquivo junta tudo: carrega os dados, monta a cena, cuida da câmera, do toque,
// das camadas, das luzes, da ficha e do modo de edição.
// REGRA DO PROJETO: para mudar a casa, edite os arquivos em /dados. Não edite o motor.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { U, EIXO, num, cm, metros, resolver, matrizLocal } from './base.js';
import { Materiais } from './materiais.js?v=85';
import { Montagem, Lote, faceX, faceY, faceZ, fundir } from './montagem.js?v=55';
import { malhaCasa, facesParedes, aberturasDaSala } from './paredes.js';
import { matrizAbertura, construirAbertura } from './esquadrias.js?v=106';
import { ehPortal,mascaraPortal,aplicarEstudoPortais,sentidoP2,aplicarSentidoP2,MODOS_P2,rotuloSentidoP2 } from './portal-farmhouse.js?v=106';
import { TIPOS, tipoDe, materialPrincipal } from './catalogo.js?v=121';
import { Q2_LAYOUTS, aplicarLayoutQ2 } from './quarto2-layouts.js?v=80';
import { COOKTOP_LAYOUTS, aplicarLayoutCoccao, layoutCoccaoAtual, medirLayoutCoccao, normalizarCoccao109, definirPadraoCoccao110, retirarMarcenariaPia111, recuarBancada112, ARMARIOS113, aplicarArmarios113, restaurarBancada116, corrigirFrentes118, restaurarEncontro119 } from './layouts-cozinha.js?v=119';
import { abrirRaioXTV } from './raiox-tv.js?v=65';
import { validar } from './validar.js?v=76';
import * as UI from './ui.js?v=114';
import { cotasPosicao, alterarPosicao, referenciasFolga, alterarFolga, redimensionarPeca, dimensoesEditaveis, escolherFolga, distanciaPlanta, pontosCaixa, ajustarVaoDireito, moverReferenciaFolga, corredorPiaIlha, podeEditarCota, transladarGrupo } from './posicionamento.js?v=107';
import { criarMenu } from './menu.js?v=38';
import { ilhaProfundidadeFixa, normalizarIlhaFixa } from './ilha-fixa.js?v=107';
import { criarGuia, guiaValida, pontosGuia } from './guias-livres.js?v=103';
import { ehBanquetaIlha, envelopeBanqueta, passagemBanquetas } from './banquetas-estudo.js?v=101';
import { socialVirtual, validarDivisoes, tracosVirtuais, ajustarTamanhoSocial, eixoCentralSocial } from './divisoes-virtuais.js?v=102';
import { criarDesempenho } from './desempenho.js?v=47';
import { idsComando, estadoLuz, zonasAbertas, gruposLuz } from './luzes.js?v=60';
import { criarEstudoSolar } from './estudo-solar.js?v=46';
import { criarLuzNatural } from './luz-natural.js?v=76';
import { socialGeometry } from './decisao-luz.js?v=55';
import {recordEmitters} from './luz-nucleo.js?v=61';
import {corTemperatura} from './base.js';
import { lerJSONTolerante, higienizar, combinar, pareceArquivoInteiro, vocabularioDe } from './protecao.js';

import { conjunto, chaveDivisoria, ocultarDivisoria, limitesProximos } from './vistas.js?v=27';
import { criarCaminhada } from './caminhada.js?v=76';
import {criarMedidorFrame,chaveCampo,lerCampo,gravarCampo} from './performance-visita.js?v=56d';
const $ = s => document.querySelector(s);
let caminhada=null,voltaCaminhada=null,alvoWalk=null;
let estudoSolar=null,luzNatural=null;
let visitaTimer=null,visitaSolarAnterior=null,estudoComodos=true,abaObra='livre';
function simulacaoCompartilhada(){return !!((caminhada?.ativo&&visitaSolarAnterior)||(estudoComodos&&E.foco))&&!luzNatural?.ativo;}
function mostrarPainelLuz(){const el=$('#painelLuz'),ativo=simulacaoCompartilhada()&&(!!caminhada?.ativo||abaObra==='luz');if(mobile115()&&ativo&&el.hidden)$('#walkSol').open=false;el.hidden=!ativo;if(!ativo){$('#walkMedidor').open=false;$('#walkMedidor').hidden=true;}$('#btEstudoComodo').classList.toggle('ativo',ativo);$('#btEstudoComodo').setAttribute('aria-pressed',String(ativo));for(const id of ['tomadas','interruptores','hidraulica']){const b=$('#btObra-'+id),on=abaObra===id&&!$('#pPontosObra').hidden;if(b){b.classList.toggle('ativo',on);b.setAttribute('aria-pressed',String(on));}}}
function estudoDoComodo(on){if(!P.malha||!estudoSolar)return;if(on&&!E.foco){focar('cozinha');}if(on&&luzNatural?.ativo)luzNatural.toggle();estudoComodos=on;if(on){$('#solarAstros').checked=false;$('#solarNatural').checked=$('#walkFonte').value==='natural';if(!estudoSolar.ativo)estudoSolar.toggle();$('#pSolar').hidden=true;sincronizarVisita();}else{pararVisitaDia();if(estudoSolar.ativo)estudoSolar.toggle();}mostrarPainelLuz();aplicarLuzes();}
function sincronizarVisita(){
  const h=+$('#solarHora').value;
  $('#walkHora').value=h;$('#walkRelogio').textContent=String(Math.floor(h/60)).padStart(2,'0')+':'+String(h%60).padStart(2,'0');
  $('#walkData').value=$('#solarData').value;$('#walkNorte').value=$('#solarNorte').value;
}
function horaVisita(m){$('#solarHora').value=m;sincronizarVisita();$('#solarHora').dispatchEvent(new Event('input'));}
function pararVisitaDia(){if(visitaTimer!==null){clearInterval(visitaTimer);visitaTimer=null;}$('#walkPlay').textContent='▶ Dia inteiro';}
function iniciarSolarVisita(){
  visitaSolarAnterior={natural:$('#solarNatural').checked,astros:$('#solarAstros').checked};
  $('#solarAstros').checked=false;$('#solarNatural').checked=$('#walkFonte').value==='natural';
  if(!estudoSolar.ativo)estudoSolar.toggle();
  $('#pSolar').hidden=true;sincronizarVisita();mostrarPainelLuz();aplicarLuzes();
}
function encerrarSolarVisita(){
  pararVisitaDia();if(!visitaSolarAnterior)return;
  if(estudoSolar?.ativo&&!estudoComodos)estudoSolar.toggle();
  $('#solarNatural').checked=estudoComodos?$('#walkFonte').value==='natural':visitaSolarAnterior.natural;$('#solarAstros').checked=visitaSolarAnterior.astros;
  visitaSolarAnterior=null;$('#pSolar').hidden=true;mostrarPainelLuz();
}
const modelosOriginais=new Map();
const portaAlternativa=id=>id==='P1'||id==='P2';
const ACENTO = 0x2f6f5e;
const LADOS = ['fundos', 'frente', 'esquerda', 'direita'];

// ---------- estado ----------
const P = { casa: null, mats: null, malha: null, dados: {}, originais: {}, res: {}, detalhe: {}, cascaSala: {}, aberturas: [], problemas: [], servidor: false,
  forroDe(id) { const s = this.malha.porId[id]; return s && s.aberto ? this.casa.peDireito : num(((this.dados[id] || {}).forro || {}).altura, this.casa.peDireito); } };
const menus=criarMenu();
const E = { tetoRustico:false, mostrarEtiquetas: false, telhado: false, foco: null, ids: [], vistaServico: 'integrada', corteServico: false, visao: 'completa', cam: { ...UI.VISOES.completa.cam }, paredes: 'auto', noite: false, ref: true, editar: false, sel: null, pessoa: false, luz: {}, ocultas: new Map(), fichaMin: true, grupo:[], multi:false };
P.notas = {}; P.instantaneo = {}; P.vocab = null; P.catalogoEquipamentos = { categorias: {} };
window.CASA = { P, E };                      // para inspeção e testes (as funções entram no fim do arquivo)

// ---------- cena ----------
const tela = $('#tela');
// Normalização por validade: evita misturar zeros de sólidos com irradiância real.
const chunkOriginal=THREE.ShaderChunk.lightprobes_pars_fragment;
const alvoSH='return max( result, vec3( 0.0 ) );';
if(typeof chunkOriginal!=='string'||!chunkOriginal.includes(alvoSH))throw Error('Shader de sondas incompatível com o atlas V56c.');
THREE.ShaderChunk.lightprobes_pars_fragment=chunkOriginal.replace(alvoSH,'return s6.w > 0.0001 ? max( result / s6.w, vec3( 0.0 ) ) : vec3( 0.0 );');
const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1));
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
const cena = new THREE.Scene(); cena.background = new THREE.Color(0xe9eee6);
const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 220);
camera.position.set(8, 22, 26);
const controles = new OrbitControls(camera, tela);
Object.assign(controles, { enableDamping: true, dampingFactor: 0.1, maxPolarAngle: Math.PI / 2 - 0.03, minDistance: 0.35, maxDistance: 180, screenSpacePanning: false, zoomToCursor: true });
const hemi = new THREE.HemisphereLight(0xfbfcff, 0xbdb9ae, 0.52); cena.add(hemi);
// Aproximação visual de iluminação indireta, independente do cálculo em lux.
const rebote=new THREE.HemisphereLight(0xe9e4db,0xffe8ce,0);cena.add(rebote);
const sol = new THREE.DirectionalLight(0xfffaf1, 1.85); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.03; cena.add(sol, sol.target);
try { const pm = new THREE.PMREMGenerator(renderer); cena.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; cena.environmentIntensity = 0.22; pm.dispose(); } catch (e) { console.warn('Sem ambiente de reflexo:', e); }

const raiz = new THREE.Group(); raiz.scale.setScalar(U); cena.add(raiz);
const G = {};
for (const n of ['chao', 'muro', 'telhado', 'luzesExternas', 'pisos', 'baixas', 'altas', 'salas', 'varandaBaixa', 'varandaAlta', 'blocos', 'pontos', 'esquadrias', 'arcos', 'detalhes', 'pessoa', 'selecao', 'ref', 'divisoes']) { G[n] = new THREE.Group(); G[n].name = n; raiz.add(G[n]); }
const matArco = new THREE.LineBasicMaterial({ color: 0x7c8a82 });
const matSel = new THREE.LineBasicMaterial({ color: ACENTO, depthTest: false, transparent: true });
const matGrupo=new THREE.LineBasicMaterial({color:0x508bd2,depthTest:false,transparent:true});
const matCota = new THREE.LineBasicMaterial({ color: 0xc8412c, depthTest: false, transparent: true });
const matPar=new THREE.LineBasicMaterial({color:0x813bb7,depthTest:false}),matParPonto=new THREE.MeshBasicMaterial({color:0x813bb7,depthTest:false});
const geoAresta = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
const geoCubo = new THREE.BoxGeometry(1, 1, 1);
const matBloco = new THREE.MeshStandardMaterial({ roughness: 0.85 });

function limpar(g) {
  for (const c of [...g.children]) {
    g.remove(c);
    c.traverse(o => { if (o.geometry && o.geometry.userData.descartavel) o.geometry.dispose(); if (o.material && o.material.userData && o.material.userData.descartavel) o.material.dispose(); if (o.isInstancedMesh) o.dispose(); if(o.isLight&&o.shadow)o.shadow.dispose(); });
  }
}

// ---------- quadro a quadro (só desenha quando algo muda) ----------
let pedido = false, sombraSuja = true, tween = null, portasEmMovimento=false;
const medidorFrame=criarMedidorFrame(renderer,s=>{const el=$('#walkFPS');if(el)el.textContent=s;},pedir,()=>!!caminhada?.emMovimento||orbitando);
const animando = new Set();
let orbitando=false,ultimoFrame=0,ultimoRotulo=0,ultimaVerificacaoWalk=0;
const desempenho=criarDesempenho({mobile:matchMedia('(pointer:coarse)').matches||innerWidth<=900,dpr:window.devicePixelRatio||1,modo:ler('casa-sitio/qualidade')||'auto',onChange:aplicarQualidade});
function aplicarQualidade(q=desempenho.config()){const w=tela.clientWidth||1,h=tela.clientHeight||1;if(renderer.getPixelRatio()!==q.pixelRatio){renderer.setPixelRatio(q.pixelRatio);renderer.setSize(w,h,false);}if(sol.shadow.mapSize.x!==q.sombras){sol.shadow.map?.dispose();sol.shadow.map=null;sol.shadow.mapSize.set(q.sombras,q.sombras);sombraSuja=true;}const b=$('#btQualidade');if(b)b.textContent='Qualidade: '+({auto:'automática',rapido:'rápida',alta:'alta'}[q.modo]);pedir();}
function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(quadro); } }
function quadro(t) {
  pedido = false;
  const movendo=!!tween||orbitando||animando.size>0||!!caminhada?.ativo;
  desempenho.sample(t,!caminhada?.ativo&&movendo&&ultimoFrame>0&&t-ultimoFrame<1000);ultimoFrame=t;
  if (tween) {
    const k = Math.min(1, (t - tween.t0) / tween.dur), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    camera.position.lerpVectors(tween.p0, tween.p1, e); controles.target.lerpVectors(tween.a0, tween.a1, e);
    if (k >= 1) tween = null;
    pedir();
  }
  if (animando.size) {
    if(simulacaoCompartilhada())portasEmMovimento=true;
    invalidarSombrasArt();
    for (const a of animando) { a.v += (a.alvo - a.v) * 0.2; if (Math.abs(a.alvo - a.v) < 0.004) { a.v = a.alvo; animando.delete(a); } a.aplicar(a.v); }
    sombraSuja = true; pedir();
    if(!animando.size&&!E.fichaMin&&['cozinha','jantar','estar'].includes(E.foco)){desenharSelecao();atualizarUI();}
  }
  let walkMoving=false;if(caminhada?.ativo){walkMoving=caminhada.tick(t);if(alvoWalk&&t-ultimaVerificacaoWalk>150){ultimaVerificacaoWalk=t;if(!pertoWalk(alvoWalk))painelWalk(null);}}else controles.update();
  atualizarLados();
  if(portasEmMovimento&&!animando.size){portasEmMovimento=false;invalidarSombrasArt();aplicarLuzes();}
  if (sombraSuja) { renderer.shadowMap.needsUpdate = true; sombraSuja = false; }
  medidorFrame.before(t);const inicioRender=performance.now();renderer.render(cena,camera);
  if(simulacaoCompartilhada())medidorFrame.after(t,performance.now()-inicioRender,renderer.info.render.calls,walkMoving||orbitando);
  if((E.mostrarEtiquetas||rotSel.length)&&!caminhada?.ativo&&(!pedido||t-ultimoRotulo>65)){ultimoRotulo=t;posicionarRotulos();}
  if(regua.ativa)posicionarRegua();
}
controles.addEventListener('change', pedir);
controles.addEventListener('start', () => { tween = null;orbitando=true; });
controles.addEventListener('end',()=>{orbitando=false;pedir();});

// Área da tela coberta pelos painéis: a maquete é centralizada no espaço livre.
let livre = { fw: 1, fh: 1 };
const mobile115=()=>matchMedia('(max-width:900px), (max-width:1400px) and (pointer:coarse)').matches;
function menuMobile115(on){const b=$('#btMobileMenu115');document.body.classList.toggle('mobile-menu115',!!on);b.textContent=on?'Fechar menu':'Menu';b.setAttribute('aria-expanded',String(!!on));b.setAttribute('aria-label',on?'Fechar menu completo':'Mostrar todos os menus');}
function margens() {
  const W = tela.clientWidth || 1, H = tela.clientHeight || 1, caixa = id => { const el = $(id); return el && !el.hidden ? el.getBoundingClientRect() : null; };
  const topo = caixa('#topo'), ficha = caixa('#ficha');
  if(caminhada?.ativo){camera.clearViewOffset();livre={fw:1,fh:1};return;}
  let l = 0, r = 0, t = topo ? topo.bottom : 0, b = 0;
  if(mobile115()){
    const vis=id=>{const el=$(id);return el&&!el.hidden&&el.getClientRects().length?el.getBoundingClientRect():null;};
    const dock=vis('#topo .barra-menu');b=dock?Math.max(0,H-dock.top):0;
    for(const id of ['#lista','#menuFerramentas','#ficha','#acoesRapidas114','#painelRegua','#pQ2','#pMarcenaria','#pCamadas','#pOcultas','#pConf','#pIA','#pTex','#pCenasCoz','#pPontosObra','#pFachada','#pSolar','#pLuzNatural','#walkSol','#walkMedidor']){const p=vis(id);if(!p||p.height<1||p.width<1)continue;if(W>H&&H<=550&&p.left>W*.35&&p.width<W*.65)r=Math.max(r,W-p.left);else if(p.top>t)b=Math.max(b,H-p.top);}
    b=Math.min(b,H*.62);r=Math.min(r,W*.55);
  }else if (W > 900) { if (ficha) r = W - ficha.left; }
  else if (ficha) b = H - ficha.top;
  if(caminhada?.ativo)camera.clearViewOffset();else camera.setViewOffset(W, H, -(l - r) / 2, -(t - b) / 2, W, H);
  livre = { fw: Math.max(0.3, (W - l - r) / W), fh: Math.max(0.3, (H - t - b) / H) };
}
function redimensionar() {
  const w = tela.clientWidth || 1, h = tela.clientHeight || 1;
  aplicarQualidade();
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = fovAtual(w); margens(); camera.updateProjectionMatrix(); pedir();
}
new ResizeObserver(redimensionar).observe(tela);
let pendenteMargens115=false;
const ajustarMargens115=()=>{if(!mobile115()||pendenteMargens115)return;pendenteMargens115=true;requestAnimationFrame(()=>{pendenteMargens115=false;if(!mobile115())return;margens();camera.updateProjectionMatrix();pedir();});};
const obsMobile115=new ResizeObserver(ajustarMargens115);
for(const id of ['#topo','#topo .barra-menu','#lista','#menuFerramentas','#ficha','#acoesRapidas114','#painelRegua','#pQ2','#pMarcenaria','#pCamadas','#pOcultas','#pConf','#pIA','#pTex','#pCenasCoz','#pPontosObra','#pFachada','#pSolar','#pLuzNatural','#walkSol','#walkMedidor']){const el=$(id);if(el)obsMobile115.observe(el);}
matchMedia('(max-width:900px), (max-width:1400px) and (pointer:coarse)').addEventListener?.('change',()=>{menuMobile115(false);redimensionar();});

// ---------- dados ----------
async function lerJSON(url) {
  const r = await fetch(url, { cache: 'no-store' });
  if (!r.ok) throw new Error(`${url}: arquivo não encontrado (${r.status})`);
  const txt = await r.text();
  try { return JSON.parse(txt); } catch (e) { throw new Error(`${url}: JSON inválido — ${e.message}`); }
}
const chaveRascunho = id => `casa-sitio/rascunho/${id}`;
// Migração única dos rascunhos anteriores à redefinição de iluminação. Preserva outros itens.
function migrarRascunhoLuz58(d,id){const key='casa-sitio/reset-luz-v58/'+id;if(ler(key)==='1')return d;const types=new Set(['plafon','difuso-estudo','spot','pendente','arandela','fita-led','perfil-embutido']);const ids=new Set(d.pecas.filter(p=>types.has(p?.tipo)).map(p=>p.id));const antigos=new Set([...ids,'LAV-ILUM-TETO','DES-L1',...Array.from({length:12},(_,i)=>'COZ-L'+String(i+1).padStart(2,'0')),...Array.from({length:5},(_,i)=>'JAN-EST-L'+String(i+1).padStart(2,'0')),...Array.from({length:4},(_,i)=>'EST-EST-L'+String(i+1).padStart(2,'0'))]);const out={...d,pecas:d.pecas.filter(p=>!types.has(p?.tipo)).map(p=>{if(Array.isArray(p?.comanda))return {...p,comanda:p.comanda.filter(x=>!antigos.has(x))};if(antigos.has(p?.comanda))return {...p,comanda:[]};return p;})};guardar('casa-sitio/rascunho-antes-v58/'+id,JSON.stringify(d));guardar(chaveRascunho(id),JSON.stringify(out));guardar(key,'1');return out;}
function guardar(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { /* armazenamento indisponível */ } }
function ler(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
const sujo = id => JSON.stringify(P.dados[id]) !== P.originais[id];

function resolverSala(id) {
  const s = P.malha.porId[id], d = P.dados[id] || {}, forro = P.forroDe(id);
  P.res[id] = (Array.isArray(d.pecas) ? d.pecas : []).filter(p => p && typeof p === 'object').map(p => {
    const def = tipoDe(p);
    try { const env=def?resolver(p,s,def,forro):null;return id==='cozinha'&&env&&ehBanquetaIlha(p.id)&&E.banquetasAfastamento?{p,def,env:envelopeBanqueta(env,E.banquetasAfastamento),envOriginal:env}:{p,def,env}; }
    catch (e) { console.error('Peça', p.id, e); return { p, def: null, env: null, erroDado: e.message }; }   // um dado estranho não derruba o cômodo
  });
}
const pisoDe = id => ((P.dados[id] || {}).acabamentos || {}).piso || P.malha.porId[id].c.piso || 'porcelanato-bege';
function pinturaDe(id, lado) {
  const d = ((P.dados[id] || {}).acabamentos || {}).paredes, base = (P.casa.acabamentos || {}).paredeInterna || 'parede-branca';
  return !d ? base : typeof d === 'string' ? d : d[lado] || d.padrao || base;
}

// ---------- casca: pisos, paredes, varanda ----------
function matFace(f) {
  const ac = P.casa.acabamentos || {};
  switch (f.classe) {
    case 'pele': return pinturaDe(f.sala, f.ladoPele);
    case 'fachada': return ac.fachada || 'fachada-verde';
    case 'topo': case 'planta': return ac.corte || 'corte-parede';
    case 'soleira': return f.pisoDe ? pisoDe(f.pisoDe) : ac.soleira || 'granito-cinza';
    default: return ac.paredeInterna || 'parede-branca';
  }
}
function lotear(faces, sombra) {
  const lotes = new Map(), g = new THREE.Group();
  for (const f of faces) { const k = matFace(f); let l = lotes.get(k); if (!l) lotes.set(k, (l = new Lote())); l.face(f.pts, f.n); }
  for (const [k, l] of lotes) { const me = l.malha(P.mats.get(k)); me.castShadow = !!sombra; me.receiveShadow = true; g.add(me); }
  return g;
}
// Implantação em coordenadas da casa; não modifica os cômodos.
function cantosTerreno() {
  const t = P.casa.terreno, m = P.malha;
  if (!t) return null;
  const e = t.muro.espessura;
  // Inclinação estimada pelas quatro cotas e área do lote, mantendo a casa intacta.
  const A=t.frente, B=t.lateralEsquerda, R=t.fundos, S=t.lateralDireita;
  function forma(a) {
    const lx=-B*Math.sin(a), lz=-B*Math.cos(a);
    const dx=A-lx, dz=-lz, D=Math.hypot(dx,dz);
    const q=(R*R-S*S+D*D)/(2*D), h=Math.sqrt(Math.max(0,R*R-q*q));
    const p=[[0,0],[A,0],[lx+q*dx/D+h*dz/D,lz+q*dz/D-h*dx/D],[lx,lz]];
    const area=Math.abs(p.reduce((v,c,i)=>{const n=p[(i+1)%4];return v+c[0]*n[1]-n[0]*c[1]},0))/20000;
    return {p,area};
  }
  let lo=0, hi=Math.PI/12;
  for(let i=0;i<45;i++){const a=(lo+hi)/2;if(forma(a).area>t.areaInformadaM2)lo=a;else hi=a;}
  const a=(lo+hi)/2, p=forma(a).p;
  const z=m.Z[m.Z.length-1]+t.recuoFrontal+e;
  const frenteQuarto=P.malha.porId.quarto1.z1+P.casa.espessuraParede;
  const x=m.X[0]-t.corredorEsquerdo-e/Math.cos(a)+(z-frenteQuarto)*Math.tan(a);
  return p.map(([px,pz])=>[px+x,pz+z]);
}
function nivelSolo(casa=P.casa){return -(casa.terreno?.desnivelCasa??1.2);}
// V122: vãos medidos ao longo do muro, alinhados por X global, inclusive fundo inclinado.
function vaoPortaoTerreno(c,i,p){
  const [x,z]=c[i],[xx,zz]=c[(i+1)%4],dx=xx-x,dz=zz-z,L=Math.hypot(dx,dz);
  if(!p||!Number.isFinite(p.eixoX)||Math.abs(dx)<1e-6||!(p.largura>0))return null;
  const s=(p.eixoX-x)*L/dx,a=s-p.largura/2,b=s+p.largura/2;
  if(a<0||b>L)return null;
  return {a,b,L,s};
}
function construirTerreno() {
  const c = cantosTerreno(), t = P.casa.terreno;
  if (!c) return false;
  const l = new Lote(); l.face(c.map(([x,z])=>[x,nivelSolo(),z]),[0,1,0]);
  const piso = l.malha(P.mats.get('grama')); piso.receiveShadow = true; G.chao.add(piso);
  const e = t.muro.espessura, h = t.muro.altura, mat = P.mats.get(t.muro.material);
  for(let i=0;i<4;i++){
    const [x,z]=c[i], [xx,zz]=c[(i+1)%4], dx=xx-x,dz=zz-z,L=Math.hypot(dx,dz);
    const p=(t.muro.portoes||[]).find(p=>(i===0&&p.lado==='frente')||(i===2&&p.lado==='fundos'));
    const v=vaoPortaoTerreno(c,i,p),solo=nivelSolo();
    // Same wall centreline and outside offset as before; corner overlap only at lot corners.
    const g=new THREE.Group();g.position.set(x+dz/L*e/2,solo,z-dx/L*e/2);g.rotation.y=-Math.atan2(dz,dx);G.muro.add(g);
    const box=(a,b,y0,y1,depth,material,zc=0)=>{
      if(b<=a||y1<=y0)return;
      const me=new THREE.Mesh(new THREE.BoxGeometry(b-a,y1-y0,depth),material);
      me.geometry.userData.descartavel=true;me.position.set((a+b)/2,(y0+y1)/2,zc);me.castShadow=me.receiveShadow=true;g.add(me);return me;
    };
    if(!v){box(-e/2,L+e/2,0,h,e,mat);continue;}
    box(-e/2,v.a,0,h,e,mat);box(v.b,L+e/2,0,h,e,mat);
    const H=Math.min(h,p.altura||h),wood=P.mats.get(p.material||'madeira-mel'),metal=P.mats.get('metal-preto'),gap=1.2,mid=v.s,base=3;
    // Closed double leaf: visual mock-up, not hardware or structural design.
    for(const [a,b] of [[v.a+gap,mid-gap/2],[mid+gap/2,v.b-gap]]){
      const n=Math.ceil((b-a)/14),w=(b-a)/n;
      for(let j=0;j<n;j++)box(a+j*w+.12,a+(j+1)*w-.12,base,H,5,wood);
      for(const yy of [base+8,H-13])box(a,b,yy,yy+5,7,wood);
    }
    for(const xh of [mid-8,mid+8])box(xh-1.5,xh+1.5,H*.43,H*.53,10,metal);
  }
  return true;
}
// Cobertura ilustrativa: telha americana Santana em todas as águas; unidades em cm.
// Alturas de referência do proprietário: 310 (quartos), 440 (central), 370 (apoio varanda).
let materialFechamentoExterno=null;
// Mesma geometria e material para pilastras em vista cortada, completa e com cobertura.
function construirPilastrasVaranda(grupo,h){
 const p=P.casa.varanda?.pilares;if(!p||h<=0)return;
 const r=(p.secao||P.casa.telhado.varanda.pilarSecao)/2;
 const M=new Montagem({mats:P.mats},grupo),rev=p.revestimento,e=Math.max(0,rev?.espessura||0),R=r+e,y0=P.casa.varanda.nivelPiso??0;
 for(const [x,z] of p.posicoes||[]){
  // Núcleo estrutural de 20 cm: a cerâmica e sua argamassa não fazem parte dessa dimensão.
  M.cx(x-r,x+r,y0,h,z-r,z+r,p.material||'cimento-varanda');
  if(e>0&&rev?.material){
   M.cx(x-R,x-r,y0,h,z-R,z+R,rev.material);
   M.cx(x+r,x+R,y0,h,z-R,z+R,rev.material);
   M.cx(x-r,x+r,y0,h,z-R,z-r,rev.material);
   M.cx(x-r,x+r,y0,h,z+r,z+R,rev.material);
  }
 }

}
function construirTelhado(){
  limpar(G.telhado);
  const rustica=acabamentoJ1!=='original';
  const telha=new THREE.MeshStandardMaterial({color:0xb99a77,roughness:.9,side:THREE.DoubleSide});
  const base=new THREE.MeshStandardMaterial({color:0x927455,roughness:.92,side:THREE.DoubleSide});
  const madeira=new THREE.MeshStandardMaterial({color:rustica?0x78402b:0x73553d,roughness:.9});
  const concreto=new THREE.MeshStandardMaterial({color:0xd5d1c8,roughness:.9});
  for(const m of [telha,base,madeira,concreto])m.userData.descartavel=true;
  const rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  function mesh(pos,mat){
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.computeVertexNormals();g.userData.descartavel=true;
    const m=new THREE.Mesh(g,mat);m.castShadow=m.receiveShadow=true;G.telhado.add(m);return m;
  }
  function triangulo(arr,p){for(let i=1;i<p.length-1;i++)arr.push(...p[0],...p[i],...p[i+1]);}
  function barra(a,b,largura,altura,mat){
    const d=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)),g=new THREE.BoxGeometry(largura,altura,d.length());g.userData.descartavel=true;
    const m=new THREE.Mesh(g,mat);m.position.set(...a).addScaledVector(d,.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),d.normalize());m.castShadow=m.receiveShadow=true;G.telhado.add(m);
  }
  function agua(poly,h,eixo,semBorda=[],social=false){
    // Telhas em fiadas, perfil ondulado aproximado; recorte no encontro das águas.
    const uv=poly.map(([x,z])=>eixo==='x'?[z,x]:[x,z]);
    const us=uv.map(p=>p[0]),vs=uv.map(p=>p[1]);
    const u0=Math.min(...us),u1=Math.max(...us),v0=Math.min(...vs),v1=Math.max(...vs);
    const orient=Math.sign(uv.reduce((a,p,i)=>{const q=uv[(i+1)%uv.length];return a+p[0]*q[1]-q[0]*p[1]},0));
    function clip(p){
      for(let i=0;i<uv.length&&p.length;i++){
        const a=uv[i],b=uv[(i+1)%uv.length],f=q=>orient*((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]));
        const out=[];for(let j=0;j<p.length;j++){const q=p[j],r=p[(j+1)%p.length],fq=f(q),fr=f(r);if(fq>=0)out.push(q);if((fq>=0)!==(fr>=0)){const t=fq/(fq-fr);out.push([q[0]+(r[0]-q[0])*t,q[1]+(r[1]-q[1])*t]);}}p=out;
      }return p;
    }
    const xyz=(u,v,k=0)=>{const x=eixo==='x'?v:u,z=eixo==='x'?u:v;return [x,h(x,z)+k,z];};
    const under=[];triangulo(under,poly.map(([x,z])=>[x,h(x,z)-3,z]));const fundo=mesh(under,base);if(social)fundo.userData.fundoSocial=true;
    const arr=[],du=25,dv=34;
    for(let u=u0;u<u1;u+=du)for(let v=v0;v<v1;v+=dv){
      for(let j=0;j<6;j++){
        const lo=u+j*du/6,hi=u+(j+1)*du/6;
        const p=clip([[lo,v],[hi,v],[hi,Math.min(v+dv-0.8,v1)],[lo,Math.min(v+dv-0.8,v1)]]);
        if(p.length<3)continue;
        triangulo(arr,p.map(([a,b])=>xyz(a,b,1.5+3*Math.pow(Math.sin(Math.PI*(a-u)/du),2)+1*(1-(b-v)/dv))));
      }
    }
    mesh(arr,telha);
    for(let i=0;i<poly.length;i++){if(semBorda.includes(i))continue;const a=poly[i],b=poly[(i+1)%poly.length];barra([a[0],h(...a)-5,a[1]],[b[0],h(...b)-5,b[1]],rustica?3:7,rustica?14:12,madeira);}
  }
  // Fechamento exterior acima da parede original, apenas quando a cobertura está visível.
  function fechamento(a,b,h,baixo,mat){
    const p=[[a[0],baixo,a[1]],[b[0],baixo,b[1]],[b[0],h(...b)-5,b[1]],[a[0],h(...a)-5,a[1]]];
    const arr=[];triangulo(arr,p);mesh(arr,mat);
  }
  const fachada=P.mats.get(P.casa.acabamentos.fachada||'fachada-verde');
  const fechamentoExterno=new THREE.MeshStandardMaterial({color:fachada.color,roughness:.9,side:THREE.DoubleSide});
  fechamentoExterno.userData.descartavel=true; materialFechamentoExterno=fechamentoExterno;
  // Cotas configuráveis em dados/casa.json. Valores em centímetros.
  const cfg=P.casa.telhado;
  const D=cfg.dormitorios,S=cfg.social,A=cfg.servico,V=cfg.varanda,B=cfg.beiral;
  const interp=(x,x0,x1,y0,y1)=>y0+(x-x0)*(y1-y0)/(x1-x0);
  const q=(x,z)=>interp(x,-15,440,D.planoExterno,D.planoCentral);
  const c=(x,z)=>interp(x,440,905,S.planoCentral,S.planoExterno);
  const paredeQ=(x,z)=>interp(x,-15,440,D.alvenariaExterna,D.alvenariaCentral);
  const paredeC=(x,z)=>interp(x,440,905,S.alvenariaCentral,S.alvenariaExterna);
  const serv=(x,z)=>A.alturaApoioInterno-(x-905)*A.inclinacaoPercentual/100;
  const lateral=(x,z)=>interp(x,905,1205+B,V.alturaApoioInterno,V.alturaPlanoCantoExterno);
  const frente=(x,z)=>interp(z,1415,1615+B,V.alturaApoioInterno,V.alturaPlanoCantoExterno);
  agua(rect(-15-B,440,-15-B,1565+B),q,'x');
  agua(rect(440-B,905+B,355-B,1415+B),c,'x',[],true);
  agua(rect(905,1205+B,355-B,A.limiteFrente),serv,'x');
  // Único encontro intencional: espigão da varanda, com alturas idênticas.
  agua([[905,A.limiteFrente+A.juntaVaranda],[1205+B,A.limiteFrente+A.juntaVaranda],[1205+B,1615+B],[905,1415]],lateral,'x',[2]);
  agua([[440-B,1415],[905,1415],[1205+B,1615+B],[440-B,1615+B]],frente,'z',[1]);
  barra([905,V.alturaApoioInterno+4,1415],[1205+B,V.alturaPlanoCantoExterno+4,1615+B],13,9,telha);
  // Cobertura individual e canteiro da janela frontal J1; independentes do telhado principal.
  const janela=P.malha.vaos.find(v=>v.a.id==='J1'&&v.r);
  if(janela?.a.telhadoDecorativo){
    const a=janela.a,cfg=rustica?{...a.telhadoDecorativo,largura:270,avanco:80}:a.telhadoDecorativo,r=janela.r,cx=(r.x0+r.x1)/2,z=janela.sala.z1+P.casa.espessuraParede;
    const x0=cx-cfg.largura/2,x1=cx+cfg.largura/2,z1=z+cfg.avanco,h=(x,zz)=>cfg.alturaApoio-(zz-z)*cfg.inclinacaoPercentual/100;
    if(rustica)embasamento(THREE,G.chao,janela,P.casa,acabamentoJ1);
    const mad=rustica?madeira:P.mats.get(cfg.materialMadeira||'madeira-mel'),escuro=P.mats.get('metal-preto');
    agua(rect(x0,x1,z,z1),h,'z',[0]);
    // Rufo junto à parede; viga frontal e caibros aparentes.
    barra([x0,cfg.alturaApoio+1,z+1],[x1,cfg.alturaApoio+1,z+1],3,6,escuro);
    barra([x0+4,h(x0,z1-7)-11,z1-7],[x1-4,h(x1,z1-7)-11,z1-7],9,13,mad);
    for(let x=x0+9;x<=x1-5;x+=35)barra([x,h(x,z)-8,z+2],[x,h(x,z1)-8,z1-2],5,9,mad);
    for(const x of [x0+11,x1-11]){
      barra([x,cfg.alturaApoio-15,z+3],[x,cfg.alturaApoio-77,z+3],rustica?10:8,8,mad);
      barra([x,cfg.alturaApoio-70,z+5],[x,h(x,z1-14)-15,z1-14],rustica?10:8,10,mad);
    }
    if(a.jardineira){
      const p=a.jardineira,g=new THREE.Group();g.position.set(cx-p.largura/2,P.casa.calcada?.nivelAlaDormitorios??0,z+p.afastamento);G.chao.add(g);
      const M=new Montagem({mats:P.mats},g),W=p.largura,D=p.profundidade,H=p.altura,b=5;
      const borda='jardineira-fachada',terra='jardineira-terra';
      M.cx(0,W,0,H,0,b,borda);M.cx(0,W,0,H,D-b,D,borda);M.cx(0,b,0,H,b,D-b,borda);M.cx(W-b,W,0,H,b,D-b,borda);
      M.cx(b,W-b,H-5,H-4,b,D-b,terra);
      for(const [x0,x1,z0,z1] of [[0,W,0,b+1],[0,W,D-b-1,D],[0,b+1,b+1,D-b-1],[W-b-1,W,b+1,D-b-1]])M.cx(x0,x1,H,H+2,z0,z1,borda);
      let seed=43219;const rng=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
      // Folhagem baixa, flores claras com detalhes rosa e amarelo, sem cobrir o vidro.
      for(let i=0;i<11;i++){
        const x=12+i*(W-24)/10,zz=D*.48+(rng()-.5)*13,y=H+9+rng()*8;
        for(let k=0;k<6;k++){
          const f=k*2.39996,rr=4+rng()*5,leaf=M.esfera(x+Math.cos(f)*rr,y+(rng()-.3)*8,zz+Math.sin(f)*rr,7,k%2?'portal-folha-clara':'portal-folha-escura',{escala:[1,.65,.8]});if(leaf)leaf.rotation.y=f;
        }
        for(let k=0;k<3;k++){
          const f=k*2.39996,xx=x+Math.cos(f)*5,zz2=zz+Math.sin(f)*6,yy=y+8+rng()*9,col=k===0?'portal-flor':i%4===0?'jardineira-flor-amarela':'jardineira-flor-rosa';
          M.cil(xx,zz2,H-3,yy-H+3,.4,'portal-folha-escura',{seg:6});
          for(let n=0;n<5;n++){const f=n*2*Math.PI/5;M.esfera(xx+Math.cos(f)*2.4,yy,zz2+Math.sin(f)*2.4,1.8,col,{escala:[1,.65,1],sombra:false});}
          M.esfera(xx,yy+.8,zz2,1.15,'jardineira-flor-amarela',{sombra:false});
        }
      }
      fundir(g);
    }
  }
  // Lanternas pendentes clássicas, com corpo e ferragens iguais em linguagem às arandelas P1.
  const pend=P.casa.varanda?.pendentes;
  if(pend)for(const p of pend.posicoes){
    const teto=(p.agua==='frente'?frente(p.x,p.z):lateral(p.x,p.z))-10,base=pend.alturaInferior;
    if(teto<base+40)continue;
    const g=new THREE.Group();g.position.set(p.x,base,p.z);G.telhado.add(g);const M=new Montagem({mats:P.mats},g),m='metal-preto';
    // Canopla, corrente e aro; a corrente se ajusta à inclinação de cada água.
    M.cil(0,0,teto-base-2,2,5,m,{seg:16});M.cil(0,0,36,teto-base-38,.55,m,{seg:12});
    for(let y=38;y<teto-base-3;y+=4){M.cx(-.8,.8,y,y+2,-.6,.6,m,{sombra:false});}
    M.esfera(0,35,0,2,m);M.cil(0,0,27,7,9,m,{rTopo:2.2,seg:4});M.cil(0,0,25,2,9.2,m,{seg:4});
    M.cil(0,0,6,19,6.2,'vidro',{rTopo:8.3,seg:4,sombra:false});
    for(const x of [-1,1])for(const z of [-1,1]){const S=M.sub(x*5,6,z*5);const b=S.cx(-.5,.5,0,19,-.5,.5,m);if(b){b.rotation.z=-x*.035;b.rotation.x=z*.035;}}
    M.cil(0,0,4,2,6.8,m,{seg:4});M.cil(0,0,1,3,4.4,m,{rTopo:6.8,seg:4});M.esfera(0,1,0,1.3,m);
    M.cil(0,0,7,5,1.5,m,{seg:12});M.esfera(0,14,0,2.3,'portal-lampada',{escala:[.75,1.8,.75],sombra:false});
    fundir(g);
  }
  // Fechamento contínuo da fachada até a face inferior da cobertura.
  // A faixa entre a alvenaria e as telhas é acabamento de parede, não madeira.
  function fecharAteTelha(a,b,p,h){
    fechamento(a,b,(x,z)=>h(x,z)+2,290,fechamentoExterno);
  }
  for(const [a,b] of [[[-15,-15],[-15,1565]],[[-15,-15],[440,-15]],[[-15,1565],[440,1565]],[[440,-15],[440,355]],[[440,1415],[440,1565]]])fecharAteTelha(a,b,paredeQ,q);
  for(const [a,b] of [[[440,355],[905,355]],[[440,1415],[905,1415]],[[440,355],[440,1415]],[[905,355],[905,800]]])fecharAteTelha(a,b,paredeC,c);
  fecharAteTelha([905,800],[905,1415],()=>V.alvenariaApoio,c);
  for(const [a,b] of [[[905,355],[1205,355]],[[1205,355],[1205,800]],[[905,800],[1205,800]]])fechamento(a,b,serv,300,fechamentoExterno);
  const madeiraEstrutural=new THREE.MeshStandardMaterial({color:0x88482e,roughness:.38,metalness:0});
  madeiraEstrutural.userData.descartavel=true;
  // Madeiramento ilustrativo, sem dimensionamento estrutural.
  for(const z of [370,885,1400])barra([447,c(447,z)-39,z],[898,c(898,z)-39,z],8,30,madeiraEstrutural);
  for(const x of [447,595,750,898])barra([x,c(x,355)-17,355],[x,c(x,1415)-17,1415],7,15,madeiraEstrutural);
  for(let i=0;i<26;i++){const z=355+i*1060/25;barra([440-B,c(440-B,z)-7,z],[905+B,c(905+B,z)-7,z],3,5,madeiraEstrutural);}
  for(let i=0;i<37;i++){const z=-15+i*1580/36;barra([-15-B,q(-15-B,z)-7,z],[440,q(440,z)-7,z],3,5,madeiraEstrutural);}
  for(let i=0;i<12;i++){const z=355+i*435/11;barra([905,serv(905,z)-7,z],[1205+B,serv(1205+B,z)-7,z],3,5,madeiraEstrutural);}
  const h=V.alturaTopoViga-V.alturaViga;
  construirPilastrasVaranda(G.telhado,h);
  const yV=V.alturaTopoViga-V.alturaViga/2;
  barra([1195,yV,800],[1195,yV,1615],12,V.alturaViga,madeiraEstrutural);
  barra([440,yV,1605],[1205,yV,1605],12,V.alturaViga,madeiraEstrutural);
  // Caibros da varanda recortados no espigão, acima das vigas.
  for(let i=0;i<18;i++){const z=810+i*(1665-810)/17;const x0=z<=1415?905:905+(z-1415)*350/250;if(x0<1255-1)barra([x0,lateral(x0,z)-7,z],[1255,lateral(1255,z)-7,z],3,5,madeiraEstrutural);}
  for(let i=0;i<13;i++){const x=390+i*(1255-390)/12;const z0=x<=905?1415:1415+(x-905)*250/350;if(z0<1665-1)barra([x,frente(x,z0)-7,z0],[x,frente(x,1665)-7,1665],3,5,madeiraEstrutural);}
}
// Calçada perimetral por união de retângulos reais da implantação, incluindo varandas.
function retangulosCalcada(casa,malha){
 const cfg=casa.calcada;if(!cfg)return [];
 const t=casa.espessuraParede,w=cfg.largura,rs=malha.salas.map(s=>{const e=s.aberto?0:t;return [s.x0-e,s.x1+e,s.z0-e,s.z1+e];});
 // A ala íntima constitui um único volume contínuo, sem interrupções nas divisões dos quartos.
 if(cfg.alaDormitoriosContinua){
   const ids=new Set(['closet','suite','banho-suite','suite-entrada','banho-social','corredor','quarto2','quarto1']);
   const ala=malha.salas.filter(s=>ids.has(s.id));
   if(ala.length)rs.push([Math.min(...ala.map(s=>s.x0))-t,Math.max(...ala.map(s=>s.x1))+t,Math.min(...ala.map(s=>s.z0))-t,Math.max(...ala.map(s=>s.z1))+t]);
 }
 const ext=rs.map(([x0,x1,z0,z1])=>[x0-w,x1+w,z0-w,z1+w]);
 const j=malha.vaos.find(v=>v.a.id==='J1'&&v.r),p=j?.a.jardineira;
 const jardim=p?[(j.r.x0+j.r.x1-p.largura)/2,(j.r.x0+j.r.x1+p.largura)/2,j.sala.z1+t+p.afastamento,j.sala.z1+t+p.afastamento+p.profundidade]:null;
 const all=[...rs,...ext,...(jardim?[jardim]:[])],xs=[...new Set(all.flatMap(r=>r.slice(0,2)))].sort((a,b)=>a-b),zs=[...new Set(all.flatMap(r=>r.slice(2,4)))].sort((a,b)=>a-b);
 const dentro=(x,z,r)=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3],out=[];
 for(let k=0;k<zs.length-1;k++){const z=(zs[k]+zs[k+1])/2;let ini=null;for(let i=0;i<xs.length-1;i++){const x=(xs[i]+xs[i+1])/2,on=ext.some(r=>dentro(x,z,r))&&!rs.some(r=>dentro(x,z,r))&&!(jardim&&dentro(x,z,jardim));if(on&&ini===null)ini=xs[i];if(ini!==null&&(!on||i===xs.length-2)){const fim=on?xs[i+1]:xs[i];if(fim>ini)out.push([ini,fim,zs[k],zs[k+1]]);ini=null;}}}
 // Une trechos contíguos de mesma largura: a lateral longa vira uma faixa única.
 const merged=[];
 for(const r of out){const last=merged.find(q=>q[0]===r[0]&&q[1]===r[1]&&q[3]===r[2]);if(last)last[3]=r[3];else merged.push([...r]);}
 return merged;
}
// Níveis independentes de piso, calçada da ala íntima e solo.
function limitesAlaIntima(casa,malha){
 const ids=new Set(['closet','suite','banho-suite','suite-entrada','banho-social','corredor','quarto2','quarto1']),s=malha.salas.filter(s=>ids.has(s.id)),e=casa.espessuraParede;
 return s.length?[Math.min(...s.map(s=>s.x0))-e,Math.max(...s.map(s=>s.x1))+e,Math.min(...s.map(s=>s.z0))-e,Math.max(...s.map(s=>s.z1))+e]:null;
}
function retangulosCalcadaComNivel(casa,malha){
 const cfg=casa.calcada,b=limitesAlaIntima(casa,malha),w=cfg.largura,z=b?[b[0]-w,b[1]+w,b[2]-w,b[3]+w]:null,out=[];
 for(const r of retangulosCalcada(casa,malha)){
  const X=[...new Set([r[0],r[1],...([...(b?b.slice(0,2):[]),...(z?z.slice(0,2):[])].filter(x=>x>r[0]&&x<r[1]))])].sort((a,b)=>a-b),Z=[...new Set([r[2],r[3],...([...(b?b.slice(2,4):[]),...(z?z.slice(2,4):[])].filter(x=>x>r[2]&&x<r[3]))])].sort((a,b)=>a-b);
  for(let i=0;i<X.length-1;i++)for(let k=0;k<Z.length-1;k++){
   const x=(X[i]+X[i+1])/2,zz=(Z[k]+Z[k+1])/2,intima=z&&x>z[0]&&x<z[1]&&zz>z[2]&&zz<z[3];
   out.push([X[i],X[i+1],Z[k],Z[k+1],intima?(cfg.nivelAlaDormitorios??0):(cfg.nivelRelativoPiso??0),!!intima]);
  }
 }
 return out;
}
function alturaCalcada(casa,b,r,x,z){
 const d=r[5]&&b?Math.max(0,b[0]-x,x-b[1],b[2]-z,z-b[3]):0;
 return r[4]-Math.min(casa.calcada.largura,d)*(casa.calcada.caimentoAlaDormitorios??0)/100;
}
function jardimComNivel(casa,malha){
 const j=malha.vaos.find(v=>v.a.id==='J1'&&v.r),p=j?.a.jardineira;
 return p?[(j.r.x0+j.r.x1-p.largura)/2,(j.r.x0+j.r.x1+p.largura)/2,j.sala.z1+casa.espessuraParede+p.afastamento,j.sala.z1+casa.espessuraParede+p.afastamento+p.profundidade,casa.calcada?.nivelAlaDormitorios??0,false]:null;
}
function segmentosEmbasamento(casa,malha,calcadas){
 const solo=nivelSolo(casa),t=casa.espessuraParede,b=limitesAlaIntima(casa,malha);
 const casaRects=malha.salas.map(s=>{const e=s.aberto?0:t;return [s.x0-e,s.x1+e,s.z0-e,s.z1+e,s.aberto?(casa.varanda?.nivelPiso??0):0,false];});
 const jardim=jardimComNivel(casa,malha),all=[...casaRects,...calcadas,...(jardim?[jardim]:[])];
 const X=[...new Set(all.flatMap(r=>r.slice(0,2)))].sort((a,b)=>a-b),Z=[...new Set(all.flatMap(r=>r.slice(2,4)))].sort((a,b)=>a-b);
 const dentro=(x,z,r)=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3];
 const cells=X.slice(0,-1).map((x,i)=>Z.slice(0,-1).map((z,k)=>all.find(r=>dentro((x+X[i+1])/2,(z+Z[k+1])/2,r))));
 const height=(r,x,z)=>r?alturaCalcada(casa,b,r,x,z):solo,out=[];
 for(let i=0;i<X.length-1;i++)for(let k=0;k<Z.length-1;k++){
  const r=cells[i][k];if(!r)continue;
  for(const [di,dk] of [[-1,0],[1,0],[0,-1],[0,1]]){
   const n=cells[i+di]?.[k+dk],f=di?(di>0?X[i+1]:X[i]):(dk>0?Z[k+1]:Z[k]),a=di?Z[k]:X[i],bb=di?Z[k+1]:X[i+1],mid=(a+bb)/2,dir=di||dk;
   const H=(r,u)=>di?height(r,f,u):height(r,u,f);
   if(H(r,mid)<=H(n,mid)+.001)continue;
   const hi0=H(r,a),hi1=H(r,bb),lo0=Math.min(hi0,H(n,a)),lo1=Math.min(hi1,H(n,bb));
   out.push([di?'x':'z',f,a,bb,lo0,lo1,hi0,hi1,dir]);
  }
 }
 return out;
}
function construirCalcada(){
 const cfg=P.casa.calcada;if(!cfg)return;
 const l=new Lote(),emb=new Lote(),calcadas=retangulosCalcadaComNivel(P.casa,P.malha),jardim=jardimComNivel(P.casa,P.malha),b=limitesAlaIntima(P.casa,P.malha);
 for(const r of [...calcadas,...(jardim?[jardim]:[])]){
  const [x0,x1,z0,z1]=r,[pts]=faceY(0,x0,x1,z0,z1,1);
  for(const p of pts)p[1]=alturaCalcada(P.casa,b,r,p[0],p[2]);
  const u=pts[1].map((v,i)=>v-pts[0][i]),v=pts[3].map((v,i)=>v-pts[0][i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],len=Math.hypot(...n);
  l.face(pts,n.map(v=>v/len));
 }
 for(const [e,f,a,bb,l0,l1,h0,h1,d] of segmentosEmbasamento(P.casa,P.malha,calcadas)){
  const [pts,n]=(e==='x'?faceX:faceZ)(f,a,bb,0,1,d);
  for(const p of pts){const t=((e==='x'?p[2]:p[0])-a)/(bb-a);p[1]=p[1]===0?l0+(l1-l0)*t:h0+(h1-h0)*t;}
  emb.face(pts,n);
 }
 const mat=P.mats.get(cfg.material).clone();mat.polygonOffset=true;mat.polygonOffsetFactor=-2;mat.polygonOffsetUnits=-2;mat.userData.descartavel=true;
 const m=l.malha(mat);m.name='Calçada 50 cm · caimento';m.receiveShadow=true;G.chao.add(m);
 const bm=emb.malha(P.mats.get(cfg.material));bm.name='Embasamento e degraus';bm.castShadow=bm.receiveShadow=true;G.chao.add(bm);
}
// Jardim lateral leve: leito mineral, pisadas e vegetação baixa fora da calçada.
function plantaJardimLateral(casa,malha){
 const cfg=casa.jardimLateral;if(!cfg)return null;
 const b=limitesAlaIntima(casa,malha),w=casa.calcada.largura;if(!b)return null;
 const x1=b[0]-w-cfg.recuoCalcada,x0=x1-cfg.largura,z0=b[2]+cfg.recuoExtremos,z1=b[3]-cfg.recuoExtremos;
 const pisadas=[];for(let z=z0+cfg.pisadaComprimento/2+5;z+cfg.pisadaComprimento/2<z1-5;z+=cfg.passo)pisadas.push([(x0+x1)/2,z]);
 return {x0,x1,z0,z1,pisadas};
}
function construirJardimLateral(){
 const cfg=P.casa.jardimLateral,j=plantaJardimLateral(P.casa,P.malha);if(!cfg||!j)return;
 const {x0,x1,z0,z1,pisadas}=j,y=nivelSolo()+.3,g=new THREE.Group();g.name='Jardim lateral drenante';G.chao.add(g);
 const M=new Montagem({mats:P.mats},g);
 // Pedriscos e bordas rasas sem formar barragem entre a calçada e o jardim.
 M.cx(x0,x1,y-.5,y+.15,z0,z1,cfg.materialPedriscos);
 M.cx(x0-1.5,x0,y-.5,y+.15,z0,z1,'jardim-borda');
 M.cx(x1,x1+1.5,y-.5,y+.15,z0,z1,'jardim-borda');
 for(const [x,z] of pisadas){
  const a=cfg.pisadaLargura/2,b=cfg.pisadaComprimento/2;
  M.cx(x-a,x+a,y-.5,y+1.3,z-b,z+b,cfg.materialPisadas);
 }
 // Pedras discretas de geometria instanciada, em tons variados, apenas fora das pisadas.
 let seed=5319;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const geo=new THREE.IcosahedronGeometry(1,0);geo.userData.descartavel=true;
 const material=new THREE.MeshStandardMaterial({color:0xffffff,roughness:1});material.userData.descartavel=true;
 const n=Math.ceil((z1-z0)*cfg.largura/47),stones=new THREE.InstancedMesh(geo,material,n),obj=new THREE.Object3D(),color=new THREE.Color(),cores=['#eee5d2','#d5c5a9','#c2af91','#e3d3b7','#b7aa95'];let count=0;
 for(let i=0;i<n*2&&count<n;i++){
  const x=x0+2+rand()*(x1-x0-4),z=z0+2+rand()*(z1-z0-4);
  if(pisadas.some(([px,pz])=>Math.abs(x-px)<cfg.pisadaLargura/2+2&&Math.abs(z-pz)<cfg.pisadaComprimento/2+2))continue;
  const r=.65+rand()*1.15;obj.position.set(x,y+.05,z);obj.rotation.set(0,rand()*6.283,rand()*.3);obj.scale.set(r*(1+rand()*.5),r*.55,r);obj.updateMatrix();stones.setMatrixAt(count,obj.matrix);stones.setColorAt(count,color.set(cores[Math.floor(rand()*cores.length)]));count++;
 }
 stones.count=count;stones.receiveShadow=true;g.add(stones);
 // Pequenos grupos ornamentais no lado externo, afastados da parede e da passagem.
 for(let z=z0+95;z<z1-60;z+=210){
  const x=x0+10;
  for(let k=0;k<9;k++){const ang=k*2.39996,rr=3+rand()*6,leaf=M.esfera(x+Math.cos(ang)*rr,y+5+rand()*7,z+Math.sin(ang)*rr,4.8,k%2?'portal-folha-clara':'portal-folha-escura',{escala:[.65,1.6,.65],sombra:false});if(leaf)leaf.rotation.z=(rand()-.5)*.7;}
  for(let k=0;k<3;k++){const zz=z+(k-1)*5;M.esfera(x,y+15+rand()*3,zz,1.8,'portal-flor',{sombra:false});}
 }
 fundir(g);
}
function construirCasca(somenteParedes=false) {
  for (const n of somenteParedes?['baixas','altas','salas']:['chao', 'muro', 'pisos', 'baixas', 'altas', 'salas', 'varandaBaixa', 'varandaAlta']) limpar(G[n]);
  const casa = P.casa, H = casa.peDireito, corte = num(casa.corteMaquete, 110), m = P.malha;
  const X0 = m.X[0], X1 = m.X[m.X.length - 1], Z0 = m.Z[0], Z1 = m.Z[m.Z.length - 1];
  if(!somenteParedes){
  if (!construirTerreno()) { const l = new Lote(), [pts, n] = faceY(nivelSolo(), X0 - 2500, X1 + 2500, Z0 - 2500, Z1 + 2500, 1); l.face(pts, n); const me = l.malha(P.mats.get('grama')); me.receiveShadow = true; G.chao.add(me); }
  construirCalcada();construirJardimLateral();
  for (const s of m.salas) {
    const l = new Lote(), [pts, n] = faceY(s.aberto?(casa.varanda?.nivelPiso??0):0, s.x0, s.x1, s.z0, s.z1, 1); l.face(pts, n);
    const me = l.malha(P.mats.get(pisoDe(s.id))); me.receiveShadow = true; me.userData.comodo = s.id; G.pisos.add(me);
  }
  }
  const fb = facesParedes(m, corte), fa = facesParedes(m, H);
  if(!somenteParedes)G.pisos.add(lotear(fa.filter(f => f.classe === 'soleira' || f.classe === 'planta')));
  const parede = f => f.classe !== 'soleira' && f.classe !== 'planta';
  G.baixas.add(lotear(fb.filter(parede), true));
  G.altas.add(lotear(fa.filter(parede), true));
  P.cascaSala = {};
  for (const s of m.salas) {
    const g = new THREE.Group(), extras = {};
    const peles=fa.filter(f => (f.classe === 'pele' || f.classe === 'fachada') && f.sala === s.id);
    g.add(lotear(peles.filter(f=>!cortaDivisoria(f)),true));
    const divisoria=agruparDivisorias(peles);g.add(...Object.values(divisoria));
    const extrasDiv={};
    for (const lado of LADOS) {
      const fs=fa.filter(f => ['vao', 'topo', 'peitoril', 'verga'].includes(f.classe) && f.lados.some(l => l.sala === s.id && l.lado === lado));
      extras[lado]=lotear(fs.filter(f=>!cortaDivisoria(f)));
      extrasDiv[lado]=agruparDivisorias(fs);
      g.add(extras[lado],...Object.values(extrasDiv[lado]));
    }
    g.visible = false; G.salas.add(g); P.cascaSala[s.id] = { g, extras, divisoria, extrasDiv };
  }
  if(somenteParedes)return;
  construirTelhado();construirLuzesExternas();
  const v = casa.varanda;
  if (v && v.pilares) {
    const altura=P.casa.telhado.varanda.alturaTopoViga-P.casa.telhado.varanda.alturaViga;
    construirPilastrasVaranda(G.varandaBaixa,Math.min(corte,altura));
    construirPilastrasVaranda(G.varandaAlta,altura);
    const vg = v.vigas || {}, ha = num(vg.altura, 20), la = num(vg.largura, 12);
    for (const [xa, za, xb, zb] of vg.trechos || []) {
      const me = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(xb - xa) + la, ha, Math.abs(zb - za) + la), P.mats.get(vg.material || 'madeira-mel'));
      me.geometry.userData.descartavel = true; me.position.set((xa + xb) / 2, H - ha / 2, (za + zb) / 2); me.castShadow = true; G.varandaAlta.add(me);
    }
  }
}

// ---------- portas, vãos e janelas ----------
function construirEsquadrias(preservar=false) {
  ultimoLado='';
  const estados=new Map();for(const ab of P.aberturas){if(preservar)estados.set(ab.a.id,ab.g.userData.acoes.map(a=>a.alvo));for(const a of ab.g.userData.acoes)animando.delete(a);}
  limpar(G.esquadrias); limpar(G.arcos); P.aberturas = [];
  const t = P.casa.espessuraParede, ladosDe = {};
  for (const s of P.malha.salas) for (const ab of aberturasDaSala(P.malha, s)) (ladosDe[ab.a.id] = ladosDe[ab.a.id] || []).push({ sala: s.id, lado: ab.parede });
  for (const v of P.malha.vaos) {
    if (!v.r) continue;
    const a = v.a, g = new THREE.Group(), mx = matrizAbertura(a, v.r, v.sala);
    g.matrixAutoUpdate = false; g.matrix.copy(mx); g.matrixWorldNeedsUpdate = true;
    const M = new Montagem({ mats: P.mats }, g);
    let arcos = [];
    try { arcos = construirAbertura(M, a.id==="J1"&&acabamentoJ1!=="original"?{...a,molduraExterna:{...a.molduraExterna,largura:10}}:a, a.largura, t); fundir(g); } catch (e) { console.error('Abertura', a.id, e); }
    if(preservar&&estados.has(a.id))M.acoes.forEach((ac,i)=>{const v=estados.get(a.id)[i];if(v!==undefined){ac.v=ac.alvo=v;ac.aplicar(v);}});
    g.userData = { abertura: a, acoes: M.acoes };
    G.esquadrias.add(g);
    for (const pts of arcos) {
      const geo = new THREE.BufferGeometry().setFromPoints(pts.map(([x, z]) => new THREE.Vector3(x, 0.9, z))); geo.userData.descartavel = true;
      const ln = new THREE.Line(geo, matArco); ln.matrixAutoUpdate = false; ln.matrix.copy(mx); ln.matrixWorldNeedsUpdate = true; G.arcos.add(ln);
    }
    P.aberturas.push({ a, r: v.r, g, lados: ladosDe[a.id] || [{ sala: a.comodo, lado: a.parede }] });
  }
}

// ---------- visão geral: blocos simples e pontos técnicos ----------
let discoTex = null;
function texturaDisco() {
  if (discoTex) return discoTex;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 26, 0, 7); g.fill(); g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.55)'; g.stroke();
  return (discoTex = new THREE.CanvasTexture(c));
}
const COR_CAMADA = { eletrica: 0xc8412c, iluminacao: 0xd99a1c, hidraulica: 0x2f6fb0 };
// Visibilidade de inspeção, somente em memória. Nunca altera o inventário.
function ocultasEfetivas(pecas,raizes){
 const ids=new Set(raizes);
 let mudou=true;
 while(mudou){mudou=false;for(const p of pecas)if(p?.id&&!ids.has(p.id)&&(ids.has(p.sobre)||ids.has(p.dentroDe))){ids.add(p.id);mudou=true;}}
 return ids;
}
let ocultasVista=new Set();
function atualizarOcultasVista(){
 ocultasVista=ocultasEfetivas(Object.values(P.dados).flatMap(d=>d.pecas||[]),E.ocultas.keys());
}
function listaOcultas(){
 const todas=Object.entries(P.dados).flatMap(([com,d])=>(d.pecas||[]).filter(p=>p?.id).map(p=>({p,com}))),mapa=new Map(todas.map(o=>[o.p.id,o]));
 const raizes=[...E.ocultas.keys()];
 const grupos=raizes.map(id=>({id,ids:ocultasEfetivas(todas.map(o=>o.p),[id])}));
 return [...ocultasVista].map(id=>{
  const o=mapa.get(id),direta=E.ocultas.has(id),roots=grupos.filter(g=>g.ids.has(id)).map(g=>g.id);
  return {id,nome:o?.p.nome||E.ocultas.get(id)?.nome||id,comodo:P.malha.porId[o?.com]?.nome||E.ocultas.get(id)?.comodo||'Outro ambiente',direta,roots,dependencias:roots.filter(k=>k!==id).map(k=>mapa.get(k)?.p.nome||k)};
 });
}
function abrirOcultas(){
 fecharPaineis();$('#pOcultas').hidden=false;atualizarUI();
}
function mudarOcultas(){
 atualizarOcultasVista();
 if(E.sel?.tipo==='peca'&&ocultasVista.has(E.sel.id))E.sel=null;
 construirBlocos();atualizarVisibilidade();desenharSelecao();refazerRotulos();atualizarUI();
}
function construirBlocos() {
  limpar(G.blocos); limpar(G.pontos);
  const itens = [], pts = { eletrica: [], iluminacao: [], hidraulica: [] };
  for (const s of P.malha.salas) for (const r of P.res[s.id] || []) {
    if (!r.def || !r.env || ocultasVista.has(r.p.id)) continue;
    const e = r.env;
    if (r.def.camada === 'moveis' && r.def.colide) itens.push({ s, r });
    else if (pts[r.def.camada]) pts[r.def.camada].push(s.x + (e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, s.z + (e.z0 + e.z1) / 2);
  }
  if (itens.length) {
    const im = new THREE.InstancedMesh(geoCubo, matBloco, itens.length), mx = new THREE.Matrix4(), cor = new THREE.Color();
    itens.forEach(({ s, r }, i) => { const e = r.env; mx.makeScale(e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0).setPosition(s.x + (e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2, s.z + (e.z0 + e.z1) / 2); im.setMatrixAt(i, mx); im.setColorAt(i, cor.set(P.mats.corDe(materialPrincipal(r.p, r.def)))); });
    im.castShadow = im.receiveShadow = true; G.blocos.add(im);
  }
  for (const [cam, arr] of Object.entries(pts)) {
    if (!arr.length) continue;
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); geo.userData.descartavel = true;
    const p = new THREE.Points(geo, new THREE.PointsMaterial({ size: 11, sizeAttenuation: false, color: COR_CAMADA[cam], map: texturaDisco(), alphaTest: 0.4, transparent: true }));
    p.material.userData.descartavel = true; p.userData.camada = cam; G.pontos.add(p);
  }
}

// ---------- detalhe do cômodo ----------
// Alternativas VISUAIS, sem modificar os arquivos de arquitetura ou o cálculo técnico.
const MODELOS_PENDENTE={original:'Original · cúpula preta',tecido:'Tecido bege · par',vidro:'Vidro branco + madeira · par',linear:'Madeira linear · peça única'};
let modeloPendenteIlha='vidro';
// Coordenadas em cm, desde a esquerda e fundos de CADA ambiente.
// IDs de pontos existentes mantêm o comando físico de referência.
const sociaisTeto=['cozinha','jantar','estar'];
let TETOS={};
let tetoEstudo='original',acabamentoTeto='sobrepor';
function lerCenario(defaults){try{const p=JSON.parse(ler('casa-sitio/cenario-luz-v58')||'{}');return {layout:Object.hasOwn(TETOS,p.layout)?p.layout:defaults.layout,pendente:Object.hasOwn(MODELOS_PENDENTE,p.pendente)?p.pendente:defaults.pendente,acabamento:['sobrepor','embutido'].includes(p.acabamento)?p.acabamento:defaults.acabamento};}catch{return defaults;}}
function salvarCenario(){guardar('casa-sitio/cenario-luz-v58',JSON.stringify({layout:tetoEstudo,pendente:modeloPendenteIlha,acabamento:acabamentoTeto}));}
function registrosTeto(id,layoutId=tetoEstudo){
 const rs=P.res[id]||[],layout=TETOS[layoutId]?.[id];
 if(!layout)return rs;
 const ids=new Map(layout.map(q=>[q[0],q]));
 return rs.flatMap(r=>{
   if(!['spot','plafon'].includes(r.p.tipo)&&!(id==='jantar'&&r.p.id==='JAN-EST-L05'))return [r];
   const q=ids.get(r.p.id);if(!q)return [];
   const [_,x,z,lm]=q,diametro=lm>=4000?48:lm>=3300?40:35;
   const p={...r.p,tipo:'difuso-estudo',nome:'Difuso '+lm+' lm · prévia',daEsquerda:x,dosFundos:z,diametro,espessura:acabamentoTeto==='embutido'?1.2:4,lumens:lm,abertura:115,temperatura:id==='cozinha'?4000:3000};
   delete p.largura;delete p.profundidade;delete p.altura;
   const def=TIPOS['difuso-estudo'];return [{...r,p,def,env:resolver(p,P.malha.porId[id],def,P.forroDe(id))}];
 });
}
function opcoesTeto(){return Object.entries(TETOS).map(([k,v])=>'<option value="'+k+'" '+(k===tetoEstudo?'selected':'')+'>'+UI.esc(v.nome)+'</option>').join('');}
function textoTeto(){const n=sociaisTeto.reduce((n,id)=>n+registrosTeto(id).filter(r=>r.def?.camada==='iluminacao').length,0);return n+' luminárias cadastradas no vão social · novo projeto';}
function reconstruirEstudo(ids){
 painelWalk(null);
 for(const id of ids){const d=P.detalhe[id];if(!d)continue;
   const estados=new Map(d.pecas.map(pg=>[pg.userData.peca.id,(pg.userData.acoes||[]).map(a=>[a.v,a.alvo])]));
   construirDetalhe(id);
   for(const pg of P.detalhe[id].pecas){const saved=estados.get(pg.userData.peca.id)||[];for(const [i,a] of (pg.userData.acoes||[]).entries())if(saved[i]){[a.v,a.alvo]=saved[i];a.aplicar(a.v);if(a.v!==a.alvo)animando.add(a);}}
 }
 atualizarVisibilidade();luzNatural?.invalidate();pedir();
}
function atualizarTetoEstudo(){
 $('#walkTeto').value=tetoEstudo;$('#walkAcabamentoTeto').value=acabamentoTeto;$('#walkPendente').value=modeloPendenteIlha;salvarCenario();$('#walkTetoStatus').textContent=textoTeto();
}
function trocarTetoEstudo(v){
 if(!Object.hasOwn(TETOS,v)||v===tetoEstudo)return;
 tetoEstudo=v;atualizarTetoEstudo();reconstruirEstudo(sociaisTeto);
}
function trocarAcabamentoTeto(v){
 if(!['sobrepor','embutido'].includes(v)||v===acabamentoTeto)return;
 acabamentoTeto=v;atualizarTetoEstudo();if(tetoEstudo!=='original')reconstruirEstudo(sociaisTeto);
}
function comparacaoTeto(){
 const m=null; // resultados históricos removidos: perfil angular foi auditado na V52
 return '<label class="luz-room">Distribuição do teto<select id="luzTetoControl">'+opcoesTeto()+'</select></label><label class="luz-room">Acabamento<select id="luzAcabamentoControl"><option value="sobrepor" '+(acabamentoTeto==='sobrepor'?'selected':'')+'>Sobrepor fino</option><option value="embutido" '+(acabamentoTeto==='embutido'?'selected':'')+'>Embutido difuso</option></select></label><p class="sub">'+textoTeto()+(m?' · Média direta estimada sem Sol/pendentes: pia '+m[0]+' lx; bancada '+m[1]+' lx; ilha '+m[2]+' lx; entrada '+m[3]+' lx; atrás do sofá '+m[4]+' lx.':'')+'</p>';
}
const idsPendIlha=['COZ-L08','COZ-L09'];
function previaPendente(r,id){
 if(id!=='cozinha'||!idsPendIlha.includes(r.p.id)||modeloPendenteIlha==='original')return r;
 if(modeloPendenteIlha==='linear'&&r.p.id===idsPendIlha[1])return null;
 const p={...r.p,modeloPendente:modeloPendenteIlha,diametro:18,queda:70,temperatura:3000,lumens:450,nome:MODELOS_PENDENTE[modeloPendenteIlha]};
 if(modeloPendenteIlha==='linear')Object.assign(p,{largura:100,daEsquerda:240,queda:55,lumens:1400});
 return {...r,p,env:resolver(p,P.malha.porId[id],r.def,P.forroDe(id))};
}
function trocarPendenteIlha(modelo){
 if(!Object.hasOwn(MODELOS_PENDENTE,modelo)||modelo===modeloPendenteIlha)return;
 modeloPendenteIlha=modelo;$('#walkPendente').value=modelo;
 atualizarTetoEstudo();if(P.detalhe.cozinha)reconstruirEstudo(['cozinha']);
 if(!$('#pCenasCoz').hidden)renderCenasCoz();
 pedir();
}
// Oclusão por componente, sem alterar os envelopes de colisão nem a malha gráfica.
const moveisComOclusaoDetalhada=new Set(['sofa-biblioteca-8','sofa','conjunto-jantar-duas-opcoes','mesa','cadeira','banqueta']);
function capturarOclusores(pg){
 const parts=[];pg.traverse(o=>{if(!o.isMesh||!o.castShadow||!o.geometry)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;if(!b||b.isEmpty())return;
  o.updateMatrix();const box=b.clone().applyMatrix4(o.matrix),size=box.getSize(new THREE.Vector3());
  if(Math.min(size.x,size.y,size.z)<3||Math.max(size.x,size.y,size.z)<8)return;
  parts.push({group:o.parent,box});
 });return parts;
}
function caixasOclusao(pg){
 const out=[];for(const {group,box} of pg.userData.oclusores||[]){
  let o=group,chain=[],visible=true;
  while(o&&o!==pg){if(!o.visible){visible=false;break;}chain.push(o);o=o.parent;}
  if(!visible||o!==pg)continue;
  const m=pg.matrix.clone();for(const g of chain.reverse()){if(g.matrixAutoUpdate)g.updateMatrix();m.multiply(g.matrix);}
  const b=box.clone().applyMatrix4(m),v=[b.min.x,b.max.x,b.min.y,b.max.y,b.min.z,b.max.z].map(x=>Math.round(x*100)/100);
  if(v.every(Number.isFinite))out.push(v);
 }return out;
}
function construirDetalhe(id) {
  revisaoGeometria++;const velho = P.detalhe[id];
  if (velho) { for (const pg of velho.pecas) for (const a of pg.userData.acoes) animando.delete(a); G.detalhes.remove(velho.g); limpar(velho.g); }
  const s = P.malha.porId[id], forro = P.forroDe(id), g = new THREE.Group(), pecas = [];
  let falhou = false;
  for (const original of registrosTeto(id)) {
    if (!original.def || !original.env) continue;
    const r=previaPendente(original,id);if(!r)continue;
    const pg = new THREE.Group(); pg.matrixAutoUpdate = false; pg.matrix.copy(matrizLocal(r.env, s)); pg.matrixWorldNeedsUpdate = true;
    const M = new Montagem({ mats: P.mats }, pg);
    r.erroConstrucao = null;let oclusores=[];
    try { r.def.construir(M, r.p, r.env); if(moveisComOclusaoDetalhada.has(r.p.tipo))oclusores=capturarOclusores(pg);fundir(pg); }
    catch (e) {                                                    // peça que não monta vira um bloco vermelho no lugar dela, e o resto do cômodo segue
      console.warn('Peça', r.p.id, 'não pôde ser desenhada:', e.message); r.erroConstrucao = e.message; falhou = true;
      limpar(pg); M.acoes.length = 0; M.luzes.length = 0;
      try { M.cx(0, r.env.L, 0, r.env.A, 0, r.env.P, '#d9534f'); } catch (e2) { /* sem bloco */ }
    }
    pg.userData = { peca: r.p, comodo: id, camada: r.def.camada, r, acoes: M.acoes, luzes: M.luzes, oclusores };
    g.add(pg); pecas.push(pg);
  }
  let forroBaixo = null, forroCima = null;
  if (!s.aberto) {
    const fd = (P.dados[id] || {}).forro || {};
    const l = new Lote(), [pts, n] = faceY(forro, s.x0, s.x1, s.z0, s.z1, -1); l.face(pts, n);
    forroBaixo = l.malha(P.mats.get(fd.material || 'forro-branco')); g.add(forroBaixo);
    const l2 = new Lote(), [p2, n2] = faceY(forro, s.x0, s.x1, s.z0, s.z1, 1); l2.face(p2, n2);
    forroCima = l2.malha(new THREE.MeshBasicMaterial({ color: 0x9fb6c9, transparent: true, opacity: 0.32, depthWrite: false })); forroCima.material.userData.descartavel = true; g.add(forroCima);
  }
  g.visible = false; G.detalhes.add(g);
  P.detalhe[id] = { g, pecas, forroBaixo, forroCima };
  if (falhou) queueMicrotask(() => { P.problemas = conferir(); atualizarUI(); });
}

// ---------- o que aparece ----------
// Vistas de serviço: apenas apresentação, sem alterar a geometria da casa.
const VARANDAS=['varanda-lateral','varanda-frente'];
const focoServico=id=>!!id;
const integrada=()=>!!E.foco&&E.vistaServico!=='isolada';
function fovAtual(w=tela.clientWidth){return caminhada?.ativo?Math.max(65,Math.min(96,2*Math.atan(Math.tan(36*Math.PI/180)/Math.max(.35,w/(tela.clientHeight||1)))*180/Math.PI)):integrada()?(w<640?66:60):(w<640?50:42);}
const conjuntoDe=id=>conjunto(id,E.vistaServico,P.malha.salas,P.malha.t);
const cortaDivisoria=f=>!!chaveDivisoria(f);
function agruparDivisorias(fs){const m=new Map();for(const f of fs){const k=chaveDivisoria(f);if(k){if(!m.has(k))m.set(k,[]);m.get(k).push(f);}}return Object.fromEntries([...m].map(([k,v])=>[k,lotear(v,true)]));}
const chaveDivisoes='casa-sitio/divisoes-virtuais-v1';
let baseDivisoes=null;
E.guias=[];E.guiasOn=ler('casa-sitio/guias-livres-on')!=='0';E.guiaModo=null;E.guiaA=null;E.guiaEscopo=null;E.guiasContexto='social';E.divisoesOn=ler('casa-sitio/divisoes-on')==='1';E.eixoCentralOn=ler('casa-sitio/eixo-central-on')==='1';E.divisoes=[];E.banquetasAfastamento=0;E.travasDivisoes=[false,false,false];E.compensacaoDivisoes='auto';
const matDivisoes=new THREE.LineDashedMaterial({color:0x53685c,transparent:true,opacity:.6,dashSize:8,gapSize:5,depthWrite:false});
const matEixoCentral=new THREE.LineDashedMaterial({color:0x53685c,transparent:true,opacity:.55,dashSize:10,gapSize:7,depthWrite:false});
const matGuiaLivre=new THREE.LineDashedMaterial({color:0x698091,transparent:true,opacity:.8,dashSize:7,gapSize:5,depthWrite:false});
const matGuiaPonto=new THREE.MeshBasicMaterial({color:0x527b96,depthTest:false});
function limiteGuia(id){return id==='social'?baseDivisoes:P.malha?.porId[id]||null;}
function contextoGuia(){return !E.foco||['cozinha','jantar','estar'].includes(E.foco)?'social':E.foco;}
function initGuias(){
 try{const l=JSON.parse(ler('casa-sitio/guias-livres-v1')||'[]');if(Array.isArray(l)){const seen=new Set();E.guias=l.filter(g=>{if(!g||!guiaValida(g,limiteGuia(g.escopo))||seen.has(g.id))return false;seen.add(g.id);return true;}).slice(0,200);}}catch{}
}
function salvarGuias(){guardar('casa-sitio/guias-livres-v1',JSON.stringify(E.guias));guardar('casa-sitio/guias-livres-on',E.guiasOn?'1':'0');desenharDivisoes();atualizarUI();}
function mudarGuias(novas){registrarVisibilidade();E.guias=novas;salvarGuias();}
function idGuiaNovo(){let n=1;while(E.guias.some(g=>g.id==='G'+n))n++;return 'G'+n;}
function nivelGuia(id){return limiteGuia(id)?.aberto?Number(P.casa.varanda?.nivelPiso||0)+.8:.8;}
function atualizarModoGuia(){
 const bt=$('#btGuias');bt.classList.toggle('ativo',!!E.guiaModo);bt.textContent=E.guiaModo?(E.guiaA?'Guias: marcar B':'Guias: marcar A'):'Guias';
 bt.setAttribute('aria-pressed',String(!!E.guiaModo));const el=$('#avisoGuia');el.hidden=!E.guiaModo;
 if(E.guiaModo)el.textContent=(E.guiaModo==='h'?'Horizontal X':E.guiaModo==='v'?'Vertical Z':'Eixo automático')+' · '+(E.guiaA?'Toque no ponto B; a linha será alinhada ao eixo.':'Toque no ponto A no piso.')+' Esc ou Guias para concluir.';
}
function cancelarGuia(){if(!E.guiaModo)return false;E.guiaModo=null;E.guiaA=null;E.guiaEscopo=null;tela.style.cursor=regua.ativa?'crosshair':'';desenharDivisoes();atualizarModoGuia();return true;}
function iniciarGuia(eixo){
 if(caminhada?.ativo){aviso('Saia da visita para traçar guias.');return;}
 if(!['h','v','auto'].includes(eixo))return;
 if(!E.foco)focar('cozinha');
 const id=contextoGuia();if(!limiteGuia(id)){aviso('Escolha um ambiente.');return;}
 if(regua.ativa)ativarRegua(false);
 fecharPaineis();E.guiaModo=eixo;E.guiaA=null;E.guiaEscopo=id;E.guiasOn=true;guardar('casa-sitio/guias-livres-on','1');tela.style.cursor='crosshair';enquadrar('cima',true);desenharDivisoes();atualizarModoGuia();
}
function marcarGuia(){
 const b=limiteGuia(E.guiaEscopo);if(!b)return cancelarGuia();
 const hit=raio.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-nivelGuia(E.guiaEscopo)*U),new THREE.Vector3());
 if(!hit){aviso('Use a vista de cima para marcar a guia.');return;}
 const x=hit.x/U-b.x0,z=hit.z/U-b.z0,w=b.x1-b.x0,d=b.z1-b.z0;
 if(x<-.5||x>w+.5||z<-.5||z>d+.5){aviso('Marque dentro do ambiente escolhido.');return;}
 const p={x:Math.round(Math.min(w,Math.max(0,x))*10)/10,z:Math.round(Math.min(d,Math.max(0,z))*10)/10};
 if(!E.guiaA){E.guiaA=p;desenharDivisoes();atualizarModoGuia();return;}
 try{if(E.guias.length>=200)throw Error('Limite de 200 guias. Exclua uma antes de adicionar.');const g=criarGuia(b,E.guiaEscopo,E.guiaModo,E.guiaA,p,idGuiaNovo());E.guiaA=null;mudarGuias([...E.guias,g]);aviso(g.nome+' · '+cm(g.fim-g.inicio)+' cm. Marque A da próxima guia ou encerre.');}
 catch(e){aviso(e.message);}
}
function editarGuia(id,campo,valor){
 const g=E.guias.find(g=>g.id===id);if(!g)return;
 const n={...g};if(campo==='nome')n.nome=String(valor).trim().slice(0,60)||g.nome;else if(campo==='visivel')n.visivel=!!valor;else if(['pos','inicio','fim'].includes(campo))n[campo]=String(valor).trim()===''?NaN:Math.round(Number(valor)*10)/10;else return;
 if(!guiaValida(n,limiteGuia(n.escopo))){cachePainel.delete('#pCamadas');atualizarUI();aviso('A guia precisa permanecer dentro do ambiente e ter início menor que fim.');return;}
 if(JSON.stringify(n)!==JSON.stringify(g))mudarGuias(E.guias.map(q=>q.id===id?n:q));
}
function initDivisoes(){
 baseDivisoes=socialVirtual(P.malha.salas);if(!baseDivisoes)return;
 let v;try{v=JSON.parse(ler(chaveDivisoes));}catch{}
 E.divisoes=validarDivisoes(baseDivisoes,v)?v:baseDivisoes.base.slice();
 try{const t=JSON.parse(ler(chaveDivisoes+'/travas'));if(Array.isArray(t)&&t.length===3&&t.every(x=>typeof x==='boolean'))E.travasDivisoes=t;}catch{}
 const pref=ler(chaveDivisoes+'/compensacao');if(['auto','0','1','2'].includes(pref))E.compensacaoDivisoes=pref;
 initGuias();desenharDivisoes();
}
function desenharDivisoes(){
 limpar(G.divisoes);
 for(const d of tracosVirtuais(baseDivisoes,E.divisoes)){
  const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(d.x0,.6,d.z),new THREE.Vector3(d.x1,.6,d.z)]);geo.userData.descartavel=true;
  const l=new THREE.Line(geo,matDivisoes);l.computeLineDistances();l.userData.tipoGuia='divisao';G.divisoes.add(l);
 }
 const eixo=eixoCentralSocial(baseDivisoes);
 if(eixo){const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(eixo.x,.7,eixo.z0),new THREE.Vector3(eixo.x,.7,eixo.z1)]);geo.userData.descartavel=true;const l=new THREE.Line(geo,matEixoCentral);l.computeLineDistances();l.userData.tipoGuia='eixo';G.divisoes.add(l);}
 for(const g of E.guias){const pts=pontosGuia(g,limiteGuia(g.escopo));if(!pts)continue;const geo=new THREE.BufferGeometry().setFromPoints(pts.map(([x,z])=>new THREE.Vector3(x,nivelGuia(g.escopo),z)));geo.userData.descartavel=true;const l=new THREE.Line(geo,matGuiaLivre);l.computeLineDistances();l.userData={tipoGuia:'livre',guia:g};G.divisoes.add(l);}
 if(E.guiaA&&E.guiaModo){const b=limiteGuia(E.guiaEscopo);if(b){const geo=new THREE.SphereGeometry(2,10,8);geo.userData.descartavel=true;const dot=new THREE.Mesh(geo,matGuiaPonto);dot.position.set(b.x0+E.guiaA.x,nivelGuia(E.guiaEscopo),b.z0+E.guiaA.z);dot.userData.tipoGuia='marcador';G.divisoes.add(dot);}}
 visDivisoes();pedir();
}
function visDivisoes(){
 const social=!E.foco?!E.telhado:E.ids.some(i=>baseDivisoes?.ids.includes(i));
 G.divisoes.visible=!caminhada?.ativo&&(!E.foco?!E.telhado:true);
 for(const l of G.divisoes.children){const t=l.userData.tipoGuia,g=l.userData.guia;l.visible=t==='livre'?!!E.guiasOn&&g.visivel&&(g.escopo==='social'?social:!E.foco||E.ids.includes(g.escopo)):t==='marcador'?!!E.guiaModo:t==='eixo'?social&&!!E.eixoCentralOn:social&&!!E.divisoesOn;}
}
function salvarDivisoes(){guardar(chaveDivisoes,JSON.stringify(E.divisoes));guardar(chaveDivisoes+'/travas',JSON.stringify(E.travasDivisoes));guardar(chaveDivisoes+'/compensacao',E.compensacaoDivisoes);guardar('casa-sitio/divisoes-on',E.divisoesOn?'1':'0');guardar('casa-sitio/eixo-central-on',E.eixoCentralOn?'1':'0');desenharDivisoes();}
function editarDivisoes(v){
 if(!validarDivisoes(baseDivisoes,v)){cachePainel.delete('#pCamadas');atualizarUI();aviso('As linhas devem permanecer na ordem cozinha, jantar e estar, dentro do vão social.');return;}
 if(JSON.stringify(v)===JSON.stringify(E.divisoes))return;
 registrarVisibilidade();E.divisoes=v;salvarDivisoes();atualizarUI();
}
const rusticoAtivo=()=>E.tetoRustico&&!!caminhada?.ativo;
const tetoOcultoRustico=(id,p)=>rusticoAtivo()&&sociaisTeto.includes(id)&&!p.parede&&['plafon','spot','pendente','difuso-estudo','caixa-reserva-teto','caixa-reserva-luz','perfil-embutido'].includes(p.tipo);
function atualizarVisibilidade() {
  visDivisoes();
  const forroControl=$('#walkForro');if(forroControl){forroControl.checked=!!caminhada?.ativo||!!E.cam.forro;forroControl.disabled=!!caminhada?.ativo;}
  ultimoLado='';desenharEixos(); G.ref.visible = !!E.foco && E.ref && E.mostrarEtiquetas; if (!E.foco) { elFixa.hidden = true; elSonda.hidden = true; }
  const emSala = !!E.foco, modo = E.paredes, andando=!!caminhada?.ativo, temVaranda = E.ids.some(i => P.malha.porId[i].aberto);
  G.muro.visible = !emSala && modo !== 'ocultas';
  G.telhado.visible = andando||(!emSala && E.telhado);
  for(const o of G.telhado.children)if(o.userData.fundoSocial)o.visible=!rusticoAtivo();
  const bt=$('#walkRustico');if(bt){bt.textContent=E.tetoRustico?'Teto: rústico':'Teto: drywall';bt.setAttribute('aria-pressed',String(E.tetoRustico));}
  G.baixas.visible = !emSala && !E.telhado && modo === 'auto';
  G.altas.visible = andando||(!emSala && (E.telhado || modo === 'inteiras'));
  G.varandaBaixa.visible = !emSala && !E.telhado && modo !== 'inteiras';
  G.varandaAlta.visible = !andando&&((emSala && temVaranda) || (!emSala && !E.telhado && modo === 'inteiras'));
  for (const id in P.cascaSala) P.cascaSala[id].g.visible = !andando && emSala && E.ids.includes(id) && modo !== 'ocultas';
  G.blocos.visible = !emSala && !!E.cam.moveis;
  for (const p of G.pontos.children) p.visible = !emSala && !!E.cam[p.userData.camada];
  for (const id in P.detalhe) {
    const d = P.detalhe[id], on = emSala && E.ids.includes(id);
    d.g.visible = on;
    if (!on) {if(d.g.parent===G.detalhes)G.detalhes.remove(d.g);continue;}
    if(d.g.parent!==G.detalhes)G.detalhes.add(d.g);
    for (const pg of d.pecas) pg.visible = !!E.cam[pg.userData.camada] && !ocultasVista.has(pg.userData.peca.id) && !tetoOcultoRustico(id,pg.userData.peca);
    if(d.forroBaixo)d.forroBaixo.visible=(andando||!!E.cam.forro)&&!(rusticoAtivo()&&sociaisTeto.includes(id));
    if (d.forroCima) d.forroCima.visible = !andando&&!!E.cam.forro;
  }
  if (!emSala) for (const ab of P.aberturas) ab.g.visible = modo!=='ocultas'&&(E.telhado || modo === 'inteiras' || portaAlternativa(ab.a.id) || !!luzNatural?.ativo&&ab.a.id==='J6');
  G.pessoa.visible = !andando&&emSala && E.pessoa;
  G.arcos.visible=!andando;
  aplicarLuzes();
  invalidarSombrasArt();sombraSuja = true; pedir();
}
// Paredes entre a câmera e o cômodo somem sozinhas (as faces internas só existem do lado de dentro).
// Aqui escondemos também o topo e as laterais dos vãos dessas paredes, e as esquadrias delas.
const v3 = new THREE.Vector3();
let ultimoLado='';
function atualizarLados() {
  if(caminhada?.ativo){if(ultimoLado!=='walk'){ultimoLado='walk';for(const ab of P.aberturas)ab.g.visible=true;}return;}
  if (!E.foco) {ultimoLado='';return;}
  const cx = camera.position.x / U, cz = camera.position.z / U, vis = {};
  const chave=E.foco+'|'+E.ids.join(',')+'|'+E.paredes+'|'+E.corteServico+'|'+E.vistaServico+'|'+E.ids.map(id=>{const s=P.malha.porId[id];return [cz>s.z0,cz<s.z1,cx>s.x0,cx<s.x1].map(Number).join('');}).join(';');if(chave===ultimoLado)return;ultimoLado=chave;
  for (const id of E.ids) {
    const s = P.malha.porId[id], cs = P.cascaSala[id];
    vis[id] = { fundos: cz > s.z0, frente: cz < s.z1, esquerda: cx > s.x0, direita: cx < s.x1 };
    const corta=k=>ocultarDivisoria(k,E.ids,E.foco,integrada()&&E.corteServico);
    for(const [k,g] of Object.entries(cs.divisoria))g.visible=!corta(k);
    for(const lado of LADOS){cs.extras[lado].visible=vis[id][lado];for(const [k,g] of Object.entries(cs.extrasDiv[lado]))g.visible=vis[id][lado]&&!corta(k);}
  }
  for (const ab of P.aberturas) {
    const ls=ab.lados.filter(l=>vis[l.sala]);
    ab.g.visible=E.paredes!=='ocultas'&&ls.length>0&&(ls.some(l=>vis[l.sala][l.lado])||(integrada()&&ab.a.tipo==='porta'&&ls.some(l=>l.sala===E.foco)));
  }
}

// ---------- luzes ----------
let salaWalk=null,salaLuzes=null,zonaLuz=new Set(),chaveZona='';
const luzLigada=p=>p.modeloPendente==='linear'?idsPendIlha.some(id=>E.luz[id]??(P.dados.cozinha.pecas.find(q=>q.id===id)?.ligada!==false)):estadoLuz(p,E.luz,false);
function estadoPortas(){return P.aberturas.map(ab=>({id:ab.a.id,tipo:ab.a.tipo,aberta:ab.a.tipo==='porta'&&(ab.g.userData.acoes||[]).some(ac=>ac.v>.15),lados:ab.lados.map(l=>l.sala)}));}
function atualizarZonaLuz(){const portas=estadoPortas(),origem=caminhada?.ativo?salaWalk:null,key=JSON.stringify([origem,portas.map(p=>[p.id,p.aberta])]);if(chaveZona===key)return false;chaveZona=key;zonaLuz=zonasAbertas(P.malha.salas,portas,origem);return true;}
function luminarias(id){const ps=registrosTeto(id).map(r=>previaPendente(r,id)).filter(Boolean).map(r=>['difuso-estudo','closet-difuso-linear'].includes(r.p.tipo)?{...r.p,tipo:'plafon'}:['closet-espelho-led','closet-luz-linear'].includes(r.p.tipo)?{...r.p,tipo:'arandela'}:r.p);const suite=['suite','suite-entrada','closet'].includes(id)?[...new Set(ps.filter(p=>p.circuito?.startsWith(id==='closet'?'Closet ·':'Suíte ·')).map(p=>p.circuito))].map(nome=>({id:id+'-'+nome,nome,ambiente:id,pontos:ps.filter(p=>p.circuito===nome)})):[];return gruposLuz(id,ps,{grupos:[...(P.eletricaCozinha?.grupos||[]),...(P.eletricaSocial?.grupos||[]),...suite]});}
function ambienteLuz(){return salaLuzes||salaWalk||E.foco||'cozinha';}
// Orçamento de fontes da prévia: não altera circuitos, fluxo cadastrado ou cálculo técnico.
function selecionarFontesVisita(candidatas,modo,local){
  if(modo==='completa')return new Map(candidatas.map(c=>[c.l,c.l.base]));
  const limite=modo==='equilibrada'?14:8,porPeca=new Map();
  for(const c of candidatas){const key=c.pg;const arr=porPeca.get(key)||[];arr.push(c);porPeca.set(key,arr);}
  const grupos=[...porPeca.values()].map(arr=>{
    const c=arr[Math.floor(arr.length/2)],base=arr.reduce((n,x)=>n+x.l.base,0);
    return {...c,base,prioridade:c.id===local?0:1};
  });
  // Prioriza o cômodo atual; ordem estável dentro da zona para evitar mudanças ao girar.
  grupos.sort((a,b)=>a.prioridade-b.prioridade||b.base-a.base||a.pg.userData.peca.id.localeCompare(b.pg.userData.peca.id));
  return new Map(grupos.slice(0,limite).map(c=>[c.l,c.base]));
}
// Heurística de prévia: fluxo ativo por área dos ambientes comunicantes.
// Não é radiosidade nem traçado de raios. Desliga com as luzes e no estudo técnico.
function estimarRebote(fontes,salas,origem,zonas){
 if(!origem||!salas.some(s=>s.id===origem&&!s.aberto))return {intensidade:0,temperatura:3500};
 const peso=id=>id===origem?1:zonas.has(id)?.35:0;
 const area=salas.reduce((n,s)=>n+(!s.aberto?peso(s.id)*s.largura*s.profundidade/10000:0),0);
 let fluxo=0,kelvin=0;
 for(const {l,id,pg} of fontes){const sala=salas.find(s=>s.id===id);if(!sala||sala.aberto)continue;
   const lm=(l.lumens??l.base*(l.luz.isSpotLight?55:150))*peso(id);
   fluxo+=lm;kelvin+=lm*(Number(pg.userData.peca.temperatura)||3500);
 }
 if(area<=0||fluxo<=0)return {intensidade:0,temperatura:3500};
 return {intensidade:Math.min(.68,fluxo/area/1150),temperatura:kelvin/fluxo};
}
// Medidor de projeto: independente da exposição, fontes omitidas por FPS e rebote visual.
// Inclui só o vão social e a componente artificial direta.
let medidorCache='',medidorTimer=null;
// Emissores físicos: o catálogo usado pela maquete também alimenta os cálculos.
let cadastroEmissores=new Map(),cadastroRevisao='';
function fontesProjeto({layout=tetoEstudo,modo='atual',salas=P.malha.salas}={}){
 const rev=JSON.stringify([revisaoGeometria,modeloPendenteIlha,acabamentoTeto]);
 if(rev!==cadastroRevisao){cadastroEmissores.clear();cadastroRevisao=rev;}
 const key=layout+'|'+salas.map(s=>s.id).join(',');
 if(!cadastroEmissores.has(key))cadastroEmissores.set(key,salas.flatMap(s=>registrosTeto(s.id,layout).map(r=>previaPendente(r,s.id)).filter(Boolean).flatMap(r=>recordEmitters(r,s).map(l=>({l,p:r.p})))));
 return cadastroEmissores.get(key).filter(({p})=>modo!=='teste'||p.tipo!=='pendente').map(({l,p})=>({...l,on:modo==='teste'||(!ocultasVista.has(p.id)&&(p.tipo!=='abajur'||!!E.cam.moveis)&&luzLigada(p))}));
}
function fontesMedidor(geo,layout,modo){
 const salas=modo==='teste'?P.malha.salas.filter(s=>sociaisTeto.includes(s.id)):P.malha.salas;
 return fontesProjeto({layout,modo,salas}).filter(l=>l.on&&(modo==='teste'||$('#walkFonte').value!=='natural'));
}
// Campo de luz artificial da casa. Dados independentes da câmera.
let revisaoGeometria=0,gradeReferencia=null,gradeChave='',gradePendente='',gradeId=0,gradeOcupado=false,gradeProximo=null,gradeFull=false,gradeWorker=null,meterWorker=null,meterId=0,meterOcupado=false,meterProximo=null;
let luzesVisitaCache=[],chaveMundo='',mundoCache=null,gradeJobAtivo=null;
const camposSalvos=new Map();
function salvarCampo(key,r){camposSalvos.delete(key);camposSalvos.set(key,r);while(camposSalvos.size>6)camposSalvos.delete(camposSalvos.keys().next().value);}
function limparCampoVisual(){if(gradeReferencia){const tex=gradeReferencia.texture;tex.image.data=new Uint16Array(tex.image.data.length);tex.needsUpdate=true;}gradeFull=false;gradeChave='';}
const sombraEstatica=new Set();
function invalidarSombrasArt(){for(const l of sombraEstatica)if(l.shadow)l.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;}
function removerGradeReferencia(){gradeId++;gradeChave='';gradePendente='';gradeProximo=null;gradeFull=false;if(gradeReferencia){cena.remove(gradeReferencia);gradeReferencia.texture.dispose();gradeReferencia=null;}}
function mundoIluminacao(){
 const estados=estadoPortas(),mov=Object.values(P.detalhe).flatMap(d=>d.pecas.filter(pg=>moveisComOclusaoDetalhada.has(pg.userData.peca.tipo)).map(pg=>[pg.userData.peca.id,pg.userData.acoes.map(ac=>Math.round(ac.v*100)/100)])),key=JSON.stringify([revisaoGeometria,estados,mov,P.aberturas.map(ab=>[ab.a.id,ab.a.modelo])]);
 if(key===chaveMundo&&mundoCache)return mundoCache;
 const {X,Z,cel,salas}=P.malha,walls=[],furniture=[],glass=[],rooms=[];
 for(let i=0;i<X.length-1;i++)for(let j=0;j<Z.length-1;j++){const c=cel[i][j];if(c.tipo!=='parede')continue;const v=c.vao,H=P.casa.peDireito;for(const [y0,y1] of v?[[0,Math.min(H,v.y0)],[Math.min(H,v.y1),H]]:[[0,H]])if(y1-y0>.01)walls.push([X[i],X[i+1],y0,y1,Z[j],Z[j+1]]);}
 for(const s of salas){if(s.aberto)continue;const h=P.forroDe(s.id);rooms.push({id:s.id,x0:s.x0,x1:s.x1,z0:s.z0,z1:s.z1,h});walls.push([s.x0,s.x1,h,h+4,s.z0,s.z1]);for(const r of P.res[s.id]||[]){const e=r.env;if(!e||!r.def?.colide||r.def.camada!=='moveis')continue;const pg=P.detalhe[s.id]?.pecas.find(q=>q.userData.peca.id===r.p.id),partes=pg&&moveisComOclusaoDetalhada.has(r.p.tipo)?caixasOclusao(pg):[];if(partes.length)furniture.push(...partes);else furniture.push([s.x+e.x0,s.x+e.x1,e.y0,e.y1,s.z+e.z0,s.z+e.z1]);}}
 for(const ab of P.aberturas){const r=ab.r,p=ab.a;if(!r||p.tipo==='vao')continue;const aberta=p.tipo==='porta'&&estados.find(s=>s.id===p.id)?.aberta;if(aberta&&!ehPortal(p))continue;const axis=['esquerda','direita'].includes(p.parede)?0:2,along=axis===0?2:0,plane=axis===0?(r.x0+r.x1)/2:(r.z0+r.z1)/2,u0=axis===0?r.z0:r.x0,u1=axis===0?r.z1:r.x1;if(ehPortal(p)){const q=mascaraPortal(p,aberta);for(const [x0,x1,y0,y1] of q.vidro)glass.push({axis,along,plane,u0:u0+x0,u1:u0+x1,y0:r.y0+y0,y1:r.y0+y1,tr:.75});for(const [x0,x1,y0,y1] of q.opaco)walls.push(axis===0?[plane-1.8,plane+1.8,r.y0+y0,r.y0+y1,u0+x0,u0+x1]:[u0+x0,u0+x1,r.y0+y0,r.y0+y1,plane-1.8,plane+1.8]);continue;}if(p.tipo==='janela'&&p.modelo!=='veneziana'||['vidro','vidro-quadriculado'].includes(p.modelo))glass.push({axis,along,plane,u0,u1,y0:r.y0,y1:r.y1,tr:p.modelo==='vidro-quadriculado'?.55:.75});else walls.push(axis===0?[plane-1.8,plane+1.8,r.y0,r.y1,u0,u1]:[u0,u1,r.y0,r.y1,plane-1.8,plane+1.8]);}
 const bounds=[Math.min(...rooms.map(s=>s.x0)),0,Math.min(...rooms.map(s=>s.z0)),Math.max(...rooms.map(s=>s.x1)),Math.max(...rooms.map(s=>s.h)),Math.max(...rooms.map(s=>s.z1))];
 mundoCache={rooms,walls,furniture,glass,bounds,patchStep:100};chaveMundo=key;return mundoCache;
}
function fontesMundo(){
 return fontesProjeto().filter(l=>l.on).map(l=>{const rgb=corTemperatura(l.kelvin);const Y=.2126*rgb.r+.7152*rgb.g+.0722*rgb.b;if(Y>0)rgb.multiplyScalar(1/Y);return {...l,p:l.pos,rgb:rgb.toArray()};});
}
function prepararGrade(r){
 const gl=renderer.getContext();if(Math.max(r.nx,r.ny,r.depth)>gl.getParameter(gl.MAX_3D_TEXTURE_SIZE))throw Error('Atlas excede a capacidade de textura 3D do dispositivo');
 if(gradeReferencia){const tex=gradeReferencia.texture;if(tex.image.width===r.nx&&tex.image.height===r.ny&&tex.image.depth===r.depth&&gradeReferencia.userData.bounds===JSON.stringify(r.bounds)){tex.image.data=r.data;tex.needsUpdate=true;return;}}
 const tex=new THREE.Data3DTexture(r.data,r.nx,r.ny,r.depth);tex.format=THREE.RGBAFormat;tex.type=THREE.HalfFloatType;tex.minFilter=tex.magFilter=THREE.LinearFilter;tex.unpackAlignment=1;tex.needsUpdate=true;
 const grid=new THREE.Light(0xffffff,1);grid.isLightProbeGrid=true;grid.priority=0;grid.texture=tex;grid.resolution=new THREE.Vector3(r.nx,r.ny,r.nz);grid.boundingBox=new THREE.Box3(new THREE.Vector3(...r.bounds.slice(0,3).map(x=>x*U)),new THREE.Vector3(...r.bounds.slice(3).map(x=>x*U)));grid.name='Campo luminoso estático';grid.userData.bounds=JSON.stringify(r.bounds);
 if(gradeReferencia){cena.remove(gradeReferencia);gradeReferencia.texture.dispose();}gradeReferencia=grid;cena.add(grid);
}
function atualizarDiretasVisita(){if(!simulacaoCompartilhada())return;const assado=$('#walkQualidadeLuz').value==='cache';for(const {l,on} of luzesVisitaCache){const ativa=on&&!assado;l.luz.visible=ativa;l.luz.intensity=ativa?l.base:0;}pedir();}
function despacharGrade(){if(gradeOcupado||!gradeProximo)return;const job=gradeProximo;gradeProximo=null;gradeJobAtivo=job;try{
 if(!gradeWorker){gradeWorker=new Worker(new URL('./luz-worker.js?v=56d',import.meta.url),{type:'module'});gradeWorker.onmessage=e=>{gradeOcupado=false;const r=e.data;if(!r.error&&gradeJobAtivo?.id===r.id){salvarCampo(gradeJobAtivo.key,r);gravarCampo(gradeJobAtivo.diskKey,r);}gradeJobAtivo=null;if(r.id===gradeId&&simulacaoCompartilhada()){if(r.error){$('#walkReboteValor').textContent='Campo indisponível: '+r.error+' · selecione Integral para referência';gradePendente='';gradeFull=false;atualizarDiretasVisita();}else{try{prepararGrade(r);gradeChave=gradePendente;gradeFull=$('#walkQualidadeLuz').value==='cache';$('#walkReboteValor').textContent=r.filled+' sondas · '+(r.relocated||0)+' em folgas · '+r.ms+' ms (worker)';atualizarDiretasVisita();}catch(err){$('#walkReboteValor').textContent='Grade gráfica indisponível: '+err.message;gradeFull=false;atualizarDiretasVisita();}}}despacharGrade();};
 gradeWorker.onerror=()=>{gradeOcupado=false;gradeWorker.terminate();gradeWorker=null;gradeProximo=null;gradePendente='';gradeFull=false;$('#walkReboteValor').textContent='Worker indisponível · selecione Integral para referência';atualizarDiretasVisita();};}gradeOcupado=true;gradeWorker.postMessage(job);
 }catch(e){gradeOcupado=false;gradePendente='';$('#walkReboteValor').textContent='Worker indisponível: '+e.message;}}
function solicitarGrade(entradas){
 const full=$('#walkQualidadeLuz').value==='cache',reflected=$('#walkRebote').checked;
 if((!full&&!reflected)||$('#walkFonte').value==='natural'||!fontesProjeto().some(c=>c.on)){if(gradeChave||gradePendente){gradeId++;gradeProximo=null;gradePendente='';limparCampoVisual();}$('#walkReboteValor').textContent='Sem campo artificial ativo';return;}
 const world=mundoIluminacao(),lights=fontesMundo(entradas),key=JSON.stringify([chaveMundo,lights,full,reflected]);if(key===gradePendente)return;
 gradePendente=key;const id=++gradeId;gradeProximo=null;
 if(camposSalvos.has(key)){const r=camposSalvos.get(key);salvarCampo(key,r);prepararGrade(r);gradeChave=key;gradeFull=full;$('#walkReboteValor').textContent=r.filled+' sondas · cenário reutilizado do cache';return;}
 limparCampoVisual();const job={id,key,type:'bake',world,lights,options:{full,reflected,spacing:full?35:55,bounces:3}};$('#walkReboteValor').textContent=full?'Preparando iluminação · artificial pendente (não avaliar agora)':'Preparando reflexão · direta disponível';
 // Lookup persistente e cálculo são assíncronos. Nunca ativa os spots como fallback no modo otimizado.
 (async()=>{try{job.diskKey=await chaveCampo(world,lights,full,reflected);const r=await lerCampo(job.diskKey);if(id!==gradeId||!simulacaoCompartilhada())return;if(r?.data instanceof Uint16Array){salvarCampo(key,r);prepararGrade(r);gradeChave=key;gradeFull=full;$('#walkReboteValor').textContent=r.filled+' sondas · carregado do cache local';atualizarDiretasVisita();return;}}catch{}if(id!==gradeId||!simulacaoCompartilhada())return;gradeProximo=job;despacharGrade();})();
}
function enviarMedidor(job,callback){meterProximo={job,callback};despacharMedidor();}
function despacharMedidor(){if(meterOcupado||!meterProximo)return;const {job,callback}=meterProximo;meterProximo=null;try{if(!meterWorker)meterWorker=new Worker(new URL('./luz-worker.js?v=56d',import.meta.url),{type:'module'});meterOcupado=true;meterWorker.onmessage=e=>{meterOcupado=false;callback(e.data);despacharMedidor();};meterWorker.onerror=()=>{meterOcupado=false;meterWorker.terminate();meterWorker=null;callback({error:'Worker do medidor indisponível'});despacharMedidor();};meterWorker.postMessage(job);}catch(e){meterOcupado=false;callback({error:e.message});}}
function atualizarMedidor(){
 const el=$('#walkMedidor'),out=$('#walkMedidorDados');if(!simulacaoCompartilhada()||!el.open)return;
 try{
   const modo=$('#walkMedidorModo').value,body=$('#walkMedidorPessoa').value,reflection=$('#walkMedidorRef').checked,geo=socialGeometry(P.casa,P.dados.cozinha,P.dados.jantar,P.dados.estar);
   const ls=fontesMedidor(geo,tetoEstudo,modo),ref=modo==='teste'?fontesMedidor(geo,'original',modo):[],world=mundoIluminacao(),k=P.malha.porId.cozinha,offset=[k.x,k.z];
   const key=JSON.stringify([modo,body,reflection,ls,ref,geo.furniture,geo.openings,chaveMundo]);
   if(key===medidorCache)return;medidorCache=key;
   out.textContent='Calculando no worker…';const id=++meterId;enviarMedidor({id,type:'meter',geo,world,offset,ls,ref:modo==='teste'?ref:null,options:{body,step:15,reflection}},({r,b,error})=>{if(id!==meterId||!simulacaoCompartilhada())return;if(error){out.textContent=error;medidorCache='';return;}
   const round=Math.round;
   out.innerHTML='<p style="margin:3px 0">Fluxo nominal no vão: <b>'+round(ls.filter(l=>sociaisTeto.includes(l.room)).reduce((n,l)=>n+l.lm,0)).toLocaleString('pt-BR')+' lm</b></p><table><thead><tr><th>Área</th><th>Média</th><th>Mín.</th><th>Refletida</th><th>Meta</th><th>Cobertura</th>'+(b?'<th>Δ ref.</th>':'')+'</tr></thead><tbody>'+
   Object.values(r).map(z=>{const delta=b?round(z.mean-b[z.id].mean):0;return '<tr><td>'+UI.esc(z.name)+'</td><td>'  +round(z.mean)+'</td><td>'+round(z.min)+'</td><td>'+round(z.reflectedMean)+'</td><td>'+z.target+'</td><td style="color:'+(z.coverage>=90?'#b8edc7':z.coverage>=60?'#f4d999':'#ffc1b4')+'">'+round(z.coverage)+'%</td>'+(b?'<td>'+(delta>0?'+':'')+delta+'</td>':'')+'</tr>';}).join('')+'</tbody></table><small>Média, mínimo e meta em lx; cobertura = área acima da meta. Δ = diferença frente à referência. Fator de manutenção 0,8. Geometria e transmissão do mesmo worker da visita; reflexão opcional de 3 rebatimentos. Portas em estados aproximados; móveis como envelopes. Sem Sol ou fotometria real. Comparação força luzes gerais do vão social e exclui pendentes; condição atual inclui fontes dos outros cômodos. Não mede a imagem.</small>';
 });
 }catch(e){out.textContent='Medidor indisponível: '+e.message;medidorCache='';}
}
function agendarMedidor(){if(!simulacaoCompartilhada()||!$('#walkMedidor').open)return;clearTimeout(medidorTimer);medidorTimer=setTimeout(atualizarMedidor,160);}
// Prévia temporária de iluminação externa; não participa dos circuitos ou do cálculo de lux.
let externasLigadas=false;
function posicoesLuzesExternas(casa,malha){
 const out=[],v=malha.vaos.find(v=>v.a.id==='P1'&&v.r&&v.a.portal?.arandelas);
 if(v)for(const x of [-27,v.a.largura+27])out.push({x:v.r.x0+x,y:152,z:v.sala.z1+casa.espessuraParede+14,tipo:'arandela'});
 const p=casa.varanda?.pendentes;
 if(p)for(const v of p.posicoes)out.push({x:v.x,y:p.alturaInferior+14,z:v.z,tipo:'pendente'});
 return out;
}
function construirLuzesExternas(){
 limpar(G.luzesExternas);
 for(const p of posicoesLuzesExternas(P.casa,P.malha)){
  const l=new THREE.PointLight(0xffd4a0,0,4.5,2);
  l.position.set(p.x,p.y,p.z);l.userData.tipoExterno=p.tipo;l.castShadow=false;G.luzesExternas.add(l);
 }
}
function atualizarLuzesExternas(n,estudoAtivo,fonte){
 const exterior=!E.foco||E.ids.some(id=>P.malha.porId[id]?.aberto);
 const on=externasLigadas&&exterior&&E.paredes!=='ocultas'&&!luzNatural?.ativo&&!(estudoAtivo&&estudoSolar.natural)&&fonte!=='natural';
 for(const l of G.luzesExternas.children){const ativa=on&&(l.userData.tipoExterno!=='pendente'||G.telhado.visible);l.visible=ativa;l.intensity=ativa?(n?46:13):0;}
 const m=P.mats.get('portal-lampada');m.emissive.set('#ffd19a');m.emissiveIntensity=on?(n?3.5:1.15):0;
 const b=$('#btExternas');if(b){b.textContent='Externas: '+(externasLigadas?'acesas':'apagadas');b.classList.toggle('ativo',externasLigadas);b.setAttribute('aria-pressed',String(externasLigadas));}
}
function aplicarLuzes() {
 if(medidorFrame.running){medidorFrame.stop();$('#walkFPS').textContent='Cena alterada · repita o benchmark';}
 const estudoAtivo=!!estudoSolar?.ativo,n=estudoAtivo?estudoSolar.noite:E.noite,visita=simulacaoCompartilhada(),fonte=visita?$('#walkFonte').value:null;
 rebote.intensity=0;hemi.intensity=n?.07:.52;sol.intensity=n?0:1.85;cena.environmentIntensity=n?.02:.22;cena.background.set(n?0x14181a:0xe9eee6);document.body.classList.toggle('noite',n);
 if(estudoAtivo)estudoSolar.aplicar();
 renderer.toneMappingExposure=visita?2**(Number($('#walkExposicao').value)||0):1;
 if(visita&&$('#walkCeu').value==='nublado'&&fonte!=='artificial')sol.intensity=0;
 if(fonte==='artificial'||luzNatural?.ativo&&luzNatural.fonte==='artificial'){sol.intensity=0;hemi.intensity=0;cena.environmentIntensity=0;cena.background.set(0x14181a);document.body.classList.add('noite');}
 const entradas=[];
 for(const id of E.ids){const d=P.detalhe[id];if(!d)continue;for(const pg of d.pecas){const on=luzLigada(pg.userData.peca)&&pg.visible&&!(estudoAtivo&&estudoSolar.natural)&&!luzNatural?.ativo;for(const l of pg.userData.luzes)entradas.push({l,pg,id,on});}}
 if(visita&&!rusticoAtivo()){luzesVisitaCache=entradas;solicitarGrade(entradas);}else if(gradeReferencia||gradePendente)removerGradeReferencia();
 const mapas=new Set(entradas.filter(c=>sociaisTeto.includes(c.id)&&c.l.luz.isSpotLight).sort((a,b)=>b.l.base-a.l.base||a.pg.userData.peca.id.localeCompare(b.pg.userData.peca.id)).slice(0,8).map(c=>c.l));
 sombraEstatica.clear();const assado=visita&&!rusticoAtivo()&&$('#walkQualidadeLuz').value==='cache';
 for(const {l,on} of entradas){if(l.sombraOriginal===undefined)l.sombraOriginal=l.luz.castShadow;const cast=!assado&&(visita?$('#walkSombrasArt').checked&&(l.sombraOriginal||mapas.has(l)):l.sombraOriginal);
  if(cast&&l.luz.isSpotLight){const sh=l.luz.shadow;if(!l.luz.castShadow||!sh.map){sh.mapSize.set(512,512);sh.camera.near=.05;sh.camera.far=12;sh.bias=-.0003;sh.normalBias=.02;sh.needsUpdate=true;}sh.autoUpdate=!visita;if(on&&!l.ultimoOn)sh.needsUpdate=true;sombraEstatica.add(l.luz);}
  l.luz.castShadow=!!cast;const ativa=on&&!assado;l.luz.visible=ativa;l.luz.intensity=ativa?l.base*(visita?1:n?1:.12):0;l.ultimoOn=on;for(const m of l.emissivos)m.emissiveIntensity=on?(n?2.4:.9):0;
 }
 if(visita){$('#walkLuzStatus').textContent=entradas.filter(c=>c.on).length+' fontes ativas · '+(assado?'0 dinâmicas artificiais':'integral');agendarMedidor();}
 atualizarLuzesExternas(n,estudoAtivo,fonte);
 sombraSuja=true;luzNatural?.update();if(!$('#pCenasCoz').hidden)renderCenasCoz();pedir();
}

// ---------- câmera ----------
function limites() {
  const ss = E.foco ? E.ids.map(i => P.malha.porId[i]) : null, m = P.malha;
  if (!ss && P.casa.terreno) { const c = cantosTerreno(); return {x0:Math.min(...c.map(p=>p[0])),x1:Math.max(...c.map(p=>p[0])),z0:Math.min(...c.map(p=>p[1])),z1:Math.max(...c.map(p=>p[1]))}; }
  if (!ss) return { x0: m.X[0], x1: m.X[m.X.length - 1], z0: m.Z[0], z1: m.Z[m.Z.length - 1] };
  return { x0: Math.min(...ss.map(s => s.x0)), x1: Math.max(...ss.map(s => s.x1)), z0: Math.min(...ss.map(s => s.z0)), z1: Math.max(...ss.map(s => s.z1)) };
}
// Lado de onde se enxerga melhor o cômodo: a parede com menos móveis encostados.
// Devolve a direção da câmera em planta [x, z]: vem do lado mais livre, puxando um pouco
// para o segundo lado mais livre, para ver de frente o que está nas paredes cheias.
const VETOR = { frente: [0, 1], fundos: [0, -1], esquerda: [-1, 0], direita: [1, 0] };
function direcaoCamera() {
  if (!E.foco) return [0.3, 1];
  const pref = ((P.dados[E.foco] || {}).camera || {}).de;
  const s = P.malha.porId[E.foco], peso = { frente: 0, direita: 0.01, esquerda: 0.02, fundos: 0.03 };
  for (const r of P.res[E.foco] || []) {
    if (!r.def || !r.def.colide || !r.env) continue;
    const e = r.env, k = e.A > 120 ? 2 : 1;
    if (e.z0 < 6) peso.fundos += (e.x1 - e.x0) * k; if (s.profundidade - e.z1 < 6) peso.frente += (e.x1 - e.x0) * k;
    if (e.x0 < 6) peso.esquerda += (e.z1 - e.z0) * k; if (s.largura - e.x1 < 6) peso.direita += (e.z1 - e.z0) * k;
  }
  const ordem = Object.entries(peso).sort((a, b) => a[1] - b[1]).map(e => e[0]);
  const a = EIXO[pref] ? pref : ordem[0], b = ordem.find(l => EIXO[l] !== EIXO[a]);
  return [VETOR[a][0] + VETOR[b][0] * 0.38, VETOR[a][1] + VETOR[b][1] * 0.38];
}
function enquadrar(vista, instantaneo) {
  if(caminhada?.ativo)return;
  const b=vista==='cima'?limites():limitesProximos(limites(),P.malha.porId[E.foco],E.vistaServico);
  camera.fov=fovAtual();
  const cx = ((b.x0 + b.x1) / 2) * U, cz = ((b.z0 + b.z1) / 2) * U, w = (b.x1 - b.x0) * U, d = (b.z1 - b.z0) * U;
  const alt = E.foco ? Math.max(...E.ids.map(i => P.forroDe(i))) * U : 1.1;
  const alvo = new THREE.Vector3(cx, E.foco ? alt * 0.4 : 0.4, cz), raio = (Math.hypot(w, d, E.foco ? alt : 0) / 2) * (E.foco ? 1 : 0.86) + 0.2;
  margens(); camera.updateProjectionMatrix();
  const tv = Math.tan((camera.fov * Math.PI) / 360), fv = 2 * Math.atan(tv * livre.fh), fh = 2 * Math.atan(tv * camera.aspect * livre.fw), dist = raio / Math.sin(Math.min(fv, fh) / 2);
  const dir=direcaoCamera(), el=(integrada()?43:E.foco?50:54)*Math.PI/180,n=Math.hypot(dir[0],dir[1]);
  const pos = vista === 'cima' ? new THREE.Vector3(cx, alvo.y + dist * 0.92, cz + 0.01)
    : new THREE.Vector3(cx + (dir[0] / n) * Math.cos(el) * dist, alvo.y + Math.sin(el) * dist, cz + (dir[1] / n) * Math.cos(el) * dist);
  // o sol vem do lado da câmera, um pouco de lado, para iluminar as faces que estão à vista
  const sx = dir[0] / n, sz = dir[1] / n; sol.position.set(cx + (sx * 0.5 - sz * 0.75) * raio, raio * 1.9 + 5, cz + (sz * 0.5 + sx * 0.75) * raio); sol.target.position.set(cx, 0, cz);
  Object.assign(sol.shadow.camera, { left: -raio - 1, right: raio + 1, top: raio + 1, bottom: -raio - 1, near: 0.5, far: raio * 4 + 20 }); sol.shadow.camera.updateProjectionMatrix();
  if(estudoSolar?.ativo){if(luzNatural?.ativo)aplicarLuzes();else estudoSolar.aplicar();}
  sombraSuja = true;
  if (instantaneo) { camera.position.copy(pos); controles.target.copy(alvo); tween = null; }
  else tween = { t0: performance.now(), dur: 750, p0: camera.position.clone(), p1: pos, a0: controles.target.clone(), a1: alvo };
  pedir();
}

// Repor apenas a projeção da câmera de visita, sem mudar posição ou direção horizontal.
function restaurarProjecaoVisita(){
 if(!caminhada?.ativo)return;
 tween=null;orbitando=false;controles.enabled=false;
 const w=tela.clientWidth||1,h=tela.clientHeight||1;
 camera.zoom=1;camera.aspect=w/h;camera.fov=fovAtual(w);camera.clearViewOffset();camera.updateProjectionMatrix();pedir();
}
function entrarCaminhada(){
 if(!P.malha||caminhada?.ativo)return;const id=E.foco||'estar';if(luzNatural?.ativo)luzNatural.toggle();if(estudoSolar?.ativo&&!estudoComodos)estudoSolar.toggle();
 voltaCaminhada={foco:E.foco,vista:E.vistaServico,corte:E.corteServico,ficha:E.fichaMin,paredes:E.paredes,telhado:E.telhado,cam:{...E.cam}};
 if(!caminhada.start(id)){voltaCaminhada=null;return;}
 restaurarProjecaoVisita();fecharPaineis();if(regua.ativa)ativarRegua(false);E.vistaServico='casa';E.corteServico=false;E.paredes='inteiras';E.fichaMin=true;E.cam={...UI.VISOES.completa.cam};
 focar(id,{manterVista:true,entrarCaminhada:true});iniciarSolarVisita();pedir();
}
function sairCaminhada(refocar=true){
 if(!caminhada?.ativo)return;medidorFrame.stop();$('#walkFPS').textContent='Em repouso · renderização sob demanda';removerGradeReferencia();renderer.toneMappingExposure=1;encerrarSolarVisita();caminhada.stop();mostrarPainelLuz();salaWalk=null;salaLuzes=null;chaveZona='';fecharPaineis();painelWalk(null);tween=null;orbitando=false;camera.zoom=1;camera.clearViewOffset();camera.updateProjectionMatrix();controles.enabled=true;const v=voltaCaminhada;voltaCaminhada=null;
 if(v){E.vistaServico=v.vista;E.corteServico=v.corte;E.fichaMin=v.ficha;E.paredes=v.paredes;E.telhado=v.telhado;E.cam=v.cam;}
 if(refocar)focar(v?.foco||null,{manterVista:true});
}
function focar(id, o = {}) {
  cancelarGuia();
  if(caminhada?.ativo&&!o.entrarCaminhada)sairCaminhada(false);
  if (id && !P.malha.porId[id]) id = null;
  if(id!==E.foco&&!o.manterVista){E.vistaServico=VARANDAS.includes(id)?'ampla':'integrada';E.corteServico=false;}
  E.foco = id || null; E.ids = id ? conjuntoDe(id) : []; E.sel = null;mostrarPainelLuz();if(!E.editar&&!o.entrarCaminhada)E.fichaMin=true;
  camera.fov=fovAtual();camera.updateProjectionMatrix();
  for (const i of E.ids) if (!P.detalhe[i]) construirDetalhe(i);
  if(estudoComodos&&estudoSolar&&!caminhada?.ativo&&!luzNatural?.ativo){if(id&&!estudoSolar.ativo){$('#solarAstros').checked=false;$('#solarNatural').checked=$('#walkFonte').value==='natural';estudoSolar.toggle();$('#pSolar').hidden=true;sincronizarVisita();}else if(!id&&estudoSolar.ativo){pararVisitaDia();estudoSolar.toggle();}}
  posicionarPessoa(); atualizarVisibilidade(); desenharSelecao(); refazerRotulos(); atualizarUI(); enquadrar(o.vista, o.instantaneo);
}

// ---------- pessoa em escala ----------
function posicionarPessoa() {
  limpar(G.pessoa);
  if (!E.foco) return;
  const s = P.malha.porId[E.foco], d = (P.dados[E.foco] || {}).pessoa || {}, alt = num(d.altura, num((P.casa.pessoa || {}).altura, 165));
  const x = s.x + (typeof d.daEsquerda === 'number' ? d.daEsquerda : typeof d.daDireita === 'number' ? s.largura - d.daDireita : s.largura / 2);
  const z = s.z + (typeof d.dosFundos === 'number' ? d.dosFundos : typeof d.daFrente === 'number' ? s.profundidade - d.daFrente : s.profundidade / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x8ea59c, roughness: 0.85 }); mat.userData.descartavel = true;
  const corpo = new THREE.Mesh(new THREE.CylinderGeometry(13, 16, alt - 25, 20), mat), cab = new THREE.Mesh(new THREE.SphereGeometry(11.5, 20, 14), mat);
  corpo.geometry.userData.descartavel = cab.geometry.userData.descartavel = true;
  corpo.position.set(x, (alt - 25) / 2, z); cab.position.set(x, alt - 11.5, z); corpo.castShadow = cab.castShadow = true;
  G.pessoa.add(corpo, cab); G.pessoa.userData = { x, z, alt };
}

// ---------- rótulos ----------
const elRot = $('#rotulos');
let rotulos = [], rotSel = [];
function novoRotulo(html, x, y, z, cls, lista = rotulos) {
  const el = document.createElement('div'); el.className = 'rot ' + (cls || ''); el.innerHTML = html; elRot.appendChild(el);
  const c = cls || '', pr = c.includes('cota') ? 0 : c.includes('par') || c.includes('orig') ? 3 : c.includes('tec') ? 1 : c.includes('sala') ? 2 : c.includes('cod') ? 3 : 4;
  lista.push({ el, v: new THREE.Vector3(x * U, y * U, z * U), pr, w: el.offsetWidth, h: el.offsetHeight });
}
const curto = id => String(id).split('-').pop();
const raioRot = new THREE.Raycaster();
function refazerRotulos() {
  for (const r of rotulos) r.el.remove();
  rotulos = [];
  if(!E.mostrarEtiquetas||caminhada?.ativo)return;
  const m = P.malha;
  if (!E.foco) {
    for (const s of m.salas) novoRotulo(`${UI.esc(s.nome)}<small>${metros(s.largura)} × ${metros(s.profundidade)}</small>`, (s.x0 + s.x1) / 2, 30, (s.z0 + s.z1) / 2, 'sala');
    for (const ab of P.aberturas) novoRotulo(`${UI.esc(ab.a.id)} <small>${cm(ab.a.largura)}×${cm(num(ab.a.altura, 210))}</small>`, (ab.r.x0 + ab.r.x1) / 2, Math.min(ab.r.y0 + 20, 130), (ab.r.z0 + ab.r.z1) / 2, 'cod');
  } else {
    for (const s of m.salas) if (!E.ids.includes(s.id)) novoRotulo(UI.esc(s.nome), (s.x0 + s.x1) / 2, 2, (s.z0 + s.z1) / 2, 'ctx');
    {
      for (const id of E.ids) { const s = m.porId[id];
        for (const r of registrosTeto(id).map(r=>previaPendente(r,id)).filter(Boolean)) { if (!r.def || !r.env || !r.def.etiqueta || !E.cam[r.def.camada] || !r.p.id || ocultasVista.has(r.p.id)) continue; const e = r.env; novoRotulo(UI.esc(curto(r.p.id)), s.x + (e.x0 + e.x1) / 2, e.y1 + 7, s.z + (e.z0 + e.z1) / 2, 'tec ' + r.def.camada); }
        if (E.cam.forro && !s.aberto) novoRotulo(`Forro ${metros(P.forroDe(id))} m`, (s.x0 + s.x1) / 2, P.forroDe(id), (s.z0 + s.z1) / 2, 'cod');
      }
      for (const ab of P.aberturas) if (ab.lados.some(l => E.ids.includes(l.sala))) novoRotulo(UI.esc(ab.a.id), (ab.r.x0 + ab.r.x1) / 2, ab.r.y1 + 10, (ab.r.z0 + ab.r.z1) / 2, 'cod');
    }
    if (E.ref) for (const id of E.ids) {                              // referência: nome de cada parede e origem das coordenadas
      const s = m.porId[id], mx = (s.x0 + s.x1) / 2, mz = (s.z0 + s.z1) / 2, q = 14;
      const curtoDemais = Math.min(s.largura, s.profundidade) < 130;
      for (const [nome, x, z] of [['fundos', mx, s.z0 + q], ['frente', mx, s.z1 - q], ['esquerda', s.x0 + q, mz], ['direita', s.x1 - q, mz]]) novoRotulo(curtoDemais ? nome.slice(0, 3) + '.' : nome, x, 3, z, 'par');
      novoRotulo('0', s.x0 + 6, 4, s.z0 + 6, 'orig');
    }
    if (E.pessoa && G.pessoa.userData.alt) novoRotulo(`Pessoa ${metros(G.pessoa.userData.alt)} m`, G.pessoa.userData.x, G.pessoa.userData.alt + 12, G.pessoa.userData.z, 'cod');
  }
  pedir();
}
function posicionarRotulos() {
  if(!E.mostrarEtiquetas&&!rotSel.length)return;
  const w = tela.clientWidth / 2, h = tela.clientHeight / 2, postos = [], peles=[];if(E.foco&&E.paredes!=='ocultas')for(const id of E.ids)P.cascaSala[id].g.traverseVisible(o=>{if(o.isMesh)peles.push(o);});
  // os mais importantes primeiro; quem bater em um já colocado fica escondido
  for (const r of rotSel.concat(E.mostrarEtiquetas?rotulos:[]).sort((a, b) => a.pr - b.pr)) {
    v3.copy(r.v).project(camera);
    let ok = v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
    const x = v3.x * w + w, y = -v3.y * h + h;
    if (ok && r.pr === 4 && peles.length) {            // nome de cômodo vizinho escondido por uma parede não aparece
      const dist = camera.position.distanceTo(r.v); raioRot.set(camera.position, v3.copy(r.v).sub(camera.position).normalize()); raioRot.far = dist - 0.1;
      if (raioRot.intersectObjects(peles, true).length) ok = false;
    }
    if (ok) for (const q of postos) if (Math.abs(x - q.x) < (r.w + q.w) / 2 + 2 && Math.abs(y - q.y) < (r.h + q.h) / 2 + 2) { ok = false; break; }
    r.el.style.display = ok ? '' : 'none';
    if (ok) { postos.push({ x, y, w: r.w, h: r.h }); r.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; }
  }
}

// ---------- seleção, folgas e cotas ----------
const achar = sel => (sel && sel.tipo === 'peca' ? (P.res[sel.comodo] || []).find(r => r.p.id === sel.id) : null);
const grupoDa = sel => (sel && sel.tipo === 'peca' && P.detalhe[sel.comodo] ? P.detalhe[sel.comodo].pecas.find(g => g.userData.peca.id === sel.id) : sel && sel.tipo === 'abertura' ? (P.aberturas.find(a => a.a.id === sel.id) || {}).g : null);
let modoCotas='obstaculos',ancoraDim='inicio',refsCotas={},refPar='',moverCotas={};
function registrosMedida(id,integrados=false){
 const s=P.malha.porId[id],social=['cozinha','jantar','estar'],ids=integrados&&social.includes(id)?social:[id];
 return ids.flatMap(i=>(P.res[i]||[]).filter(q=>q.env&&!ocultasVista.has(q.p.id)).map(q=>{const t=P.malha.porId[i],e=q.env;return {...q,comodo:i,env:{...e,x0:e.x0+t.x-s.x,x1:e.x1+t.x-s.x,z0:e.z0+t.z-s.z,z1:e.z1+t.z-s.z}};}));
}
function folgasDe(id,r){
 const s=P.malha.porId[id],ids=E.sel?.comodo===id&&E.sel.id===r.p.id?grupoAtual():[],regs=registrosMedida(id).filter(q=>q.p.id===r.p.id||!ids.includes(q.p.id));
 return referenciasFolga(r,s,regs).map(g=>{
  // Na ilha, privilegia a bancada de trabalho, não o pequeno trecho diante da geladeira.
  const preferida=id==='cozinha'&&r.p.id==='COZ-ILHA-APOIO'&&g.lado==='fundos'?'COZ-BANCADA-FUNDOS':undefined;
  const f=escolherFolga(g.refs,refsCotas[g.lado]||preferida),q=regs.find(o=>o.p.id===f.ref);
  const op={esquerda:'direita',direita:'esquerda',fundos:'frente',frente:'fundos'}[g.lado];
  const podeMoverRef=!!q&&podeEditarCota(cotasPosicao(q,s,P.forroDe(id)),op,q.p),podeMoverSel=podeEditarCota(cotasPosicao(r,s,P.forroDe(id)),g.lado,r.p);
  const chave=g.lado+'|'+f.ref,preferirRef=podeMoverRef&&(!podeMoverSel||!!r.p.parede&&!q.p.parede);
  const mover=podeMoverRef&&(moverCotas[chave]==='referencia'||(moverCotas[chave]!=='selecionada'&&preferirRef))?'referencia':'selecionada';
  return {...f,podeMoverRef,podeMoverSel,mover,refs:g.refs.map(f=>({...f,nome:f.tipo==='parede'&&['cozinha','jantar','estar'].includes(id)&&((id!=='cozinha'&&f.lado==='fundos')||(id!=='estar'&&f.lado==='frente'))?'Limite aberto · '+f.lado:f.nome}))};
 });
}
function paresDe(id,r){
 if(!r?.env||r.def.ponto)return [];
 return registrosMedida(id,true).filter(q=>q.p.id!==r.p.id&&q.def?.colide&&!q.def.ponto&&q.p.dentroDe!==r.p.id&&r.p.dentroDe!==q.p.id&&q.p.sobre!==r.p.id&&r.p.sobre!==q.p.id).map(q=>({...distanciaPlanta(r.env,q.env),id:q.p.id,nome:q.p.nome||q.p.id,comodo:q.comodo,vertical:Math.max(0,q.env.y0-r.env.y1,r.env.y0-q.env.y1)})).sort((a,b)=>(a.comodo!==id)-(b.comodo!==id)||a.dist-b.dist);
}
function vaoGeladeira(id,r){
 if(id!=='cozinha'||!['COZ-BANCADA-FUNDOS','COZ-GELADEIRA-RM905'].includes(r.p.id))return null;
 const b=(P.res[id]||[]).find(q=>q.p.id==='COZ-BANCADA-FUNDOS'),f=(P.res[id]||[]).find(q=>q.p.id==='COZ-GELADEIRA-RM905'),s=P.malha.porId[id];
 if(!b?.env||!f?.env||b.p.parede!=='fundos'||f.p.parede!=='fundos')return null;
 return {vao:s.largura-b.env.x1,bancada:b.env.L,esquerda:f.env.x0-b.env.x1,direita:s.largura-f.env.x1,geladeira:f.env.L};
}
function medidaBanquetas(){
 const s=P.malha.porId.cozinha;if(!s)return null;
 const regs=(P.res.cozinha||[]).filter(q=>q.env&&ehBanquetaIlha(q.p.id)&&!ocultasVista.has(q.p.id));if(!regs.length)return null;
 const ilha=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-ILHA-APOIO'),lim=E.divisoes[0]??s.profundidade;
 const bancos=regs.map(q=>q.env),fim=Math.max(...bancos.map(e=>e.z1)),ini=Math.min(...bancos.map(e=>e.z0));
 const pg=grupoDa({tipo:'peca',comodo:'jantar',id:'JAN-MESA-6-OPCOES'});
 let passagem=null;
 if(pg&&!ocultasVista.has('JAN-MESA-6-OPCOES')&&E.cam.moveis){
  pg.updateWorldMatrix(true,true);const box=new THREE.Box3().setFromObject(pg,true);
  if(!box.isEmpty())passagem=passagemBanquetas(bancos,{x0:box.min.x/U-s.x,x1:box.max.x/U-s.x,z0:box.min.z/U-s.z,z1:box.max.z/U-s.z});
 }
 return {fim,linha:lim-fim,ilha:ilha?.env?ini-ilha.env.z1:null,passagem,quantidade:regs.length};
}
function selecaoBanquetas(sel){return sel?.tipo==='peca'&&sel.comodo==='cozinha'&&(sel.id==='COZ-ILHA-APOIO'||ehBanquetaIlha(sel.id));}
function painelBanquetas(){
 if(!selecaoBanquetas(E.sel))return '';
 const m=medidaBanquetas();if(!m)return '';
 const val=E.banquetasAfastamento,fmt=v=>cm(Math.abs(v))+' cm';
 const folga=(v,neg)=>v<0?fmt(v)+' '+neg:fmt(v);
 return '<section class="pos-painel estudo-banquetas"><h4>Banquetas da ilha · teste de circulação</h4><div class="botoes"><button data-acao="banquetas-estudo" data-id="0" class="'+(!val?'ativo':'')+'">Recolher</button><button data-acao="banquetas-estudo" data-id="30" class="'+(val===30?'ativo':'')+'">Afastar 30 cm</button><button data-acao="banquetas-estudo" data-id="50" class="'+(val===50?'ativo':'')+'">Afastar 50 cm</button></div><label class="pos-campo"><span>Afastamento adicional (cm)</span><input type="number" data-banquetas-afastar="1" min="0" max="100" step="1" value="'+val+'"></label><div class="banquetas-resultados">'+(m.ilha===null?'':'<span>Tampo → banquetas <b>'+folga(m.ilha,'sob o tampo')+'</b></span>')+'<span>Banquetas → divisão cozinha/jantar <b>'+folga(m.linha,'dentro do jantar')+'</b></span><span>Banquetas → mesa/cadeiras <b>'+(m.passagem?folga(m.passagem.dist,'de sobreposição em Z'):'Sem referência alinhada disponível')+'</b></span></div><p class="sub">Prévia das '+m.quantidade+' banquetas em direção ao jantar. Medida longitudinal entre caixas nominais das banquetas e envelope do conjunto de jantar desenhado, incluindo cadeiras; não mede o corpo de uma pessoa. As posições definitivas não mudam. '+(val?'Recolha para voltar a editar posições na cozinha.':'Ajuste o afastamento para estudar o uso.')+'</p></section>';
}
function aplicarEstudoBanquetas(valor,registrar=true){
 const v=Number(valor);if(String(valor).trim()===''||!Number.isFinite(v)||v<0||v>100){cachePainel.delete('#fichaCorpo');atualizarUI();aviso('Informe afastamento de 0 a 100 cm.');return;}
 if(v===E.banquetasAfastamento)return;
 if(registrar)registrarVisibilidade();
 E.banquetasAfastamento=v;
 if(regua.medidas.length||regua.pontos.length)limparRegua();
 resolverSala('cozinha');reconstruirEstudo(['cozinha']);construirBlocos();P.problemas=conferir();
 desenharSelecao();refazerRotulos();atualizarUI();pedir();
}
function dadosCorredorPiaIlha(id,r){
 if(id!=='cozinha'||!['COZ-BANCADA-FUNDOS','COZ-ILHA-APOIO'].includes(r.p.id))return null;
 const b=P.res[id].find(q=>q.p.id==='COZ-BANCADA-FUNDOS'),i=P.res[id].find(q=>q.p.id==='COZ-ILHA-APOIO'),s=P.malha.porId[id];
 if(!b?.env||!i?.env||b.p.parede!=='fundos'||i.p.parede||Math.min(b.env.x1,i.env.x1)-Math.max(b.env.x0,i.env.x0)<=.001)return null;
 return {dist:i.env.z0-b.env.z1,max:s.profundidade-(i.env.z1-i.env.z0)-b.env.z1};
}
function editarCota(campo,valor){
 const r=achar(E.sel);if(!r?.env)return;
 const id=E.sel.comodo,s=P.malha.porId[id],forro=P.forroDe(id);let p;
 if(id==='cozinha'&&E.banquetasAfastamento)throw Error('Recolha as banquetas antes de editar a posição ou dimensões da cozinha.');
 if(campo==='vao-geladeira'){
  const b=(P.res[id]||[]).find(q=>q.p.id==='COZ-BANCADA-FUNDOS'),f=(P.res[id]||[]).find(q=>q.p.id==='COZ-GELADEIRA-RM905');
  if(id!=='cozinha'||!b?.env||!f?.env||b.p.id!==r.p.id&&f.p.id!==r.p.id)throw Error('Vão da geladeira indisponível.');
  p=ajustarVaoDireito(b,s,forro,valor);const e=resolver(p,s,b.def,forro);
  if(e.x1>f.env.x0+.001)throw Error('A bancada invadiria a geladeira. Mova a geladeira separadamente antes de reduzir o vão.');
  if(JSON.stringify(p)===JSON.stringify(b.p))return;
  p.status='proposta';P.dados[id].pecas=P.dados[id].pecas.map(q=>q.id===p.id?p:q);aposEdicao(id,false);
  aviso('Vão ajustado pelo comprimento da bancada; geladeira mantida. Confira as folgas de instalação.');return;
 }
 if(campo==='corredor-pia-ilha'){
  if(!dadosCorredorPiaIlha(id,r))throw Error('Corredor da pia indisponível.');
  const b=P.res[id].find(q=>q.p.id==='COZ-BANCADA-FUNDOS'),i=P.res[id].find(q=>q.p.id==='COZ-ILHA-APOIO');p=corredorPiaIlha(b,i,s,forro,valor);
 }else if(campo.startsWith('gap-')){const f=folgasDe(id,r).find(f=>f.lado===campo.slice(4));if(!f)throw Error('Referência não encontrada.');
  if(f.mover==='referencia'){const q=P.res[id].find(q=>q.p.id===f.ref);if(!q||!f.podeMoverRef)throw Error('Referência fixa ou indisponível.');p=moverReferenciaFolga(q,s,forro,f,valor);}
  else p=alterarFolga(r,s,forro,f,valor);
 }
 else if(campo.startsWith('dim-'))p=redimensionarPeca(r,s,forro,campo.slice(4),valor,ancoraDim);
 else p=alterarPosicao(r,s,forro,campo,valor);
 const original=P.dados[id].pecas.find(q=>q.id===p.id);if(JSON.stringify(p)===JSON.stringify(original))return;
 const ids=grupoAtual(),translacao=!campo.startsWith('dim-')&&!['parede','orientacao'].includes(campo);
 if(translacao&&ids.length>1&&ids.includes(p.id)){
  if(campo==='corredor-pia-ilha'&&ids.includes('COZ-BANCADA-FUNDOS'))throw Error('Retire a bancada do grupo para mantê-la fixa.');
  const regs=ids.map(i=>P.res[id].find(q=>q.p.id===i));if(regs.some(q=>!q?.env))throw Error('Peça indisponível.');
  const alteradas=transladarGrupo(regs,s,forro,p.id,p),map=new Map(alteradas.map(q=>[q.id,{...q,status:'proposta'}]));
  P.dados[id].pecas=P.dados[id].pecas.map(q=>map.get(q.id)||q);aposEdicao(id,false);aviso('Grupo deslocado: '+ids.length+' peças. Ctrl+Z desfaz tudo.');return;
 }
 p.status='proposta';P.dados[id].pecas=P.dados[id].pecas.map(q=>q.id===p.id?p:q);aposEdicao(id,false);
 aviso('Movido: '+(p.nome||p.id)+'. Ajuste salvo no rascunho local. Confira interferências.');
}
function desenharSelecao() {
  limpar(G.selecao); for (const r of rotSel) r.el.remove(); rotSel = [];
  if(E.banquetasAfastamento&&['cozinha','jantar','estar'].includes(E.foco)&&E.cam.moveis){const m=medidaBanquetas(),p=m?.passagem,s=P.malha.porId.cozinha;if(p&&p.dist>.05){const x=s.x+p.x,z0=s.z+p.z0,z1=s.z+p.z1,geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x,3,z0),new THREE.Vector3(x,3,z1),new THREE.Vector3(x-3,3,z0),new THREE.Vector3(x+3,3,z0),new THREE.Vector3(x-3,3,z1),new THREE.Vector3(x+3,3,z1)]);geo.userData.descartavel=true;const l=new THREE.LineSegments(geo,matPar);l.renderOrder=24;G.selecao.add(l);novoRotulo('Banquetas / jantar · '+cm(p.dist)+' cm',x,5,(z0+z1)/2,'cota par-medida',rotSel);}}
  for(const id of grupoAtual().filter(i=>i!==E.sel?.id)){const q=(P.res[E.sel.comodo]||[]).find(q=>q.p.id===id),s=P.malha.porId[E.sel.comodo];if(!q?.env)continue;const e=q.env,c=new THREE.LineSegments(geoAresta,matGrupo);c.renderOrder=20;c.scale.set(e.x1-e.x0+1,e.y1-e.y0+1,e.z1-e.z0+1);c.position.set(s.x+(e.x0+e.x1)/2,(e.y0+e.y1)/2,s.z+(e.z0+e.z1)/2);G.selecao.add(c);}
  const r = achar(E.sel);
  if (r && r.env && !ocultasVista.has(r.p.id)) {
    const s = P.malha.porId[E.sel.comodo], e = r.env, cx = s.x + (e.x0 + e.x1) / 2, cz = s.z + (e.z0 + e.z1) / 2;
    const cubo = new THREE.LineSegments(geoAresta, matSel); cubo.renderOrder = 20;
    cubo.scale.set(e.x1 - e.x0 + 1, e.y1 - e.y0 + 1, e.z1 - e.z0 + 1); cubo.position.set(cx, (e.y0 + e.y1) / 2, cz); G.selecao.add(cubo);
    const pts = [], linha = (a, b) => pts.push(new THREE.Vector3(...a), new THREE.Vector3(...b));
    const c=cotasPosicao(r,s,P.forroDe(E.sel.comodo)), y=r.def.ponto?c.cy:Math.max(2,e.y0+2);
    const x0=c.centro?c.cx:e.x0,x1=c.centro?c.cx:e.x1,z0=c.centro?c.cz:e.z0,z1=c.centro?c.cz:e.z1;
    const dim=(nome,v,a,b,campo,kind='parede')=>{if(v<=.05)return;linha(a,b);novoRotulo('<button class="cota-edit" data-acao="editar-cota" data-id="'+UI.esc(campo)+'" title="Editar '+UI.esc(nome)+'">'+UI.esc(nome)+' '+cm(v)+' cm</button>',(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,'cota '+kind,rotSel);};
    const pt=(x,h,z)=>[s.x+x,h,s.z+z];
    if(modoCotas==='parede'||c.centro){
      dim('E',c.esquerda,pt(0,y,c.cz),pt(x0,y,c.cz),'esquerda');
      dim('D',c.direita,pt(x1,y,c.cz),pt(s.largura,y,c.cz),'direita');
      dim('Fds',c.fundos,pt(c.cx,y,0),pt(c.cx,y,z0),'fundos');
      dim('Fr',c.frente,pt(c.cx,y,z1),pt(c.cx,y,s.profundidade),'frente');
    }else for(const f of folgasDe(E.sel.comodo,r)){
      const nome={esquerda:'E',direita:'D',fundos:'Fds',frente:'Fr'}[f.lado];
      dim(nome+(f.tipo==='peca'?' · '+f.quem.replace(/^(COZ|JAN|EST|Q[12]|SUI)-/,'').slice(0,19):''),f.dist,pt(f.p0[0],y,f.p0[1]),pt(f.p1[0],y,f.p1[1]),'gap-'+f.lado,f.tipo==='peca'?'obstaculo':'parede');
    }
    if(!c.centro){
      const horizontal=EIXO[e.frame]==='x',h=e.y1+3;
      dim('Comp.',c.largura,horizontal?pt(e.x0,h,e.z0):pt(e.x0,h,e.z0),horizontal?pt(e.x1,h,e.z0):pt(e.x0,h,e.z1),'dim-largura','tamanho');
      dim('Prof.',c.profundidade,horizontal?pt(e.x1,h,e.z0):pt(e.x0,h,e.z1),horizontal?pt(e.x1,h,e.z1):pt(e.x1,h,e.z1),'dim-profundidade','tamanho');
    }
    dim(r.def.ponto?'Eixo':'Base',c.altura,pt(c.cx,0,c.cz),pt(c.cx,c.altura,c.cz),'altura');
    const par=refPar&&paresDe(E.sel.comodo,r).find(q=>q.id===refPar);
    if(par){const a=pt(par.p0[0],3,par.p0[1]),b=pt(par.p1[0],3,par.p1[1]);const geo=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a),new THREE.Vector3(...b)]);geo.userData.descartavel=true;const ln=new THREE.Line(geo,matPar);ln.renderOrder=24;G.selecao.add(ln);for(const v of [a,b]){const g=new THREE.SphereGeometry(2.2,10,8);g.userData.descartavel=true;const m=new THREE.Mesh(g,matParPonto);m.position.set(...v);m.renderOrder=25;G.selecao.add(m);}novoRotulo('Par · '+cm(par.dist)+' cm',(a[0]+b[0])/2,5,(a[2]+b[2])/2,'cota par-medida',rotSel);}
    if (pts.length) { const geo = new THREE.BufferGeometry().setFromPoints(pts); geo.userData.descartavel = true; const ln = new THREE.LineSegments(geo, matCota); ln.renderOrder = 21; G.selecao.add(ln); }
  } else if (E.sel && E.sel.tipo === 'abertura') {
    const ab = P.aberturas.find(a => a.a.id === E.sel.id);
    if (ab) { const cubo = new THREE.LineSegments(geoAresta, matSel); cubo.renderOrder = 20; cubo.scale.set(ab.r.x1 - ab.r.x0 + 2, ab.r.y1 - ab.r.y0 + 2, ab.r.z1 - ab.r.z0 + 2); cubo.position.set((ab.r.x0 + ab.r.x1) / 2, (ab.r.y0 + ab.r.y1) / 2, (ab.r.z0 + ab.r.z1) / 2); G.selecao.add(cubo); }
  }
  pedir();
}
// Interação de caminhada: seleção por raio e distância; ações individuais, não em lote.
// Placas multitecla da suíte: cada tecla referencia um grupo, compartilhado entre placas.
function teclasDaPeca(p){
 if(!Array.isArray(p?.teclasComandos))return [];
 return p.teclasComandos.map(g=>({nome:g.nome,ids:idsComando(g.ids)})).filter(g=>g.ids.length).map(g=>({...g,on:g.ids.every(id=>{const r=Object.values(P.res).flat().find(q=>q.p.id===id);return !!r&&luzLigada(r.p);})}));
}
function comandosWalk(g){
 if(!g)return [];const u=g.userData,p=u.peca,arr=(u.acoes||[]).map((a,i)=>({nome:a.alvo?(a.rotuloAberto||'Fechar · '+a.rotulo):(a.rotuloFechado||'Abrir · '+a.rotulo),fn:()=>acionar(a)}));
 const teclas=teclasDaPeca(p);if(teclas.length)for(const t of teclas)arr.push({nome:(t.on?'Apagar ':'Acender ')+t.nome,fn:()=>alternarLuz(t.ids)});else if(idsComando(p?.comanda).length)arr.push({nome:'Acionar interruptor',fn:()=>alternarLuz(p.comanda)});
 if(p&&u.luzes?.length)arr.push({nome:luzLigada(p)?'Apagar luz':'Acender luz',fn:()=>alternarLuz(p.modeloPendente==='linear'?idsPendIlha:[p.id])});
 if(portaAlternativa(u.abertura?.id)){for(const h of ['210','240'])arr.push({nome:(alturaPortal(u.abertura.id)===h&&ehPortal(u.abertura)?'✓ ':'')+(h==='210'?'Portal 2,10 m · sem bandeira':'Portal 2,40 m · com bandeira'),fn:()=>trocarEstudoPortal(h,u.abertura.id)});}
 if(u.abertura?.id==='P2')for(const modo of MODOS_P2)arr.push({nome:(sentidoP2(u.abertura)===modo?'✓ ':'')+rotuloSentidoP2(modo),fn:()=>trocarSentidoP2(modo)});
 return arr;
}
function pertoWalk(g){if(!caminhada?.ativo||!g)return false;const p=caminhada.pos,box=new THREE.Box3().setFromObject(g);if(box.isEmpty())return false;
 const x=p.x*U,z=p.z*U;return Math.hypot(x-Math.max(box.min.x,Math.min(x,box.max.x)),z-Math.max(box.min.z,Math.min(z,box.max.z)))<=1.25;
}
function painelWalk(g){
 alvoWalk=g;const el=$('#walkAcoes');el.replaceChildren();el.hidden=!g;if(!g)return;
 const nome=document.createElement('strong');nome.textContent=g.userData.peca?.nome||g.userData.peca?.id||g.userData.abertura?.nome||g.userData.abertura?.id||'Objeto';el.append(nome);
 const lista=document.createElement('div');lista.style.cssText='display:flex;gap:5px;flex-wrap:wrap;max-height:132px;overflow:auto;margin-top:6px';el.append(lista);
 for(const ac of comandosWalk(g)){const b=document.createElement('button');b.textContent=ac.nome;b.addEventListener('click',()=>{if(!pertoWalk(g)){painelWalk(null);aviso('Aproxime-se do objeto.');return;}ac.fn();painelWalk(g.userData.abertura?P.aberturas.find(ab=>ab.a.id===g.userData.abertura.id)?.g||null:g);});lista.append(b);}
 const close=document.createElement('button');close.textContent='Fechar controles';close.addEventListener('click',()=>painelWalk(null));lista.append(close);
}
function interagirWalk(){
 if(!caminhada?.ativo)return;
 const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(0,0),camera);ray.far=3.5;
 const alvos=E.ids.flatMap(id=>(P.detalhe[id]?.pecas||[]).filter(g=>g.visible));alvos.push(...P.aberturas.filter(a=>a.g.visible).map(a=>a.g));
 const walls=[];G.altas.traverseVisible(o=>{if(o.isMesh)walls.push(o);});const limite=ray.intersectObjects(walls,false)[0]?.distance??Infinity;
 for(const hit of ray.intersectObjects(alvos,true)){if(hit.distance>limite+.02)break;let vis=true;for(let o=hit.object;o;o=o.parent)if(!o.visible){vis=false;break;}if(!vis)continue;let g=hit.object;while(g&&!g.userData.peca&&!g.userData.abertura)g=g.parent;
  if(g&&pertoWalk(g)&&comandosWalk(g).length){painelWalk(g);return;}if(g)break;
 }
 aviso('Aproxime-se e mire no objeto, ou toque nele.');
}

function grupoAtual(){
 if(E.sel?.tipo!=='peca'){E.grupo=[];return [];}
 const validos=(P.res[E.sel.comodo]||[]).filter(q=>q.env&&!ocultasVista.has(q.p.id)).map(q=>q.p.id);
 E.grupo=[...new Set([E.sel.id,...E.grupo])].filter(i=>validos.includes(i));return E.grupo;
}
function selecionar(sel,somar=false,compacto=false){
 const anterior=E.sel;
 if(somar&&sel?.tipo==='peca'&&E.sel?.tipo==='peca'){
  if(sel.comodo!==E.sel.comodo){aviso('Selecione peças do mesmo cômodo.');return;}
  const ids=grupoAtual();
  if(ids.includes(sel.id)){E.grupo=ids.filter(i=>i!==sel.id);sel=E.sel.id===sel.id?(E.grupo.length?{tipo:'peca',comodo:sel.comodo,id:E.grupo[0]}:null):E.sel;}
  else{E.grupo=[...ids,sel.id];sel=E.sel;}
 }else E.grupo=sel?.tipo==='peca'?[sel.id]:[];
 if(E.sel?.id!==sel?.id||E.sel?.comodo!==sel?.comodo){refsCotas={};refPar='';moverCotas={};}
 E.sel=sel;if(sel&&!caminhada?.ativo)E.fichaMin=!!(compacto&&mobile115()&&!E.editar&&!E.multi&&!somar);desenharSelecao();atualizarUI();
 if(anterior?.id!==sel?.id||anterior?.comodo!==sel?.comodo||anterior?.tipo!==sel?.tipo){const corpo=$('#fichaCorpo');corpo.scrollTop=0;$('#ficha').scrollTop=0;}
}
function painelGrupo(){
 if(E.sel?.tipo!=='peca')return '';
 const id=E.sel.comodo,ids=grupoAtual(),regs=(P.res[id]||[]).filter(q=>q.env&&!ocultasVista.has(q.p.id)),nome=q=>UI.esc(q?.p.nome||q?.p.id||'Peça');
 return '<section class="pos-painel grupo-painel"><h4>Seleção múltipla · '+ids.length+'</h4><p class="sub">Ctrl/Shift + clique ou modo Selecionar vários. A principal define as cotas; as demais acompanham o deslocamento.</p>'+ids.map(i=>'<div class="grupo-item"><button data-acao="grupo-principal" data-id="'+UI.esc(i)+'" class="'+(i===E.sel.id?'ativo':'')+'">'+(i===E.sel.id?'Principal · ':'')+nome(regs.find(q=>q.p.id===i))+'</button><button data-acao="grupo-retirar" data-id="'+UI.esc(i)+'" aria-label="Retirar">×</button></div>').join('')+'<label class="pos-campo"><span>Adicionar peça</span><select data-grupo-add="1"><option value="">Escolher…</option>'+regs.filter(q=>!ids.includes(q.p.id)).map(q=>'<option value="'+UI.esc(q.p.id)+'">'+nome(q)+'</option>').join('')+'</select></label><div class="botoes"><button data-acao="grupo-modo" aria-pressed="'+E.multi+'">'+(E.multi?'Encerrar seleção múltipla':'Selecionar vários')+'</button>'+(ids.length>1?'<button data-acao="grupo-limpar">Manter só principal</button>':'')+(id==='cozinha'&&ids.includes('COZ-ILHA-APOIO')?'<button data-acao="grupo-ilha">Ilha + banquetas</button>':'')+'</div><small>Somente translação conjunta. Instalações só acompanham se selecionadas explicitamente. Todos devem caber no cômodo.</small></section>';
}

function trocarModeloPorta(id,modelo){
  if(!portaAlternativa(id)||!['original','vidro'].includes(modelo))return;
  const v=P.malha.vaos.find(v=>v.a.id===id);
  if(!v||!modelosOriginais.has(id))return;
  const novo=modelo==='vidro'?'vidro-quadriculado':modelosOriginais.get(id);
  $('#luz'+id).value=modelo;
  if(v.a.modelo!==novo){
    v.a.modelo=novo;construirEsquadrias(true);
    luzNatural?.invalidate();atualizarVisibilidade();sombraSuja=true;pedir();
  }
  if(!caminhada?.ativo)selecionar({tipo:'abertura',id});
}
function acionar(a) { if (typeof a.escolher === 'function') { a.escolher(); pedir(); return; } a.alvo = a.alvo ? 0 : 1; animando.add(a); pedir(); }
function alternarLuz(ids, forcar) {
  ids=idsComando(ids);const acha=i=>Object.values(P.res).flat().find(q=>q.p.id===i);const existentes=ids.filter(i=>acha(i));const visiveis=new Set(sociaisTeto.flatMap(id=>registrosTeto(id).map(r=>r.p.id)));const valid=existentes.filter(i=>!sociaisTeto.some(id=>(P.res[id]||[]).some(r=>r.p.id===i))||visiveis.has(i));if(!valid.length)return;
  const idsAtuais=[...new Set(valid.flatMap(i=>modeloPendenteIlha==='linear'&&idsPendIlha.includes(i)?idsPendIlha:[i]))];const todas=idsAtuais.every(i=>luzLigada(acha(i).p));for(const i of idsAtuais)E.luz[i]=forcar??!todas;
  aplicarLuzes();
  atualizarUI();
}

// toque / clique
const raio = new THREE.Raycaster(), ndc = new THREE.Vector2();
let toque = null;
const dedos115=new Set();let gesto115=false;
// Régua V93: medidas independentes por sessão, pontos reais e projeção explícita.
const regua={ativa:false,pontos:[],grupo:new THREE.Group(),previa:null,modo:'auto',snap:true,bruto:null,medidas:[],seq:0,labels:[],hover:null};
cena.add(regua.grupo);
const painelRegua=$('#painelRegua'),etiquetaRegua=$('#etiquetaRegua');
const materialRegua=new THREE.MeshBasicMaterial({color:0xe55225,depthTest:false});
const materialBruto=new THREE.MeshBasicMaterial({color:0x2288bb,depthTest:false});
const linhaRegua=new THREE.LineBasicMaterial({color:0xe55225,depthTest:false});
const guiaRegua=new THREE.LineBasicMaterial({color:0x2288bb,depthTest:false,transparent:true,opacity:.8});
const formatoRegua=v=>cm(v/U)+' cm';
const nomesEixo={x:'Largura X',z:'Comprimento Z',y:'Altura Y',livre:'Livre 3D',planta:'Planta'};
const coordRegua=p=>'X '+cm(p.x/U)+' · Y '+cm(p.y/U)+' · Z '+cm(p.z/U)+' cm';
function textoRegua(t){$('#resultadoRegua').textContent=t;}
function cancelarRegua(){regua.pontos=[];regua.previa=null;regua.bruto=null;regua.hover=null;desenharRegua();textoRegua('Marque A; depois B.');}
function atualizarListaRegua(){
 $('#listaRegua').innerHTML=regua.medidas.map(m=>'<div class="regua-item"><div><b>M'+m.id+' · '+formatoRegua(m.a.p.distanceTo(m.b))+'</b> <small>'+nomesEixo[m.modo]+'</small><br><small>A: '+UI.esc(m.a.nome)+' · '+UI.esc(coordRegua(m.a.p))+'</small><br><small>B: '+UI.esc(m.hit.nome)+' · '+UI.esc(coordRegua(m.hit.p))+'</small>'+(m.hit.p.distanceTo(m.b)>.001?'<br><small>B projetado: '+UI.esc(coordRegua(m.b))+'</small>':'')+'</div><button data-acao="regua-remover" data-id="'+m.id+'" aria-label="Excluir medida '+m.id+'">×</button></div>').join('');
}
function limparRegua(){regua.medidas=[];regua.seq=0;cancelarRegua();atualizarListaRegua();}
function ativarRegua(on){
 regua.ativa=on;cancelarRegua();regua.grupo.visible=on;painelRegua.hidden=!on;$('#miraRegua').hidden=!on||!$('#centroRegua').checked;
 $('#btRegua').classList.toggle('ativo',on);$('#btRegua').setAttribute('aria-pressed',String(on));tela.style.cursor=on?'crosshair':'';
 if(on){elFixa.hidden=true;mostrarSonda(null);atualizarListaRegua();}else for(const l of regua.labels)l.el.hidden=true;
 if(mobile115())atualizarUI();pedir();
}
function raioRegua(px,py){
 const b=tela.getBoundingClientRect();ndc.set((px-b.left)/b.width*2-1,-(py-b.top)/b.height*2+1);
 camera.updateMatrixWorld(true);raio.setFromCamera(ndc,camera);cena.updateMatrixWorld(true);
 const alvos=[];for(const k of ['chao','muro','telhado','pisos','baixas','altas','salas','varandaBaixa','varandaAlta','blocos','detalhes','esquadrias'])if(G[k]?.visible)G[k].traverseVisible(o=>{if(o.isMesh)alvos.push(o);});
 const hit=raio.intersectObjects(alvos,false)[0];if(!hit)return null;
 let g=hit.object;while(g&&!g.userData.peca&&!g.userData.abertura&&!g.userData.comodo)g=g.parent;
 const nome=g?.userData.peca?.id||g?.userData.abertura?.id||g?.userData.comodo||'superfície visível';
 let p=hit.point.clone(),captura='clique livre';
 if(regua.snap){
  const cand=[],r=g?.userData.r,s=g&&P.malha.porId[g.userData.comodo];
  if(r?.env&&s)for(const q of pontosCaixa(r.env))cand.push({p:new THREE.Vector3((s.x+q.x)*U,q.y*U,(s.z+q.z)*U),tipo:q.tipo+' nominal'});
  else if(hit.face&&!hit.object.isInstancedMesh){const pos=hit.object.geometry.attributes.position;const vs=[hit.face.a,hit.face.b,hit.face.c].map(i=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(hit.object.matrixWorld));for(const v of vs)cand.push({p:v,tipo:'vértice da malha'});}
  let melhor=16;for(const c of cand){const q=c.p.clone().project(camera),dist=Math.hypot(b.left+(q.x+1)*b.width/2-px,b.top+(1-q.y)*b.height/2-py);if(q.z>=-1&&q.z<=1&&dist<melhor&&c.p.distanceTo(hit.point)<.45){melhor=dist;p=c.p;captura=c.tipo;}}
 }
 return {p,captura,nome:nome+' · '+captura};
}
function travarRegua(p){
 const a=regua.pontos[0]?.p;let modo=regua.modo;if(!a)return {p:p.clone(),modo:'livre'};
 const d=p.clone().sub(a);if(modo==='auto')modo=Math.abs(d.x)>=Math.abs(d.z)?'x':'z';
 if(modo==='livre')return {p:p.clone(),modo};if(modo==='planta')return {p:new THREE.Vector3(p.x,a.y,p.z),modo};
 const q=a.clone();q[modo]=p[modo];return {p:q,modo};
}
function desenharRegua(){
 for(const o of [...regua.grupo.children]){regua.grupo.remove(o);o.geometry.dispose();}
 for(const l of regua.labels)l.el.remove();regua.labels=[];etiquetaRegua.hidden=true;
 const marca=(p,mat)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(.025,10,8),mat);o.position.copy(p);o.renderOrder=100;regua.grupo.add(o);};
 const linha=(a,b,mat)=>{const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints([a,b]),mat);o.renderOrder=101;regua.grupo.add(o);};
 const label=(p,t,cls)=>{const el=document.createElement('span');el.className='regua-label '+cls;el.textContent=t;document.body.append(el);regua.labels.push({el,p:p.clone()});};
 const desenha=(a,b,hit,id)=>{marca(a,materialRegua);marca(b,materialRegua);linha(a,b,linhaRegua);label(a,id+' A','extremo');label(b,id+' B','extremo');label(a.clone().lerp(b,.5),id+' · '+formatoRegua(a.distanceTo(b)),'valor');if(hit&&hit.distanceTo(b)>.001){marca(hit,materialBruto);linha(b,hit,guiaRegua);label(hit,id+' B real','bruto');}};
 for(const m of regua.medidas)desenha(m.a.p,m.b,m.hit.p,'M'+m.id);
 const a=regua.pontos[0]?.p,b=regua.previa?.p;if(a&&b)desenha(a,b,regua.bruto,'Prévia');else if(a){marca(a,materialRegua);label(a,'A','extremo');}
 if(regua.hover){marca(regua.hover.p,materialBruto);label(regua.hover.p,regua.hover.captura,'bruto');}
 regua.grupo.visible=regua.ativa;pedir();
}
function resultadoRegua(a,b,modo,previa){
 const d=b.clone().sub(a);textoRegua((previa?'Prévia · ':'')+nomesEixo[modo]+': '+formatoRegua(d.length())+' | X '+formatoRegua(Math.abs(d.x))+' · Z '+formatoRegua(Math.abs(d.z))+' · Y '+formatoRegua(Math.abs(d.y)));
}
function aceitarRegua(hit,previa=false){
 if(!hit)return;
 if(!regua.pontos.length){if(previa){regua.hover=hit;desenharRegua();textoRegua('A · '+hit.nome+' · '+coordRegua(hit.p));return;}regua.hover=null;regua.pontos=[hit];textoRegua('A: '+hit.nome+' · '+coordRegua(hit.p)+'. Marque B.');desenharRegua();return;}
 const q=travarRegua(hit.p);regua.bruto=hit.p;regua.previa=q;
 if(previa){resultadoRegua(regua.pontos[0].p,q.p,q.modo,true);desenharRegua();return;}
 if(regua.medidas.length>=30){textoRegua('Limite de 30 medidas. Exclua uma para continuar.');return;}
 const m={id:++regua.seq,a:regua.pontos[0],b:q.p.clone(),hit,modo:q.modo};regua.medidas.push(m);regua.pontos=[];regua.previa=null;regua.bruto=null;regua.hover=null;
 resultadoRegua(m.a.p,m.b,m.modo,false);atualizarListaRegua();desenharRegua();
}
function pontoRegua(px,py,previa=false){
 if(!regua.ativa)return;const hit=raioRegua(px,py);
 if(!hit){if(!previa)textoRegua('Clique sobre uma superfície visível.');else if(regua.hover){regua.hover=null;desenharRegua();}return;}
 aceitarRegua(hit,previa);
}
function posicionarRegua(){
 const r=tela.getBoundingClientRect();for(const l of regua.labels){const p=l.p.clone().project(camera);l.el.hidden=!regua.ativa||p.z< -1||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1;l.el.style.left=(r.left+(p.x+1)*r.width/2)+'px';l.el.style.top=(r.top+(1-p.y)*r.height/2)+'px';}
}
$('#modoRegua').addEventListener('change',e=>{regua.modo=e.target.value;if(regua.pontos.length&&regua.bruto){regua.previa=travarRegua(regua.bruto);desenharRegua();}});
$('#snapRegua').addEventListener('change',e=>{regua.snap=e.target.checked;});
$('#centroRegua').addEventListener('change',e=>{$('#miraRegua').hidden=!e.target.checked||!regua.ativa;});
$('#marcarRegua').addEventListener('click',()=>{const b=tela.getBoundingClientRect();pontoRegua(b.left+b.width/2,b.top+b.height/2);});
$('#reguaCoordenada').addEventListener('click',()=>{const vals=['X','Y','Z'].map(k=>$('#regua'+k).value);if(vals.some(v=>v.trim()===''||!Number.isFinite(Number(v)))){textoRegua('Preencha X, Y e Z em cm.');return;}aceitarRegua({p:new THREE.Vector3(...vals.map(v=>Number(v)*U)),nome:'coordenada digitada',captura:'exata'});});
let ultimaPreviaRegua=0;
tela.addEventListener('pointermove',e=>{if(regua.ativa&&e.pointerType==='mouse'&&!e.buttons&&performance.now()-ultimaPreviaRegua>45){ultimaPreviaRegua=performance.now();pontoRegua(e.clientX,e.clientY,true);}});
tela.addEventListener('pointerdown', e => { if(mobile115()&&e.pointerType==='touch'&&!caminhada?.ativo){dedos115.add(e.pointerId);if(dedos115.size>1)gesto115=true;if(gesto115){toque=null;return;}}if(caminhada?.ativo&&toque)return;toque = { x: e.clientX, y: e.clientY, t: performance.now(), id:e.pointerId }; });
tela.addEventListener('pointercancel',e=>{dedos115.delete(e.pointerId);if(!dedos115.size)gesto115=false;if(toque?.id===e.pointerId)toque=null;});
tela.addEventListener('pointerup', e => {
  if(e.pointerType==='touch'&&dedos115.has(e.pointerId)){dedos115.delete(e.pointerId);const ignorar=gesto115;if(!dedos115.size)gesto115=false;if(ignorar){toque=null;return;}}
  if (!toque||toque.id!==e.pointerId) return;
  const d = Math.hypot(e.clientX - toque.x, e.clientY - toque.y), dt = performance.now() - toque.t; toque = null;
  if (d > 7 || dt > 700) return;
  const b = tela.getBoundingClientRect();
  ndc.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); raio.setFromCamera(ndc, camera);
  if(E.guiaModo){marcarGuia();return;}
  if (regua.ativa) { if(!$('#centroRegua').checked)pontoRegua(e.clientX,e.clientY); return; }
  if (!E.foco) {
    const piso=raio.intersectObjects(G.pisos.children.filter(o=>o.userData.comodo),false)[0];
    const alvos=P.aberturas.filter(ab=>portaAlternativa(ab.a.id)&&ab.g.visible).map(ab=>ab.g);
    const hit=raio.intersectObjects(alvos,true).find(h=>{for(let o=h.object;o;o=o.parent)if(!o.visible)return false;return true;});
    if(hit&&(!piso||hit.distance<=piso.distance+.02)){
      let o=hit.object;while(o&&!o.userData.abertura)o=o.parent;
      if(o){selecionar({tipo:'abertura',id:o.userData.abertura.id});return;}
    }
    if(piso)focar(piso.object.userData.comodo);return;
  }
  const alvos = []; for (const id of E.ids) for (const pg of P.detalhe[id].pecas) if (pg.visible) alvos.push(pg);
  for (const ab of P.aberturas) if (ab.g.visible) alvos.push(ab.g);
  const visivel=o=>{for(let g=o;g;g=g.parent)if(!g.visible)return false;return true;};
  let paredeDist=Infinity;if(caminhada?.ativo){const wall=[];G.altas.traverseVisible(o=>{if(o.isMesh)wall.push(o);});paredeDist=raio.intersectObjects(wall,false)[0]?.distance??Infinity;}
  for (const hit of raio.intersectObjects(alvos, true)) {if(!visivel(hit.object)||hit.distance>paredeDist+.02)continue;
    let o = hit.object; while (o && !(o.userData.peca || o.userData.abertura)) o = o.parent;
    if (!o) continue;
    if(caminhada?.ativo){if(pertoWalk(o)&&comandosWalk(o).length)painelWalk(o);else aviso('Aproxime-se de um objeto interativo.');return;}
    if (o.userData.abertura) { if(permiteCliqueDireto({modo:modoClique114,editar:E.editar,multi:E.multi,modificador:e.ctrlKey||e.shiftKey||e.metaKey,regua:regua.ativa,guia:E.guiaModo})&&!portaAlternativa(o.userData.abertura.id))for (const a of o.userData.acoes) acionar(a); selecionar({ tipo: 'abertura', id: o.userData.abertura.id },false,true); return; }
    const p = o.userData.peca;
    if(E.multi||e.ctrlKey||e.shiftKey||e.metaKey){selecionar({tipo:'peca',comodo:o.userData.comodo,id:p.id},true);return;}
    if(permiteCliqueDireto({modo:modoClique114,editar:E.editar,multi:E.multi,modificador:e.ctrlKey||e.shiftKey||e.metaKey,regua:regua.ativa,guia:E.guiaModo})){
      const ac=acaoDireta(hit.object,o);if(ac){const nome=rotuloAcao(ac);acionar(ac);if(mobile115())E.fichaMin=true;if(E.sel?.id!==p.id||E.sel?.comodo!==o.userData.comodo){E.sel={tipo:'peca',comodo:o.userData.comodo,id:p.id};E.grupo=[p.id];refsCotas={};refPar='';moverCotas={};desenharSelecao();}atualizarUI();aviso(nome,1600);return;}
      const ts=teclasDaPeca(p);
      if(ts.length){
        // O catálogo desenha teclas com passo vertical de 3,1 cm, de baixo para cima.
        // A ordem de comando é de cima para baixo; clicar na borda só abre a ficha.
        const local=o.worldToLocal(hit.point.clone()),env=o.userData.r.env;
        if(p.layoutTeclas==='2x2'){
          const idx=(local.y>env.A/2?0:2)+(local.x>env.L/2?1:0);
          const x=env.L/2+(idx%2?2.35:-2.35),y=env.A/2+(idx<2?2.35:-2.35);
          if(ts[idx]&&Math.abs(local.x-x)<=2&&Math.abs(local.y-y)<=2)alternarLuz(ts[idx].ids);
        }else{
          const idx=Math.round((env.A/2+(ts.length-1)*3.1/2-local.y)/3.1);
          if(idx>=0&&idx<ts.length&&Math.abs(local.x-env.L/2)<=1.9&&Math.abs(local.y-(env.A/2+((ts.length-1)/2-idx)*3.1))<=1.3)alternarLuz(ts[idx].ids);
        }
      }else if (idsComando(p.comanda).length) alternarLuz(p.comanda); else if (o.userData.luzes.length) alternarLuz(p.modeloPendente==='linear'?idsPendIlha:[p.id]);
    }
    selecionar({ tipo: 'peca', comodo: o.userData.comodo, id: p.id },false,true); return;
  }
  selecionar(null);
});

// ---------- referência: o que está sob o cursor, em medidas que servem para o pedido ----------
// O cálculo é geométrico (raio contra o piso e as quatro paredes do cômodo), sem varrer a malha das paredes.
// Só as peças passam pelo raycaster. Roda no máximo uma vez por quadro e nunca durante o arrasto da câmera.
const elSonda = $('#sonda'), elFixa = $('#sondaFixa'), ARTIGO = { fundos: 'dos fundos', frente: 'da frente', esquerda: 'esquerda', direita: 'direita' };
const matRef = new THREE.LineBasicMaterial({ color: 0x1f6fd6, depthTest: false, transparent: true });
const geoRef = new THREE.BufferGeometry(); geoRef.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
const linRef = new THREE.LineSegments(geoRef, matRef); linRef.renderOrder = 22; linRef.frustumCulled = false; linRef.visible = false; G.ref.add(linRef);
const eixos = new THREE.Group(); G.ref.add(eixos);
function desenharEixos() {
  limpar(eixos);
  if (!E.foco || !E.ref || !E.mostrarEtiquetas) return;
  for (const id of E.ids) {
    const s = P.malha.porId[id], c = 45, o = [s.x0 + 1, 1, s.z0 + 1];
    for (const [cor, d] of [[0xd0402c, [c, 0, 0]], [0x2f9e57, [0, c, 0]], [0x1f6fd6, [0, 0, c]]]) {
      const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...o), new THREE.Vector3(o[0] + d[0], o[1] + d[1], o[2] + d[2])]); g.userData.descartavel = true;
      const mt = new THREE.LineBasicMaterial({ color: cor, depthTest: false, transparent: true }); mt.userData.descartavel = true;
      const l = new THREE.Line(g, mt); l.renderOrder = 19; eixos.add(l);
    }
  }
}
const r1 = v => Math.round(v);
function lerPonto(px, py) {
  if (!E.foco) return null;
  const b = tela.getBoundingClientRect();
  ndc.set(((px - b.left) / b.width) * 2 - 1, -((py - b.top) / b.height) * 2 + 1); raio.setFromCamera(ndc, camera);
  const o = raio.ray.origin, d = raio.ray.direction, ox = o.x / U, oy = o.y / U, oz = o.z / U;
  let melhor = null;
  const tenta = (t, dados) => { if (t > 0.5 && (!melhor || t < melhor.t)) melhor = { t, ...dados }; };
  for (const id of E.ids) {
    const s = P.malha.porId[id], H = P.forroDe(id);
    if (d.y < -1e-6) { const t = -oy / d.y, x = ox + d.x * t, z = oz + d.z * t; if (x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) tenta(t, { tipo: 'piso', s, x: x - s.x0, y: 0, z: z - s.z0 }); }
    if (s.aberto) continue;
    const abs = aberturasDaSala(P.malha, s);
    for (const [parede, eixo, plano, entra] of [['fundos', 'z', s.z0, d.z < 0], ['frente', 'z', s.z1, d.z > 0], ['esquerda', 'x', s.x0, d.x < 0], ['direita', 'x', s.x1, d.x > 0]]) {
      if (!entra) continue;
      const t = eixo === 'z' ? (plano - oz) / d.z : (plano - ox) / d.x, x = ox + d.x * t - s.x0, y = oy + d.y * t, z = oz + d.z * t - s.z0;
      const ao = eixo === 'z' ? x : z, tot = eixo === 'z' ? s.largura : s.profundidade;
      if (y < 0 || y > H || ao < 0 || ao > tot) continue;
      const ab = abs.find(a => a.parede === parede && ao >= a.s0 && ao <= a.s1 && y >= a.y0 && y <= a.y1);
      if (ab && ab.a.integrado) continue;                       // não há parede ali: o raio segue para o outro trecho do cômodo
      tenta(t, { tipo: 'parede', s, parede, x: eixo === 'z' ? x : (parede === 'esquerda' ? 0 : s.largura), y, z: eixo === 'x' ? z : (parede === 'fundos' ? 0 : s.profundidade), ao, tot, ab: ab ? ab.a : null });
    }
  }
  const alvos = []; for (const id of E.ids) for (const pg of P.detalhe[id].pecas) if (pg.visible) alvos.push(pg);
  const hit = raio.intersectObjects(alvos, true)[0];
  if (hit && (!melhor || hit.distance / U < melhor.t + 0.5)) {
    let g = hit.object; while (g && !g.userData.peca) g = g.parent;
    if (g) { const r = g.userData.r, s = P.malha.porId[g.userData.comodo]; melhor = { t: hit.distance / U, tipo: 'peca', s, r, x: hit.point.x / U - s.x0, y: hit.point.y / U, z: hit.point.z / U - s.z0 }; }
  }
  if (!melhor) return null;
  const m = melhor, s = m.s, W = s.largura, D = s.profundidade, X = r1(m.x), Y = r1(m.y), Z = r1(m.z), sx = s.x0, sz = s.z0, ref = { ...m, guias: [] };
  const xyz = `X ${X} · Y ${Y} · Z ${Z}`;
  const perto = (v, tot, a, bb) => (v <= tot - v ? [r1(v), a, r1(tot - v), bb] : [r1(tot - v), bb, r1(v), a]);
  if (m.tipo === 'parede') {
    const eX = EIXO[m.parede] === 'x', [n1, l1, n2, l2] = perto(m.ao, m.tot, eX ? 'da esquerda' : 'dos fundos', eX ? 'da direita' : 'da frente');
    ref.titulo = `Parede ${ARTIGO[m.parede]}${m.ab ? ` · ${m.ab.tipo === 'janela' ? 'janela' : m.ab.tipo === 'porta' ? 'porta' : 'vão'} ${m.ab.id}` : ''}`;
    ref.linhas = [`<b>${n1}</b> ${l1} · ${n2} ${l2}`, `<b>${Y}</b> do piso`, xyz];
    ref.copia = `na parede ${ARTIGO[m.parede]} do cômodo ${s.nome}, a ${n1} cm ${l1} e ${Y} cm do piso`;
    ref.json = `"parede": "${m.parede}", "${{ 'da esquerda': 'daEsquerda', 'da direita': 'daDireita', 'dos fundos': 'dosFundos', 'da frente': 'daFrente' }[l1]}": ${n1}, "doPiso": ${Y}`;
    const wx = sx + m.x, wz = sz + m.z, fim = l1 === 'da esquerda' || l1 === 'dos fundos' ? 0 : m.tot, e = 1.5;
    const px2 = eX ? [sx + fim, m.y, wz + (m.parede === 'fundos' ? e : -e)] : [wx + (m.parede === 'esquerda' ? e : -e), m.y, sz + fim];
    const aqui = eX ? [wx, m.y, wz + (m.parede === 'fundos' ? e : -e)] : [wx + (m.parede === 'esquerda' ? e : -e), m.y, wz];
    ref.guias = [[aqui, px2], [aqui, [aqui[0], 0, aqui[2]]]];
  } else if (m.tipo === 'piso') {
    const [a1, la, a2, lb] = perto(m.x, W, 'da esquerda', 'da direita'), [c1, lc, c2, ld] = perto(m.z, D, 'dos fundos', 'da frente');
    ref.titulo = `Piso · ${s.nome}`;
    ref.linhas = [`<b>${a1}</b> ${la} · ${a2} ${lb}`, `<b>${c1}</b> ${lc} · ${c2} ${ld}`, xyz];
    ref.copia = `no piso do cômodo ${s.nome}, a ${a1} cm da parede ${la.slice(3)} e ${c1} cm da parede ${lc.replace(/^d[ao]s? /, lc.startsWith('dos') ? 'dos ' : 'da ')}`;
    const chave = { 'da esquerda': 'daEsquerda', 'da direita': 'daDireita', 'dos fundos': 'dosFundos', 'da frente': 'daFrente' };
    ref.json = `"${chave[la]}": ${a1}, "${chave[lc]}": ${c1}`;
    const aqui = [sx + m.x, 1.5, sz + m.z];
    ref.guias = [[aqui, [la === 'da esquerda' ? sx : sx + W, 1.5, aqui[2]]], [aqui, [aqui[0], 1.5, lc === 'dos fundos' ? sz : sz + D]]];
  } else {
    const p = m.r.p, e = m.r.env, def = m.r.def;
    ref.titulo = `${p.id} · ${def.rotulo || p.tipo}`;
    ref.linhas = [def.ponto ? `eixo a <b>${r1((e.y0 + e.y1) / 2)}</b> do piso` : `<b>${cm(e.L)} × ${cm(e.P)} × ${cm(e.A)}</b> cm (L × P × A)`,
      `${p.parede ? 'parede ' + ARTIGO[p.parede] + ' · ' : ''}base a ${cm(e.y0)} · topo a ${cm(e.y1)}`, `neste ponto: ${xyz}`];
    ref.copia = `a peça ${p.id} (${def.rotulo || p.tipo}${p.nome ? ', ' + p.nome : ''}) do cômodo ${s.nome}`;
    ref.json = `"id": "${p.id}"`;
  }
  return ref;
}
let sondaPend = null, sondaAtual = null,ultimaSonda=0;
function mostrarSonda(ref, px, py) {
  if(!E.mostrarEtiquetas)ref=null;
  sondaAtual = ref;
  const pos = geoRef.attributes.position; let n = 0;
  if (ref) for (const [a, b2] of ref.guias) { pos.setXYZ(n++, ...a); pos.setXYZ(n++, ...b2); }
  for (let i = n; i < 8; i++) pos.setXYZ(i, 0, -9999, 0);
  pos.needsUpdate = true; linRef.visible = !!ref && n > 0;
  if (!ref) { elSonda.hidden = true; pedir(); return; }
  elSonda.innerHTML = `<strong>${UI.esc(ref.titulo)}</strong>${ref.linhas.map(l => `<span>${l}</span>`).join('')}<em>duplo clique fixa · C copia</em>`;
  elSonda.hidden = false;
  const b = tela.getBoundingClientRect(), w = elSonda.offsetWidth, h = elSonda.offsetHeight;
  elSonda.style.transform = `translate(${Math.min(px - b.left + 16, b.width - w - 8).toFixed(0)}px,${Math.max(8, Math.min(py - b.top + 18, b.height - h - 8)).toFixed(0)}px)`;
  pedir();
}
function fixarSonda(ref, px, py) {
  if (!ref || !E.mostrarEtiquetas) return;
  elFixa.innerHTML = `<strong>${UI.esc(ref.titulo)}</strong>${ref.linhas.map(l => `<span>${l}</span>`).join('')}<code>${UI.esc(ref.json)}</code>
    <div class="botoes"><button class="primario" data-acao="ref-pedido">Pôr no pedido da IA</button><button data-acao="ref-copiar">Copiar</button><button data-acao="ref-fechar">Fechar</button></div>`;
  elFixa.hidden = false; elFixa.ref = ref;
  const b = tela.getBoundingClientRect(), w = elFixa.offsetWidth, h = elFixa.offsetHeight;
  elFixa.style.transform = `translate(${Math.max(8, Math.min(px - b.left + 14, b.width - w - 8)).toFixed(0)}px,${Math.max(8, Math.min(py - b.top + 14, b.height - h - 8)).toFixed(0)}px)`;
  elSonda.hidden = true;
}
const textoRef = ref => `${ref.copia}  [${ref.json}]`;
tela.addEventListener('pointermove', e => {
  if (!E.mostrarEtiquetas || regua.ativa || !E.ref || !E.foco || e.pointerType !== 'mouse' || e.buttons) { if (!elSonda.hidden) mostrarSonda(null); return; }
  if(orbitando||tween||caminhada?.ativo||performance.now()-ultimaSonda<100)return;ultimaSonda=performance.now();
  const novo = !sondaPend; sondaPend = { x: e.clientX, y: e.clientY };
  if (novo) requestAnimationFrame(() => { const q = sondaPend; sondaPend = null; if (q && E.ref && E.foco) mostrarSonda(lerPonto(q.x, q.y), q.x, q.y); });
});
tela.addEventListener('pointerleave', () => { sondaPend = null; mostrarSonda(null); });
tela.addEventListener('dblclick', e => { if (E.mostrarEtiquetas && !regua.ativa && E.ref && E.foco) fixarSonda(lerPonto(e.clientX, e.clientY), e.clientX, e.clientY); });
// toque ou caneta: segurar parado por meio segundo fixa a referência
let segura = null;
tela.addEventListener('pointerdown', e => { clearTimeout(segura); if (caminhada?.ativo || !E.mostrarEtiquetas || regua.ativa || e.pointerType === 'mouse' || !E.ref || !E.foco) return; const x = e.clientX, y = e.clientY; segura = setTimeout(() => { if (toque && Math.hypot(toque.x - x, toque.y - y) < 8) { const ref = lerPonto(x, y); mostrarSonda(ref, x, y); fixarSonda(ref, x, y); toque = null; } }, 520); });
for (const ev of ['pointerup', 'pointercancel']) tela.addEventListener(ev, () => clearTimeout(segura));
tela.addEventListener('pointermove', e => { if (segura && toque && Math.hypot(e.clientX - toque.x, e.clientY - toque.y) > 8) clearTimeout(segura); });
controles.addEventListener('start', () => { elFixa.hidden = true; });

// ---------- conferência (nunca derruba a página) ----------
function conferir() {
  let lista;
  try { const rs=P.res.cozinha||[];lista = validar(rs.some(q=>q.envOriginal)?{...P,res:{...P.res,cozinha:rs.map(q=>q.envOriginal?{...q,env:q.envOriginal}:q)}}:P); } catch (e) { console.error(e); lista = [{ nivel: 'erro', comodo: null, id: null, msg: 'A conferência automática falhou: ' + e.message }]; }
  for (const [id, notas] of Object.entries(P.notas)) for (const n of notas)
    lista.push({ nivel: n.nivel === 'conserto' ? 'aviso' : n.nivel, comodo: id, id: n.id, msg: (n.nivel === 'conserto' ? 'Corrigido ao abrir (salve para gravar): ' : '') + (n.id ? n.id + ': ' : '') + n.msg });
  for (const id of Object.keys(P.res)) for (const r of P.res[id]) if (r.erroDado) lista.push({ nivel: 'erro', comodo: id, id: r.p.id, msg: `${r.p.id || 'Peça'}: dado inválido (${r.erroDado}).` });
  const ordem = { erro: 0, aviso: 1, info: 2 };
  return lista.sort((a, b) => ordem[a.nivel] - ordem[b.nivel]);
}

// ---------- desfazer / refazer ----------
const pilha = [], refeitos = []; let gravando = true;
const copiarSel=()=>E.sel?{...E.sel,grupo:[...E.grupo]}:null;
function empilharHistorico(item){
 if(!gravando)return;
 pilha.push(item);if(pilha.length>100)pilha.shift();refeitos.length=0;
}
function registrar(id){
 const agora=JSON.stringify(P.dados[id]),antes=P.instantaneo[id];
 if(antes!==undefined&&agora!==antes)empilharHistorico({tipo:'dados',id,json:antes,sel:copiarSel()});
 P.instantaneo[id]=agora;
}
function registrarVisibilidade(){
 empilharHistorico({tipo:'visibilidade',ocultas:[...E.ocultas],pessoa:E.pessoa,divisoes:E.divisoes.slice(),divisoesOn:E.divisoesOn,eixoCentralOn:E.eixoCentralOn,travasDivisoes:E.travasDivisoes.slice(),compensacaoDivisoes:E.compensacaoDivisoes,banquetasAfastamento:E.banquetasAfastamento,guias:E.guias.map(g=>({...g})),guiasOn:E.guiasOn,sentidoP2:sentidoP2(portaLateral()),sel:copiarSel()});
}
function restaurarSel(sel){
 E.sel=sel?.tipo==='peca'&&!(P.dados[sel.comodo]?.pecas||[]).some(p=>p.id===sel.id)?null:sel;
 if(E.sel?.tipo==='peca'&&ocultasVista.has(E.sel.id))E.sel=null;
 E.grupo=E.sel?.tipo==='peca'?(sel.grupo||[sel.id]).slice():[];
 if(E.sel)E.fichaMin=false;
 refsCotas={};refPar='';moverCotas={};
}
function atualizarHistoricoUI(){
 for(const [id,n] of [['#btUndo',pilha.length],['#btRedo',refeitos.length]]){
  const b=$(id);b.disabled=!n;b.title=(id==='#btUndo'?'Desfazer (Ctrl+Z)':'Refazer (Ctrl+Y / Ctrl+Shift+Z)')+' · '+n+' ação(ões)';
 }
}
function desfazer(volta){
 const de=volta?pilha:refeitos,para=volta?refeitos:pilha,it=de.pop();
 if(!it){aviso(volta?'Nada para desfazer.':'Nada para refazer.');return;}
 const selAtual=copiarSel();
 gravando=false;
 try{
  if(it.tipo==='visibilidade'){
   para.push({tipo:'visibilidade',ocultas:[...E.ocultas],pessoa:E.pessoa,divisoes:E.divisoes.slice(),divisoesOn:E.divisoesOn,eixoCentralOn:E.eixoCentralOn,travasDivisoes:E.travasDivisoes.slice(),compensacaoDivisoes:E.compensacaoDivisoes,banquetasAfastamento:E.banquetasAfastamento,guias:E.guias.map(g=>({...g})),guiasOn:E.guiasOn,sentidoP2:sentidoP2(portaLateral()),sel:selAtual});
   cancelarGuia();if(it.guias){E.guias=it.guias.map(g=>({...g}));E.guiasOn=it.guiasOn;guardar('casa-sitio/guias-livres-v1',JSON.stringify(E.guias));guardar('casa-sitio/guias-livres-on',E.guiasOn?'1':'0');}
   E.ocultas=new Map(it.ocultas);E.pessoa=it.pessoa;if(it.divisoes){E.divisoes=it.divisoes.slice();E.divisoesOn=it.divisoesOn;E.eixoCentralOn=!!it.eixoCentralOn;E.travasDivisoes=it.travasDivisoes?.slice()||[false,false,false];E.compensacaoDivisoes=it.compensacaoDivisoes||'auto';salvarDivisoes();}atualizarOcultasVista();restaurarSel(it.sel);
   if(it.sentidoP2)trocarSentidoP2(it.sentidoP2,false);
   if(it.banquetasAfastamento!==undefined&&it.banquetasAfastamento!==E.banquetasAfastamento)aplicarEstudoBanquetas(it.banquetasAfastamento,false);
   mudarOcultas();
  }else{
   para.push({tipo:'dados',id:it.id,json:JSON.stringify(P.dados[it.id]),sel:selAtual});
   P.dados[it.id]=JSON.parse(it.json);
   if(E.foco!==it.id&&!E.ids.includes(it.id))focar(it.id);
   restaurarSel(it.sel?.comodo===it.id?it.sel:selAtual?.comodo===it.id?selAtual:null);
   aposEdicao(it.id,true);
  }
 }finally{gravando=true;}
 atualizarHistoricoUI();aviso((volta?'Desfeito':'Refeito')+(it.tipo==='visibilidade'?' · visibilidade.':' · '+P.malha.porId[it.id].nome+'.'));
}
// Uma digitação ainda não confirmada é cancelada antes de desfazer um ato já aplicado.
const valorEdicao=new WeakMap();
document.addEventListener('focusin',ev=>{const el=ev.target;if(el.matches('input[data-pos],input[data-k],textarea[data-k],input[data-divisao],input[data-guia-campo]'))valorEdicao.set(el,el.value);});
function atalhoHistorico(e){
 const k=e.key.toLowerCase();if(!(e.ctrlKey||e.metaKey)||e.altKey||!['z','y'].includes(k)||e.isComposing)return false;
 const el=e.target,editavel=el?.matches?.('input,textarea,select,[contenteditable="true"]');
 if(editavel&&!el.matches('input[data-pos],input[data-k],textarea[data-k],select[data-pos],select[data-k],input[data-divisao],input[data-guia-campo]'))return false;
 e.preventDefault();
 if(e.repeat)return true;
 const volta=k==='z'&&!e.shiftKey;
 if(editavel&&valorEdicao.has(el)&&el.value!==valorEdicao.get(el)){
  if(volta){el.value=valorEdicao.get(el);el.blur();aviso('Digitação não confirmada cancelada.');}
  else aviso('Confirme ou cancele a digitação antes de refazer.');
  return true;
 }
 if(editavel)el.blur();
 desfazer(volta);return true;
}

// ---------- edição ----------
function aposEdicao(id, casca) {
  if(id==='cozinha'&&normalizarIlhaFixa(P.dados[id]))aviso('Profundidade da ilha mantida em 100 cm.');
  if(regua.medidas.length||regua.pontos.length){limparRegua();aviso('Geometria alterada: medidas manuais anteriores limpas para evitar cotas desatualizadas.');}
  atualizarOcultasVista();
  registrar(id);
  resolverSala(id);
  if (casca) { construirCasca(); }
  construirDetalhe(id); construirBlocos(); P.problemas = conferir(); luzNatural?.invalidate();
  guardar(chaveRascunho(id), sujo(id) ? JSON.stringify(P.dados[id]) : null);
  posicionarPessoa(); atualizarVisibilidade(); desenharSelecao(); refazerRotulos(); atualizarUI();
}
function pecaSel() { const r = achar(E.sel); return r ? r.p : null; }
function alteracoes(id) {
  const out = [], antes = JSON.parse(P.originais[id] || '{}'), agora = P.dados[id] || {}, mapa = l => Object.fromEntries((l || []).filter(p => p && p.id).map(p => [p.id, p]));
  const a = mapa(antes.pecas), b = mapa(agora.pecas), txt = v => (v === undefined ? '(sem valor)' : typeof v === 'object' ? JSON.stringify(v) : String(v));
  for (const k of Object.keys(b)) {
    if (!a[k]) { out.push(`+ ${k} (${b[k].tipo}) adicionada`); continue; }
    for (const c of new Set([...Object.keys(a[k]), ...Object.keys(b[k])])) if (JSON.stringify(a[k][c]) !== JSON.stringify(b[k][c])) out.push(`${k}.${c}: ${txt(a[k][c])} → ${txt(b[k][c])}`);
  }
  for (const k of Object.keys(a)) if (!b[k]) out.push(`− ${k} removida`);
  for (const c of ['forro', 'acabamentos', 'pessoa', 'camera']) if (JSON.stringify(antes[c]) !== JSON.stringify(agora[c])) out.push(`${c}: ${txt(antes[c])} → ${txt(agora[c])}`);
  return out;
}
function paraPublicar(id) {
  const d = JSON.parse(JSON.stringify(P.dados[id])), antes = JSON.parse(P.originais[id] || '{}'), n = parseInt(antes.revisao, 10);
  d.revisao = String(Number.isFinite(n) ? n + 1 : 1).padStart(2, '0'); d.data = new Date().toISOString().slice(0, 10);
  return JSON.stringify(d, null, 2) + '\n';
}
function aviso(txt, ms = 3200) { const el = $('#aviso'); el.textContent = txt; el.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => el.classList.remove('on'), ms); }
function idLivre(base) { const usados = new Set(Object.values(P.dados).flatMap(d => (d.pecas || []).map(p => p.id))); if (!usados.has(base)) return base; let n = 2; while (usados.has(`${base}-${n}`)) n++; return `${base}-${n}`; }

async function salvarNoServidor(id, forcar) {
  let senha = ''; try { senha = sessionStorage.getItem('casa-sitio/senha') || ''; } catch (e) { /* sem sessão */ }
  if (!senha) { senha = window.prompt('Senha de edição do servidor:') || ''; if (!senha) return; }
  const corpo = paraPublicar(id);
  try {
    const r = await fetch(`api/comodo/${encodeURIComponent(id)}`, { method: 'PUT', headers: { 'content-type': 'application/json', 'x-senha': senha, 'x-revisao-base': String(JSON.parse(P.originais[id] || '{}').revisao ?? ''), ...(forcar ? { 'x-forcar': '1' } : {}) }, body: corpo });
    if (r.status === 409) { if (window.confirm((await r.text()) + '\n\nGravar a sua versão por cima? (a outra fica guardada no histórico)')) return salvarNoServidor(id, true); return; }
    if (r.status === 401) { try { sessionStorage.removeItem('casa-sitio/senha'); } catch (e) { /* */ } aviso('Senha incorreta.'); return; }
    if (!r.ok) throw new Error((await r.text()) || r.status);
    try { sessionStorage.setItem('casa-sitio/senha', senha); } catch (e) { /* */ }
    P.dados[id] = JSON.parse(corpo); P.originais[id] = JSON.stringify(P.dados[id]); guardar(chaveRascunho(id), null); P.notas[id] = [];
    aposEdicao(id); aviso(`Salvo no servidor: ${id}.json (rev. ${P.dados[id].revisao}).`);
  } catch (e) { aviso('Não foi possível salvar: ' + e.message, 6000); }
}
// Nova textura a partir de uma foto: reduz a imagem no aparelho, envia ao servidor e cria o material.
const slug = t => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
// Estudo de cor exclusivo da fachada, sem reconstruir geometria nem alterar a pintura interna.
const chaveCorFachada='casa-sitio/fachada-v77';
let corFachadaAtiva='ouro-branco';
function corFachada(id,casa=P.casa){return casa?.estudoFachada?.cores?.find(c=>c.id===id);}
function renderCoresFachada(){
 const el=$('#pFachada'),cores=P.casa.estudoFachada.cores,atual=corFachada(corFachadaAtiva);if(!el)return;
 el.innerHTML='<div class="menu-heading"><strong>Fachada</strong><button data-acao="fechar-paineis" aria-label="Fechar">×</button></div><p class="sub">Atual: <b>'+UI.esc(atual.nome)+'</b> · '+UI.esc(atual.codigo)+' · '+UI.esc(atual.cor.toUpperCase())+'</p><div class="grade-fachada">'+cores.map(c=>'<button data-acao="cor-fachada" data-id="'+UI.esc(c.id)+'" aria-pressed="'+(c.id===corFachadaAtiva)+'" class="'+(c.id===corFachadaAtiva?'ativo':'')+'"><span class="amostra-fachada" style="background:'+c.cor+'"></span><strong>'+UI.esc(c.nome)+'</strong><small>'+UI.esc(c.codigo)+'</small></button>').join('')+'</div><div class="botoes"><button data-acao="vista-fachada">Ver casa inteira</button><button data-acao="cor-fachada" data-id="'+P.casa.estudoFachada.padrao+'">Restaurar Ouro Branco</button></div><p class="sub">RGB de catálogo; a luz e a tela alteram a aparência. Teste a tinta real em área externa.</p>'+(atual.url?'<a href="'+atual.url+'" target="_blank" rel="noopener noreferrer">Ver cor no catálogo Suvinil ↗</a>':'');
 const box=document.createElement('div');
 box.innerHTML='<p class="sub">Farmhouse Rústica · cobertura J1 270 × 80 cm · tabeiras 14 cm · base 35 cm</p><select aria-label="Modelo de fachada e embasamento" style="width:100%;min-height:44px;font-size:16px"></select>';
 const select=box.querySelector('select');
 for(const [id,nome] of Object.entries(opcoesJ1))select.add(new Option(nome,id));
 select.value=acabamentoJ1;
 select.onchange=()=>{
   acabamentoJ1=select.value;
   limparRegua();revisaoGeometria++;chaveMundo='';mundoCache=null;ultimoLado='';chaveZona='';
   construirCasca();construirEsquadrias(true);
   luzNatural?.invalidate();invalidarSombrasArt();
   E.telhado=true;E.paredes='inteiras';
   atualizarVisibilidade();atualizarLados();desenharSelecao();refazerRotulos();atualizarUI();pedir();
 };
 el.firstElementChild.after(box);
}
function trocarCorFachada(id){
 const cor=corFachada(id);if(!cor)return;
 corFachadaAtiva=id;const def=P.mats.defs['fachada-estudo'];def.cor=cor.cor;P.mats.get('fachada-estudo').color.set(cor.cor);materialFechamentoExterno?.color.set(cor.cor);
 guardar(chaveCorFachada,id);const url=new URL(location.href);url.searchParams.set('cor',id);history.replaceState(null,'',url);
 // A mudança de cor não reinicia a visita nem a seleção; renova os estudos luminosos.
 revisaoGeometria++;chaveMundo='';mundoCache=null;luzNatural?.invalidate();invalidarSombrasArt();renderCoresFachada();pedir();
}
// Alteração somente em altura: mantém malha horizontal, telhado, móveis, foco e câmera.
function alturaPortal(id){return String(P.casa?.aberturas.find(a=>a.id===id)?.altura||210);}
function atualizarBotoesPortal(){
 for(const b of document.querySelectorAll('[data-acao="estudo-portal"]')){
  const ids=b.dataset.portal?[b.dataset.portal]:['P1','P2'],on=ids.every(id=>alturaPortal(id)===b.dataset.id);
  b.classList.toggle('ativo',on);b.setAttribute('aria-pressed',String(on));
 }
}
function portaLateral(){return P.casa?.aberturas.find(a=>a.id==='P2');}
function trocarSentidoP2(modo,registrar=true){
 const a=portaLateral();if(!a||!MODOS_P2.includes(modo)||sentidoP2(a)===modo)return;
 if(registrar)registrarVisibilidade();
 aplicarSentidoP2(a,modo);const v=P.malha.vaos.find(v=>v.a.id==='P2');if(v?.a!==a)aplicarSentidoP2(v?.a,modo);
 guardar('casa-sitio/p2-sentido',modo);
 const url=new URL(location.href);url.searchParams.set('p2sentido',modo);history.replaceState(null,'',url);
 revisaoGeometria++;chaveMundo='';mundoCache=null;ultimoLado='';chaveZona='';
 if(regua.medidas.length||regua.pontos.length)limparRegua();
 const anteriorWalk=alvoWalk?.userData?.abertura?.id;
 construirEsquadrias(true);P.problemas=conferir();luzNatural?.invalidate();
 atualizarVisibilidade();atualizarLados();desenharSelecao();refazerRotulos();atualizarUI();
 if(caminhada?.ativo&&anteriorWalk)painelWalk(P.aberturas.find(ab=>ab.a.id===anteriorWalk)?.g||null);
 if(registrar)aviso('P2 · '+rotuloSentidoP2(modo));
}
function trocarEstudoPortal(modo,id=null){
 if(!P.casa?.estudoPortais?.opcoes?.[modo]||id&&!portaAlternativa(id))return;
 const ids=id?[id]:['P1','P2'],mudancas=P.malha.vaos.filter(v=>v.r&&ids.includes(v.a.id));
 if(!mudancas.length)return;
 const anteriorWalk=alvoWalk?.userData?.abertura?.id;
 for(const v of mudancas){
  aplicarEstudoPortais(P.casa,modo,v.a.id);
  v.r.y1=v.r.y0+v.a.altura;
  v.a.modelo='portal-farmhouse';modelosOriginais.set(v.a.id,v.a.modelo);
  const control=$('#luz'+v.a.id);if(control)control.value='original';
 }
 revisaoGeometria++;chaveMundo='';mundoCache=null;ultimoLado='';chaveZona='';
 construirCasca(true);construirEsquadrias(true);
 P.problemas=conferir();luzNatural?.invalidate();
 atualizarVisibilidade();atualizarLados();desenharSelecao();refazerRotulos();atualizarUI();atualizarBotoesPortal();
 if(caminhada?.ativo&&anteriorWalk)painelWalk(P.aberturas.find(ab=>ab.a.id===anteriorWalk)?.g||null);
 const url=new URL(location.href);url.searchParams.delete('portal');url.searchParams.set('p1',alturaPortal('P1'));url.searchParams.set('p2',alturaPortal('P2'));history.replaceState(null,'',url);
 aviso(modo==='240'?'Portal 2,40 m · bandeira superior, estudo virtual de verga':'Portal 2,10 m · sem bandeira superior',4000);
}
function refazerTudo() {
  construirCasca(); construirEsquadrias(); construirBlocos();
  for (const id of Object.keys(P.detalhe)) construirDetalhe(id);
  P.problemas = conferir();
  $('#lista-materiais').innerHTML = Object.keys(P.mats.defs).map(k => `<option value="${UI.esc(k)}">`).join('');
  atualizarVisibilidade(); desenharSelecao(); refazerRotulos(); atualizarUI();
}
async function enviarTextura() {
  const arq = ($('#texArq').files || [])[0], nome = slug($('#texNome').value), lg = parseFloat($('#texL').value) || 60, al = parseFloat($('#texA').value) || lg;
  if (!arq) return aviso('Escolha a foto do material.');
  if (nome.length < 2) return aviso('Dê um nome ao material (ex.: granito-verde-ubatuba).');
  if (P.mats.defs[nome] && !P.mats.defs[nome].imagem) return aviso(`Já existe o material "${nome}" (sem foto). Use outro nome.`, 5000);
  let img;
  try { img = await createImageBitmap(arq); } catch (e) { return aviso('Não consegui ler esta imagem. Use JPG ou PNG.', 5000); }
  const k = Math.min(1, 1024 / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  const um = document.createElement('canvas'); um.width = um.height = 1; const gu = um.getContext('2d'); gu.drawImage(c, 0, 0, 1, 1);
  const d = gu.getImageData(0, 0, 1, 1).data, cor = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join('');
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
  if (!blob) return aviso('Não consegui preparar a imagem.');
  let def = { cor, imagem: `texturas/${nome}.jpg`, tamanho: [lg, al], rugosidade: 0.4 };
  if (P.servidor) {
    let senha = ''; try { senha = sessionStorage.getItem('casa-sitio/senha') || ''; } catch (e) { /* sem sessão */ }
    if (!senha) { senha = window.prompt('Senha de edição do servidor:') || ''; if (!senha) return; }
    try {
      const r = await fetch(`api/textura?nome=${encodeURIComponent(nome)}&largura=${lg}&altura=${al}&cor=${encodeURIComponent(cor)}`, { method: 'POST', headers: { 'content-type': 'image/jpeg', 'x-senha': senha }, body: blob });
      if (r.status === 401) { try { sessionStorage.removeItem('casa-sitio/senha'); } catch (e) { /* */ } return aviso('Senha incorreta.'); }
      if (!r.ok) throw new Error((await r.text()) || r.status);
      try { sessionStorage.setItem('casa-sitio/senha', senha); } catch (e) { /* */ }
      def = (await r.json()).def || def;
      P.mats.defs[nome] = { ...def, imagem: def.imagem + '?v=' + Date.now() };          // força o navegador a buscar a foto nova
      aviso(`Material "${nome}" criado. Use esse nome no campo de material de qualquer peça.`, 6000);
    } catch (e) { return aviso('Não foi possível enviar: ' + e.message, 6000); }
  } else {
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = `${nome}.jpg`; document.body.appendChild(a); a.click(); a.remove();
    const linha = `  ${JSON.stringify(nome)}: ${JSON.stringify(def)},`;
    try { await navigator.clipboard.writeText(linha); } catch (e) { /* sem área de transferência */ }
    P.mats.defs[nome] = { ...def, imagem: url };                                          // vale só neste aparelho até publicar
    aviso(`Foto ${nome}.jpg baixada: envie para texturas/ e cole a linha copiada em dados/materiais.json.`, 9000);
  }
  P.mats.cache.delete(nome); P.mats.faltando.delete(nome);
  $('#texArq').value = ''; $('#texNome').value = ''; fecharPaineis();
  refazerTudo();
}
function baixar(id) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([paraPublicar(id)], { type: 'application/json' })); a.download = `${id}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  aviso(`Arquivo ${id}.json baixado. Envie para dados/comodos/ no servidor.`, 5000);
}

// ---------- interface ----------
function contagem() {
  const c = {};
  for (const s of P.malha.salas) c[s.id] = { pecas: (P.res[s.id] || []).length, erros: 0, avisos: 0 };
  for (const p of P.problemas) if (p.comodo && c[p.comodo]) { if (p.nivel === 'erro') c[p.comodo].erros++; else if (p.nivel === 'aviso') c[p.comodo].avisos++; }
  return c;
}
const cachePainel=new Map();
function atualizarPainel(id,markup){if(cachePainel.get(id)!==markup){$(id).innerHTML=markup;cachePainel.set(id,markup);}}
function atualizarUI() {
  atualizarHistoricoUI();E.guiasContexto=contextoGuia();atualizarModoGuia();
  const bc=$('#btClique114');bc.textContent=modoClique114==='interagir'?'Interagir':'Selecionar';bc.setAttribute('aria-pressed',String(modoClique114==='interagir'));bc.classList.toggle('ativo',modoClique114==='interagir');
  const g114=grupoDa(E.sel),qs=$('#acoesRapidas114');const acs=g114?.userData.acoes||[];qs.hidden=!!caminhada?.ativo||!E.fichaMin||!(acs.length||(mobile115()&&g114))||regua.ativa||!!E.guiaModo||E.multi||E.editar;if(!qs.hidden){const nome=g114.userData.peca?.nome||g114.userData.abertura?.nome||E.sel.id;atualizarPainel('#acoesRapidas114','<div class="menu-heading"><strong>'+UI.esc(nome)+'</strong><button data-acao="acao-rapida-fechar" aria-label="Limpar seleção">×</button></div><div class="acoes114-grid">'+acs.map((a,i)=>'<button data-acao="acionar" data-i="'+i+'" aria-pressed="'+!!a.alvo+'">'+UI.esc(rotuloAcao(a))+'</button>').join('')+(mobile115()&&g114.userData.peca?teclasDaPeca(g114.userData.peca).map((t,i)=>'<button data-acao="interruptor-tecla" data-i="'+i+'" aria-pressed="'+!!t.on+'">'+UI.esc((t.on?'Apagar ':'Acender ')+t.nome)+'</button>').join('')+(g114.userData.luzes?.length?'<button data-acao="luz">'+(luzLigada(g114.userData.peca)?'Apagar luz':'Acender luz')+'</button>':'')+(!teclasDaPeca(g114.userData.peca).length&&idsComando(g114.userData.peca.comanda).length?'<button data-acao="interruptor">Acionar interruptor</button>':''):'')+'</div><button data-acao="ficha-min" class="acao-detalhes114">Medidas e detalhes</button>');}
  const btB=$('#btBanquetas');btB.hidden=!['cozinha','jantar','estar'].includes(E.foco);btB.classList.toggle('ativo',E.banquetasAfastamento>0);btB.textContent=E.banquetasAfastamento?'Banquetas: +'+cm(E.banquetasAfastamento)+' cm':'Banquetas';
  const btMulti=$('#btMulti');btMulti.classList.toggle('ativo',E.multi);btMulti.setAttribute('aria-pressed',String(E.multi));btMulti.textContent=E.multi?'Seleção: '+grupoAtual().length:'Selecionar vários';
  document.body.classList.toggle('sem-etiquetas',!E.mostrarEtiquetas);
  $('#btEtiquetas').classList.toggle('ativo',E.mostrarEtiquetas);
  $('#btEtiquetas').setAttribute('aria-pressed',String(E.mostrarEtiquetas));$('#btEtiquetas').textContent=E.mostrarEtiquetas?'Etiquetas: sim':'Etiquetas: não';
  const m = P.malha, s = E.foco ? m.porId[E.foco] : null, nomes = Object.fromEntries(m.salas.map(q => [q.id, q.nome]));
  $('#tProjeto').textContent = `${P.casa.projeto} · rev. ${P.casa.revisao}`;
  $('#tLocal').textContent = s ? (E.ids.length > 1 ? s.nome+' · '+E.ids.length+' ambientes' : s.nome) : 'Casa inteira';
  const serv=focoServico(E.foco)&&!caminhada?.ativo;
  $('#btWalk').textContent=caminhada?.ativo?'Sair da visita':'Visitar';$('#btWalk').classList.toggle('ativo',!!caminhada?.ativo);
  $('#btVistaServico').hidden=!serv;
  $('#btVistaServico').textContent=E.vistaServico==='isolada'?'Vista: isolada':E.vistaServico==='ampla'?'Vista: ampla':E.vistaServico==='casa'?'Vista: casa detalhada':'Vista: integrada';
  $('#btVistaServico').classList.toggle('ativo',serv&&E.vistaServico!=='isolada');
  $('#btCorteServico').hidden=!integrada()||!!caminhada?.ativo;
  $('#btCorteServico').textContent=E.corteServico?'Restaurar divisória':'Cortar divisória';
  $('#btCorteServico').title='Ocultar divisórias do cômodo em foco com vizinhos visíveis; preserva aberturas.';
  $('#btCorteServico').classList.toggle('ativo',E.corteServico&&integrada());
  $('#btCorteServico').setAttribute('aria-pressed',String(E.corteServico&&integrada()));
  $('#btRaioXTV').hidden=!['suite','suite-entrada'].includes(E.foco)||!!caminhada?.ativo;
  if(menus.current==='comodos')menus.renderRooms(UI.listaComodos(m.salas,E.foco,contagem()));
  const ocultas=listaOcultas();const botaoOcultas=$('#btOcultas');botaoOcultas.textContent='Ocultas: '+ocultas.length;botaoOcultas.classList.toggle('ativo',ocultas.length>0);botaoOcultas.setAttribute('aria-expanded',String(!$('#pOcultas').hidden));
  if(!$('#pOcultas').hidden)atualizarPainel('#pOcultas',UI.painelOcultas(ocultas));
  if(!$('#pCamadas').hidden)atualizarPainel('#pCamadas',UI.painelCamadas(E,ocultas,baseDivisoes));
  if(!$('#pQ2').hidden&&abaLayout==='cozinha')renderLayouts();
  if(!$('#pMarcenaria').hidden)renderMarcenaria113();
  if(!$('#pConf').hidden)atualizarPainel('#pConf',UI.painelConferencia(P.problemas,nomes));if(!$('#pPontosObra').hidden)renderPontosObra();
  const er = P.problemas.filter(p => p.nivel === 'erro').length, av = P.problemas.filter(p => p.nivel === 'aviso').length;
  $('#nConf').textContent = er + av ? String(er + av) : ''; $('#nConf').className = er ? 'erro' : av ? 'aviso' : '';
  $('#btNoite').classList.toggle('ativo', E.noite);$('#btEditar').classList.toggle('ativo', E.editar); $('#btRef').classList.toggle('ativo', E.ref); $('#btCasa')?.classList.toggle('ativo', !E.foco);
  document.body.classList.toggle('editando', E.editar);
  // Não gera HTML, folgas nem inventário quando a ficha está fechada.
  if(!E.fichaMin){
  let h;
  const r = achar(E.sel);
  if (r && r.env) {
    const pg = grupoDa(E.sel), ud = pg ? pg.userData : { acoes: [], luzes: [] };
    h = UI.fichaPeca({ p: r.p, r, sala: m.porId[E.sel.comodo], acoes: ud.acoes, luz: ud.luzes.length ? luzLigada(r.p) : null, problemas: P.problemas.filter(p => p.id === r.p.id), editar: E.editar, comandosTeclas:teclasDaPeca(r.p), oculta: ocultasVista.has(r.p.id), folgas: folgasDe(E.sel.comodo, r), inventario: P.catalogoEquipamentos.categorias[r.p.categoriaInventario], forro:P.forroDe(E.sel.comodo), vaoGeladeira:vaoGeladeira(E.sel.comodo,r),corredorIlha:dadosCorredorPiaIlha(E.sel.comodo,r), modoCotas, ancoraDim, pares:paresDe(E.sel.comodo,r),refPar, ligados:(P.dados[E.sel.comodo]?.pecas||[]).filter(q=>q.id!==r.p.id&&[q.sobre,q.dentroDe,q.atrasDe].includes(r.p.id)).map(q=>q.id) });
  } else if (E.sel && E.sel.tipo === 'abertura') {
    const ab = P.aberturas.find(a => a.a.id === E.sel.id);
    h = ab ? UI.fichaAbertura({ a: ab.a, acoes: ab.g.userData.acoes, salas: m.porId }) : '';
  } else if (s) {
    h = [E.foco].map(id => UI.fichaComodo({ sala: m.porId[id], dados: P.dados[id] || {}, res: P.res[id] || [], forro: P.forroDe(id), problemas: P.problemas.filter(p => p.comodo === id), editar: E.editar && id === E.foco, sujo: sujo(id), alteracoes: sujo(id) ? alteracoes(id) : [], servidor: P.servidor })).join('<hr>');
  } else h = UI.fichaCasa({ casa: P.casa, salas: m.salas, total: Object.values(P.res).reduce((t, l) => t + l.length, 0), problemas: P.problemas, editar: E.editar, servidor: P.servidor });
  atualizarPainel('#fichaCorpo',h+painelBanquetas()+painelGrupo());
  }
  $('#ficha').hidden=E.fichaMin;$('#btFichaMenu').classList.toggle('ativo',!E.fichaMin);$('#btFichaMenu').setAttribute('aria-expanded',String(!E.fichaMin));$('#fichaTitulo').textContent=E.sel?'Objeto selecionado':s?'Detalhes · '+s.nome:'Detalhes da casa';margens();camera.updateProjectionMatrix();
  const partes = [E.foco || '', E.visao !== 'completa' ? E.visao : ''].filter(Boolean);
  try { history.replaceState(null, '', partes.length ? '#' + partes.join('/') : location.pathname + location.search); } catch (e) { /* */ }
}
function renderCenasCoz(){
 const el=$('#pCenasCoz'),id=ambienteLuz(),rooms=P.malha.salas,gr=luminarias(id),all=gr.flatMap(g=>g.pecas),abertos=new Set([...el.querySelectorAll('details[open]')].map(d=>d.dataset.key));
 el.innerHTML='<div class="menu-heading"><strong>Luzes · '+UI.esc(P.malha.porId[id]?.nome||'Casa')+'</strong><button data-acao="fechar-paineis" aria-label="Fechar">×</button></div><label class="luz-room">Ambiente<select id="luzRoomControl">'+rooms.map(s=>'<option value="'+UI.esc(s.id)+'" '+(s.id===id?'selected':'')+'>'+UI.esc(s.nome)+'</option>').join('')+'</select></label><div class="luz-main"><button data-acao="luzes-ambiente" data-id="on">Ligar ambiente</button><button data-acao="luzes-ambiente" data-id="off">Apagar ambiente</button></div>'+
 (P.eletricaSocial?.cenas?.length?'<details class="luz-extra" data-key="social120"><summary>Cenas · cozinha, jantar e estar</summary><div class="grade">'+P.eletricaSocial.cenas.map(c=>'<button data-acao="preset-social120" data-id="'+UI.esc(c.id)+'">'+UI.esc(c.nome)+'</button>').join('')+'</div><p class="sub">Sala/jantar V121: plafon difuso, seis mini spots laterais e um lustre. Cozinha V120 provisória. Indireta TV é reserva. Comandos físicos simples; cenas são prévia visual.</p></details>':'')+
 (all.length?gr.map(g=>{const on=g.pecas.filter(luzLigada).length;return '<div class="luz-control-row"><button class="luz-control '+(on?'ativo':'')+'" data-acao="grupo-coz" data-id="'+UI.esc(g.id)+'" aria-pressed="'+(on===g.pecas.length)+'"><span>'+UI.esc(g.nome)+'</span><b>'+(on===0?'Desligada':on===g.pecas.length?'Ligada':'Parcial')+'</b></button>'+g.pecas.filter(p=>p.sensor).map(p=>'<button data-acao="luz-auto" data-id="'+UI.esc(p.id)+'" class="'+(E.luz[p.id]===undefined?'ativo':'')+'" title="Voltar ao sensor de presença">Auto</button>').join('')+'</div>';}).join(''):'<p class="sub">Não há luminárias cadastradas neste ambiente.</p>')+
 (id==='cozinha'&&P.eletricaCozinha?.cenas?.length?'<details class="luz-extra" data-key="cenas"><summary>Cenas da cozinha</summary><div class="grade">'+(P.eletricaCozinha?.cenas||[]).map(c=>'<button data-acao="preset-coz" data-id="'+UI.esc(c.id)+'">'+UI.esc(c.nome)+'</button>').join('')+'</div></details>':'')+
 '<details class="luz-extra" data-key="casa"><summary>Casa inteira</summary><div class="luz-main"><button data-acao="luzes-casa" data-id="on">Ligar todas</button><button data-acao="luzes-casa" data-id="off">Apagar todas</button></div></details><p class="sub">Prévia dos circuitos. Auto: estado padrão do sensor, sem simular a presença da câmera.</p>';for(const d of el.querySelectorAll('details'))d.open=abertos.has(d.dataset.key);
}
// Painel de obra: trabalha com os registros existentes, sem criar ou aprovar pontos automaticamente.
function pontosObra(tipo,id=E.foco){
 return (P.res[id]||[]).filter(r=>tipo==='hidraulica'?r.def?.camada==='hidraulica':tipo==='tomadas'?['tomada','interruptor-tomada'].includes(r.p.tipo):['interruptor','interruptor-tomada'].includes(r.p.tipo));
}
function renderPontosObra(){
 const el=$('#pPontosObra'),tipo=abaObra;if(!['tomadas','interruptores','hidraulica'].includes(tipo)||!E.foco)return;
 const id=E.foco,rows=pontosObra(tipo,id),s=P.malha.porId[id],esc=UI.esc,fmt=v=>Number.isFinite(v)?Number(v.toFixed(1))+' cm':'—';
 const list=rows.map(r=>{const p=r.p,e=r.env,com=Array.isArray(p.comanda)?p.comanda.join(', '):p.comanda||'Sem comando cadastrado',pos=e?('Eixo X '+fmt((e.x0+e.x1)/2)+' · Z '+fmt((e.z0+e.z1)/2)+' · altura '+fmt((e.y0+e.y1)/2)):'Posição não resolvida',det=tipo==='hidraulica'?(p.uso||r.def?.rotulo||p.tipo):tipo==='tomadas'?(p.amperagem?p.amperagem+' A':'Corrente a definir')+(p.uso?' · '+p.uso:''):('Comanda: '+com);return '<button class="obra-ponto '+(E.sel?.id===p.id?'ativo':'')+'" data-acao="obra-ponto" data-id="'+esc(p.id)+'"><strong>'+esc(p.nome||r.def?.rotulo||p.tipo)+'</strong><small>'+esc(p.id)+' · '+esc(p.parede||'Parede a definir')+'</small><span>'+esc(pos)+'</span><span>'+esc(det)+'</span><small>'+esc(p.status||'Sem situação registrada')+'</small></button>';}).join('');
 el.innerHTML='<div class="menu-heading"><strong>'+(tipo==='hidraulica'?'Hidráulica':tipo==='tomadas'?'Tomadas':'Interruptores')+' · '+esc(s.nome)+'</strong><button data-acao="obra-fechar" aria-label="Fechar">×</button></div><label class="obra-label">Cômodo<select id="obraComodo">'+P.malha.salas.map(q=>'<option value="'+esc(q.id)+'" '+(q.id===id?'selected':'')+'>'+esc(q.nome)+'</option>').join('')+'</select></label><div class="obra-resumo">'+rows.length+' pontos cadastrados</div><div class="obra-lista">'+(list||'<p class="sub">Nenhum ponto cadastrado neste cômodo.</p>')+'</div><div class="grade">'+(tipo==='hidraulica'?'<button data-acao="ficha-min">Detalhes do cômodo / edição</button>':'<button data-acao="obra-novo" data-id="'+(tipo==='tomadas'?'tomada':'interruptor')+'">+ Adicionar proposta</button><button data-acao="projeto-eletrico">Planta elétrica 2D</button>')+'</div><p class="sub">X desde a esquerda; Z desde os fundos; altura do centro desde o piso. Clique num ponto para editar. Novos pontos são propostas locais, não marcações liberadas para a obra.</p>';
}
function abrirPontosObra(tipo){
 fecharPaineis();abaObra=tipo;
 if(!E.foco)focar('cozinha');
 E.cam[tipo==='hidraulica'?'hidraulica':'eletrica']=1;E.visao='personalizada';E.fichaMin=true;
 $('#pPontosObra').hidden=false;mostrarPainelLuz();atualizarVisibilidade();refazerRotulos();atualizarUI();renderPontosObra();
}
const PAINEIS_UI=['#pOcultas','#pCamadas','#pConf','#pTex','#pIA','#pCenasCoz','#pPontosObra','#pFachada','#pQ2','#pMarcenaria'];
let modoClique114='interagir';
let q2Layout='studio',q2Aberto=false,q2Original=[];
const q2Key='casa-sitio/quarto2-layout-v78';
let abaLayout='indice';
function renderLayouts(){
 const el=$('#pQ2');
 if(abaLayout==='quarto2'){renderQ2();return;}
 const header='<div class="menu-heading"><strong>'+(abaLayout==='indice'?'Layout · alternativas':UI.esc(P.malha.porId[abaLayout]?.nome||'Layout'))+'</strong><button data-acao="fechar-paineis" aria-label="Fechar">×</button></div>';
 const voltar='<div class="botoes"><button data-acao="layout-aba" data-id="indice">‹ Todos os ambientes</button></div>';
 if(abaLayout==='indice'){
 const rooms=P.malha.salas.filter(s=>!s.aberto&&!['suite-entrada','corredor'].includes(s.id));
 el.innerHTML=header+'<p class="sub">Compare alternativas por ambiente. A lista cresce conforme o projeto.</p><div class="q2-grid">'+rooms.map(s=>'<button data-acao="layout-aba" data-id="'+UI.esc(s.id)+'"><strong>'+UI.esc(s.nome)+'</strong><small>'+ (s.id==='cozinha'?'Posição cooktop / forno · 5 alternativas':s.id==='quarto2'?'Layouts de escritório e visitas':s.id==='jantar'?'Mesa e porta lateral':s.id==='estar'?'Sofá e porta principal':'Nenhuma alternativa cadastrada')+'</small></button>').join('')+'</div>';return;
 }
 if(abaLayout==='cozinha'){
 const d=P.dados.cozinha,b=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-BANCADA-ESQUERDA'),i=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-ILHA-APOIO'),atual=layoutCoccaoAtual(d);
 el.innerHTML=header+voltar+'<h3>Cooktop e forno · posição</h3><p class="sub">Início do cooktop medido desde o encontro das bancadas. Padrão: 21,65 cm após o canto, centralizado para corredor pia–ilha de 120 cm. As outras quatro alternativas continuam disponíveis. A marcenaria é comparada no menu exclusivo Marcenaria → Armários. Estudo de posição, não execução.</p><div class="q2-grid">'+Object.entries(COOKTOP_LAYOUTS).map(([id,o])=>{const t=b?.env&&b.p.cooktop&&b.p.fornoEstudo?medirLayoutCoccao(b,i?.env?i:null,o):null;return '<button data-acao="layout-coccao" data-id="'+id+'" class="'+(atual===id?'ativo':'')+'" aria-pressed="'+(atual===id)+'"><strong>'+o.nome+(atual===id?' ✓':'')+'</strong>'+(t?'<small>Eixo '+cm(t.centro)+' cm dos fundos · forno '+cm(t.forno[0])+'–'+cm(t.forno[1])+' cm</small><small>'+ (t.sobre===null?'Sem ilha para comparar':t.sobre===0?'Sem sobreposição · '+(t.distIlha>=0?cm(t.distIlha)+' cm até início da ilha':'forno fora da faixa da ilha'):cm(t.sobre)+' cm de sobreposição com ilha')+'</small>'+(t.aberta.length?'<small>Folga com porta aberta: '+t.aberta.map(a=>a.id+' '+cm(a.livre)+' cm').join(' / ')+'</small>':''):'')+'</button>';}).join('')+'</div><p class="sub">Cooktop, forno e aéreo técnico alinhados. A composição de armários escolhida acompanha a posição de cocção; apoios do forno e do tampo a validar. Ilha, pia, lava-louças, geladeira, banquetas e pontos fixos preservados. Manual: 12 cm livres em cada lateral, recorte 62 × 36 cm, 5 cm atrás e 60 cm acima; forno Fischer 50 L exige 20 cm abaixo do corpo do cooktop. Forno grande: comparação visual, não homologado. Conferir portas simultâneas, ventilação e instalações.</p>';return;
 }
 const alvo=abaLayout==='jantar'?'JAN-MESA-6-OPCOES':abaLayout==='estar'?'EST-SOFA-BIBLIOTECA':'';
 const portal=abaLayout==='jantar'?'P2':abaLayout==='estar'?'P1':'';
 el.innerHTML=header+voltar+(alvo?'<div class="q2-grid"><button data-acao="layout-selecionar" data-id="'+alvo+'"><strong>'+(abaLayout==='jantar'?'Mesa · formato, giro e cadeiras':'Sofá · modelos e posições')+'</strong><small>Abrir controles existentes</small></button><button data-acao="layout-porta" data-id="'+portal+'"><strong>'+(portal==='P2'?'Porta lateral':'Porta principal')+'</strong><small>Alturas e alternativas de abertura</small></button></div>':'<p class="sub">Nenhuma alternativa cadastrada ainda. As futuras opções deste ambiente serão reunidas aqui.</p>');
}
function abrirAbaLayout(id='indice'){
 if(id!=='indice'&&!P.malha.porId[id])return;
 abaLayout=id;if(id!=='indice'&&E.foco!==id)focar(id);
 $('#pQ2').hidden=false;renderLayouts();
}
function trocarLayoutCoccao(id){
 try{
 if(E.banquetasAfastamento)throw Error('Recolha as banquetas antes de alterar a cozinha.');
 const b=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-BANCADA-ESQUERDA'),i=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-ILHA-APOIO');
 if(!b?.env)throw Error('Bancada indisponível.');
 if(layoutCoccaoAtual(P.dados.cozinha)===id&&b.p.fornoEstudo.semMarcenaria)return;
 const d=aplicarLayoutCoccao(P.dados.cozinha,id,i?.env,b.env);
 P.dados.cozinha=d;aposEdicao('cozinha',false);renderLayouts();aviso('Layout de cocção '+COOKTOP_LAYOUTS[id].nome+' · instalações preservadas.');
 }catch(e){aviso(e.message,5000);}
}
let abaMarcenaria113='indice';
function renderMarcenaria113(){
 const el=$('#pMarcenaria'),d=P.dados.cozinha,atual=d?.marcenaria113?.modo||'livre';
 const header='<div class="menu-heading"><strong>Marcenaria'+(abaMarcenaria113==='armarios'?' · Armários':'')+'</strong><button data-acao="fechar-paineis" aria-label="Fechar">×</button></div>';
 if(abaMarcenaria113==='indice'){el.innerHTML=header+'<div class="q2-grid"><button data-acao="marcenaria-aba" data-id="armarios"><strong>Armários</strong><small>Cozinha · 4 alternativas A/B/C/D</small></button></div><p class="sub">Seção exclusiva de estudos de marcenaria. Novas subseções serão adicionadas conforme as decisões.</p>';return;}
 const opts={...ARMARIOS113,livre:{nome:'Sem armários · referência livre',desc:'Voltar às bancadas livres, mantendo eletrodomésticos e posições.'}};
 const cards=Object.entries(opts).map(([id,o])=>'<button data-acao="marcenaria-armarios" data-id="'+id+'" class="'+(atual===id?'ativo':'')+'" aria-pressed="'+(atual===id)+'"><strong>'+UI.esc(o.nome)+(atual===id?' ✓':'')+'</strong><small>'+UI.esc(o.desc)+'</small></button>').join('');
 const modulos=['COZ-BANCADA-ESQUERDA','COZ-BANCADA-FUNDOS','COZ-AEREO-DEPURADOR','COZ-AEREO-ESQUERDA-2'].map((id,i)=>{const p=d?.pecas.find(q=>q.id===id),f=p?.marcenariaEstudo||(atual==='d'&&i>1&&p?{modulos:p.modulos}:null);return f?'<h3>'+['Bancada do cooktop','Bancada da pia','Aéreo técnico','Aéreos de armazenamento'][i]+'</h3>'+f.modulos.map(m=>'<p class="sub">'+cm(m.largura)+' cm · '+UI.esc(m.uso)+'</p>').join(''):'';}).join('');
 const dep=d?.pecas.find(p=>p.id==='COZ-T-DEPURADOR'),ae=d?.pecas.find(p=>p.id==='COZ-AEREO-DEPURADOR'),dist=dep&&ae?Math.abs(dep.dosFundos-ae.dosFundos-ae.largura):null;
 const lateral=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-BANCADA-ESQUERDA')?.env,pia=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-BANCADA-FUNDOS')?.env;
 const encontro=lateral&&pia?lateral.z0-pia.z1:null;
 const canto=encontro===null?'':('<p class="sub">Encontro das bancadas: '+(Math.abs(encontro)<.01?'alinhado no eixo longitudinal (0 cm).':encontro>0?('vão de '+cm(encontro)+' cm no eixo longitudinal; posição local a conferir.'):('sobreposição longitudinal de '+cm(-encontro)+' cm; posição local a conferir.'))+'</p><div class="botoes"><button data-acao="restaurar-encontro119">Restaurar encontro original em L</button></div>');
 const tecnica=atual==='d'?'<h3>Instalações · conferência</h3><p class="sub">Forno e cooktop: duas frentes técnicas de 25 cm ao lado do forno; portas clicáveis alinhadas à marcenaria; canto cego fechado visualmente; acabamento frontal removível do forno com folgas ilustrativas, sem casco, apoio executivo ou ventilação homologada. Use Retirar acabamento visual na ficha do forno para inspecionar a reserva. Tomadas continuam na parede. Depurador: '+(dist===null?'verificar ponto existente':('eixo da tomada a '+cm(dist)+' cm da divisória direita'))+'. Verificar interferência com placa e passagem do cabo. Lava-louças: tomada atrás do aparelho; acesso lateral é hipótese, não executado. Cuba: fundo aberto no estudo; confirmar filtro, hidráulica e elétrica separadamente.</p><div class="botoes"><button data-acao="obra-pontos" data-id="tomadas">Ver tomadas existentes</button></div><p class="sub">Não cortar armários, fechar nichos ou mover pontos antes de validar os manuais e a obra.</p>':'';
 el.innerHTML=header+'<div class="botoes"><button data-acao="marcenaria-aba" data-id="indice">‹ Marcenaria</button></div><p class="sub">Armários modulados · branco shaker · base de alvenaria 12 cm, recuo dos pés 8 cm, profundidade 56 cm. Propostas sem fabricante definido.</p><div class="q2-grid">'+cards+'</div>'+modulos+canto+tecnica+'<p class="sub">Depurador slim de 80 cm ilustrativo, face inferior a 166 cm do piso. Reserva técnica do forno e lava-louças sem base de alvenaria. Apoios, folgas térmicas, ventilação e modelos comerciais a validar; não fabricar. Ilha e instalações preservadas.</p>';
}
function abrirMarcenaria113(aba='indice'){
 abaMarcenaria113=aba;if(aba==='armarios'&&E.foco!=='cozinha')focar('cozinha');$('#pMarcenaria').hidden=false;renderMarcenaria113();
}
function trocarArmarios113(id){
 try{if(E.banquetasAfastamento)throw Error('Recolha as banquetas antes de alterar a cozinha.');
 if((P.dados.cozinha.marcenaria113?.modo||'livre')===id)return;
 P.dados.cozinha=aplicarArmarios113(P.dados.cozinha,id);aposEdicao('cozinha',false);renderMarcenaria113();aviso('Marcenaria · '+(ARMARIOS113[id]?.nome||'Bancadas livres')+' · estudo reversível.');
 }catch(e){aviso(e.message,5000);}
}
function renderQ2(){
 const el=$('#pQ2'),l=Q2_LAYOUTS[q2Layout];if(!el||!l)return;
 el.innerHTML='<div class="menu-heading"><strong>Quarto 2 · comparar layouts</strong><button data-acao="fechar-paineis" aria-label="Fechar">×</button></div><div class="botoes"><button data-acao="layout-aba" data-id="indice">‹ Todos os ambientes</button></div><div class="q2-grid">'+Object.entries(Q2_LAYOUTS).map(([id,v])=>'<button data-acao="q2-layout" data-id="'+id+'" class="'+(id===q2Layout?'ativo':'')+'" aria-pressed="'+(id===q2Layout)+'"><strong>'+UI.esc(v.nome)+'</strong><small>'+UI.esc(v.desc)+'</small></button>').join('')+'</div><p><b>'+UI.esc(l.medidas)+'</b></p><p class="sub">Gravação: '+UI.esc(l.fundo)+'</p>'+(l.sofa?'<div class="botoes"><button data-acao="q2-sofa" data-id="fechado" aria-pressed="'+!q2Aberto+'">Sofá fechado</button><button data-acao="q2-sofa" data-id="aberto" aria-pressed="'+q2Aberto+'">Sofá aberto</button></div>':'')+'<p class="sub">Estudo de mobiliário, não altera tomadas, luminárias ou interruptores. A troca restaura os móveis do layout; não é projeto de fabricação. As dimensões abertas dependem do modelo comprado.</p>';
}
function trocarQ2(id,aberto=false){
 if(!Q2_LAYOUTS[id]||!P.dados.quarto2)return;
 q2Layout=id;q2Aberto=!!aberto&&Q2_LAYOUTS[id].sofa;
 P.dados.quarto2=aplicarLayoutQ2(P.dados.quarto2,q2Original,id,q2Aberto);
 if(E.sel?.comodo==='quarto2')E.sel=null;
 resolverSala('quarto2');construirDetalhe('quarto2');construirBlocos();P.problemas=conferir();luzNatural?.invalidate();
 P.instantaneo.quarto2=JSON.stringify(P.dados.quarto2);
 guardar(q2Key,id);const url=new URL(location.href);url.searchParams.set('q2',id);url.searchParams.set('q2sofa',q2Aberto?'aberto':'fechado');history.replaceState(null,'',url);
 atualizarVisibilidade();desenharSelecao();refazerRotulos();atualizarUI();renderQ2();pedir();
}
function fecharPaineis(){for(const id of PAINEIS_UI)$(id).hidden=true;menus.close();if(mobile115())menuMobile115(false);ajustarMargens115();}

document.addEventListener('change',ev=>{if(ev.target.dataset.guiaCampo){editarGuia(ev.target.dataset.guiaId,ev.target.dataset.guiaCampo,ev.target.type==='checkbox'?ev.target.checked:ev.target.value);return;}if(ev.target.dataset.guiasOn!==undefined){registrarVisibilidade();E.guiasOn=ev.target.checked;salvarGuias();return;}if(ev.target.dataset.eixoCentral!==undefined){registrarVisibilidade();E.eixoCentralOn=ev.target.checked;salvarDivisoes();atualizarUI();return;}if(ev.target.dataset.divisao!==undefined){try{editarDivisoes(ajustarTamanhoSocial(baseDivisoes,E.divisoes,E.travasDivisoes,Number(ev.target.dataset.divisao),ev.target.value,E.compensacaoDivisoes));}catch(e){cachePainel.delete('#pCamadas');atualizarUI();aviso(e.message,4500);}return;}if(ev.target.dataset.compensacaoDivisoes!==undefined){registrarVisibilidade();E.compensacaoDivisoes=ev.target.value;salvarDivisoes();atualizarUI();return;}if(ev.target.id==='obraComodo'){focar(ev.target.value);renderPontosObra();}else if(ev.target.id==='luzRoomControl'){salaLuzes=ev.target.value;renderCenasCoz();}else if(ev.target.id==='luzPendenteControl')trocarPendenteIlha(ev.target.value);else if(ev.target.id==='luzTetoControl')trocarTetoEstudo(ev.target.value);else if(ev.target.id==='luzAcabamentoControl')trocarAcabamentoTeto(ev.target.value);});
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-acao]');
  if (!b) { if(!menus.contains(ev.target)&&!ev.target.closest('.flutuante,.solar-painel,#ficha,#hudWalk,#painelLuz,#walkAcoes,#painelRegua,#acoesRapidas114')){if(ev.target===tela&&!$('#pPontosObra').hidden)menus.close();else fecharPaineis();}return; }
  const acao = b.dataset.acao, id = b.dataset.id, sel = E.sel, com = sel && sel.tipo === 'peca' ? sel.comodo : E.foco, p = pecaSel();
  if(mobile115()&&b.closest('#topo .barra-menu')&&acao!=='mobile-menu115')menuMobile115(false);
  if(ilhaProfundidadeFixa(p)&&((['passo','rem-campo'].includes(acao)&&b.dataset.k==='profundidade')||(acao==='add-campo'&&$('#novoK')?.value.trim()==='profundidade'))){aviso('Profundidade da ilha fixa em 100 cm.');return;}
  if(com==='cozinha'&&E.banquetasAfastamento&&['passo','rem-campo','add-campo','duplicar','remover','add-peca','descartar'].includes(acao)){aviso('Recolha as banquetas antes de editar a cozinha.');return;}
  if(menus.isAction(b)&&acao!=='menu-fechar')menus.close();
  switch (acao) {
    case 'mobile-menu115': if(mobile115()){const on=!document.body.classList.contains('mobile-menu115');if(on)fecharPaineis();menuMobile115(on);ajustarMargens115();}break;
    case 'modo-clique114': modoClique114=modoClique114==='interagir'?'selecionar':'interagir';atualizarUI();aviso(modoClique114==='interagir'?'Interagir: toque na porta ou gaveta para abrir/fechar.':'Selecionar: clique para consultar ou editar sem abrir.');break;
    case 'acao-rapida-fechar': if(mobile115())E.fichaMin=true;selecionar(null);break;
    case 'abrir-marcenaria': fecharPaineis();abrirMarcenaria113();break;
    case 'marcenaria-aba': abrirMarcenaria113(id);break;
    case 'marcenaria-armarios': trocarArmarios113(id);break;
    case 'restaurar-encontro119': try{if(restaurarEncontro119(P.dados.cozinha)){aposEdicao('cozinha',false);aviso('Encontro original em L restaurado.');}else aviso('Encontro original já restaurado.');renderMarcenaria113();}catch(e){aviso(e.message,5000);}break;
    case 'abrir-q2': fecharPaineis();abrirAbaLayout('indice');break;
    case 'layout-aba': abrirAbaLayout(id);break;
    case 'layout-coccao': trocarLayoutCoccao(id);break;
    case 'layout-selecionar': {const room=abaLayout;if((P.res[room]||[]).some(q=>q.p.id===id)){fecharPaineis();selecionar({tipo:'peca',comodo:room,id});}break;}
    case 'layout-porta': if(P.aberturas.some(q=>q.a.id===id)){fecharPaineis();selecionar({tipo:'abertura',id});}break;
    case 'q2-layout': trocarQ2(id,false);break;
    case 'q2-sofa': trocarQ2(q2Layout,id==='aberto');break;
    case 'abrir-fachada': fecharPaineis();renderCoresFachada();$('#pFachada').hidden=false;break;
    case 'cor-fachada': trocarCorFachada(id);break;
    case 'vista-fachada': E.telhado=true;E.paredes='inteiras';focar(null);$('#pFachada').hidden=false;break;
    case 'p2-sentido': trocarSentidoP2(id);break;
    case 'estudo-portal': trocarEstudoPortal(id,b.dataset.portal||null);break;
    case 'telhado': if(caminhada?.ativo)break; E.telhado=!G.telhado.visible; if(E.foco && E.telhado) focar(null); else {atualizarVisibilidade();refazerRotulos();atualizarUI();} break;
    case 'etiquetas-geral': E.mostrarEtiquetas=!E.mostrarEtiquetas; guardar('casa-sitio/mostrar-etiquetas',String(E.mostrarEtiquetas)); if(!E.mostrarEtiquetas){sondaPend=null;mostrarSonda(null);elFixa.hidden=true;} G.ref.visible=!!E.foco&&E.ref&&E.mostrarEtiquetas; desenharEixos();refazerRotulos();atualizarUI();pedir();break;
    case 'regua': cancelarGuia();ativarRegua(!regua.ativa); break;
    case 'regua-limpar': limparRegua(); break;
    case 'regua-cancelar': cancelarRegua(); break;
    case 'regua-remover': regua.medidas=regua.medidas.filter(m=>m.id!==Number(id));atualizarListaRegua();desenharRegua();break;
    case 'regua-copiar': copiar(regua.medidas.map(m=>'M'+m.id+' · '+formatoRegua(m.a.p.distanceTo(m.b))+' · '+nomesEixo[m.modo]+'\nA '+m.a.nome+' '+coordRegua(m.a.p)+'\nB '+m.hit.nome+' '+coordRegua(m.hit.p)+'\nB projetado '+coordRegua(m.b)).join('\n\n'),'Medidas copiadas.');break;
    case 'menu-categoria': for(const p of PAINEIS_UI)$(p).hidden=true;abaObra='livre';mostrarPainelLuz();menus.toggle(id);if(menus.current==='comodos')menus.renderRooms(UI.listaComodos(P.malha.salas,E.foco,contagem()));break;
    case 'qualidade': {const modos=['auto','rapido','alta'],q=desempenho.config().modo,novo=modos[(modos.indexOf(q)+1)%modos.length];desempenho.setMode(novo);guardar('casa-sitio/qualidade',novo);aviso('Qualidade '+({auto:'automática',rapido:'rápida',alta:'alta'}[novo]));break;}
    case 'menu-fechar': menus.close();break;
    case 'casa': fecharPaineis();abaObra='livre';focar(null); break;
    case 'comodo': fecharPaineis();abaObra='livre';focar(id);break;
    case 'cima': enquadrar(b.classList.toggle('ativo') ? 'cima' : null); break;
    case 'recentrar': enquadrar(); break;
    case 'walk': fecharPaineis();if(caminhada?.ativo)sairCaminhada(true);else entrarCaminhada();break;
    case 'girar-vista': if(!caminhada?.ativo){const off=camera.position.clone().sub(controles.target);off.applyAxisAngle(new THREE.Vector3(0,1,0),Math.PI/2);tween=null;camera.position.copy(controles.target).add(off);pedir();}break;
    case 'vista-servico': {
      if(!focoServico(E.foco))break;
      E.vistaServico=E.vistaServico==='integrada'?'ampla':E.vistaServico==='ampla'?'casa':E.vistaServico==='casa'?'isolada':'integrada';
      E.fichaMin=true;
      focar(E.foco,{manterVista:true});break;
    }
    case 'corte-servico': {
      if(!integrada())break;
      E.corteServico=!E.corteServico;atualizarVisibilidade();atualizarLados();atualizarUI();pedir();break;
    }
    case 'abrir-camadas': {const el=$('#pCamadas'),aberto=!el.hidden;fecharPaineis();abaObra='livre';mostrarPainelLuz();el.hidden=aberto;if(!aberto)atualizarPainel('#pCamadas',UI.painelCamadas(E,listaOcultas(),baseDivisoes));break;}
    case 'conferencia': {const el=$('#pConf'),aberto=!el.hidden;fecharPaineis();el.hidden=aberto;if(!aberto)atualizarPainel('#pConf',UI.painelConferencia(P.problemas,Object.fromEntries(P.malha.salas.map(s=>[s.id,s.nome]))));break;}
    case 'visao': E.visao = id; E.cam = { ...UI.VISOES[id].cam }; atualizarVisibilidade(); refazerRotulos(); atualizarUI(); break;
    case 'guias-painel': {if(cancelarGuia()){atualizarUI();break;}fecharPaineis();$('#pCamadas').hidden=false;atualizarUI();$('#pCamadas').querySelector('.guias-livres')?.scrollIntoView({block:'nearest'});break;}
    case 'guia-criar': iniciarGuia(id);break;
    case 'guia-apagar': if(E.guias.some(g=>g.id===id))mudarGuias(E.guias.filter(g=>g.id!==id));break;
    case 'divisoes-toggle': registrarVisibilidade();E.divisoesOn=!E.divisoesOn;salvarDivisoes();atualizarUI();break;
    case 'divisoes-trava': {const i=Number(id);if(i>=0&&i<3&&Number.isInteger(i)){registrarVisibilidade();E.travasDivisoes[i]=!E.travasDivisoes[i];salvarDivisoes();atualizarUI();}break;}
    case 'divisoes-reset': if(baseDivisoes){registrarVisibilidade();E.divisoes=baseDivisoes.base.slice();E.travasDivisoes=[false,false,false];E.compensacaoDivisoes='auto';salvarDivisoes();atualizarUI();}break;
    case 'camada': E.cam[id] = E.cam[id] ? 0 : 1; E.visao = 'personalizada'; atualizarVisibilidade(); refazerRotulos(); atualizarUI(); break;
    case 'paredes': E.paredes = id; atualizarVisibilidade(); atualizarUI(); break;
    case 'pessoa': registrarVisibilidade(); E.pessoa = !E.pessoa; atualizarVisibilidade(); refazerRotulos(); atualizarUI(); break;
    case 'cenas-coz': {const el=$('#pCenasCoz'),abrir=el.hidden;fecharPaineis();if(!caminhada?.ativo){abaObra='livre';mostrarPainelLuz();}if(abrir){if(!caminhada?.ativo&&!estudoComodos){if(luzNatural?.ativo)luzNatural.toggle();if(estudoSolar?.ativo)estudoSolar.toggle();}salaLuzes=salaWalk||E.foco||'cozinha';renderCenasCoz();el.hidden=false;}break;}
    case 'grupo-coz': {const g=luminarias(ambienteLuz()).find(g=>g.id===id);if(g)alternarLuz(g.pecas.map(p=>p.id));break;}
    case 'luzes-ambiente': alternarLuz(luminarias(ambienteLuz()).flatMap(g=>g.pecas.map(p=>p.id)),id==='on');break;
    case 'luzes-casa': alternarLuz(P.malha.salas.flatMap(s=>luminarias(s.id).flatMap(g=>g.pecas.map(p=>p.id))),id==='on');break;
    case 'luz-auto': delete E.luz[id];aplicarLuzes();atualizarUI();break;
    case 'preset-social120': {const c=P.eletricaSocial?.cenas?.find(q=>q.id===id);if(!c)break;const gs=[...(P.eletricaCozinha?.grupos||[]),...(P.eletricaSocial?.grupos||[])];for(const g of gs)for(const p of g.pontos)E.luz[p.id]=c.grupos.includes(g.id);if(!caminhada?.ativo){if(estudoComodos)estudoDoComodo(false);if(luzNatural?.ativo)luzNatural.toggle();if(estudoSolar?.ativo)estudoSolar.toggle();E.noite=!!c.noite;}aplicarLuzes();atualizarUI();aviso(c.nome+' · cena social');break;}
    case 'preset-coz': {const cena=P.eletricaCozinha?.cenas.find(c=>c.id===id);if(cena){for(const g of P.eletricaCozinha.grupos)for(const p of g.pontos)E.luz[p.id]=cena.grupos.includes(g.id);aplicarLuzes();atualizarUI();}break;}
    case 'decisao-luz': aviso('Estudo anterior arquivado. Vamos definir a iluminação por cômodo.');break;
    case 'raiox-tv': {
      if(!['suite','suite-entrada'].includes(E.foco)||caminhada?.ativo)break;
      const tv=P.dados.suite?.pecas.find(p=>p.id==='SUI-TV-COMPARADOR');
      const pg=P.detalhe.suite?.pecas.find(g=>g.userData.peca.id===tv?.id);
      const a=pg?.userData.acoes||[], pol=[55,65,75,85,98].find(n=>a.some(q=>q.rotulo==='TV: '+n+' polegadas'&&q.alvo>.5));
      try{abrirRaioXTV({casa:P.casa,pecas:P.dados.suite.pecas,tv,pol,elevada:a.find(q=>q.rotulo==='TV: altura')?.alvo>.5});}catch(err){console.warn('Raio-X TV:',err);aviso('Raio-X indisponível: '+err.message);}
      break;
    }
    case 'projeto-eletrico': window.location.href='eletrica.html?v=58';break;
    case 'luz-natural': if(estudoComodos)estudoDoComodo(false);fecharPaineis();luzNatural?.toggle();break;
    case 'estudo-comodo': {
 const aberto=abaObra==='luz'&&!$('#painelLuz').hidden;fecharPaineis();abaObra=aberto?'livre':'luz';
 if(!aberto){if(!estudoComodos||!E.foco)estudoDoComodo(true);else atualizarVisibilidade();}
 mostrarPainelLuz();atualizarUI();break;}
 case 'obra-pontos': abrirPontosObra(id);break;
 case 'obra-fechar': fecharPaineis();abaObra='livre';mostrarPainelLuz();break;
 case 'obra-ponto': {
  if(!E.foco||!pontosObra(abaObra).some(r=>r.p.id===id))break;
  E.editar=true;selecionar({tipo:'peca',comodo:E.foco,id});renderPontosObra();break;}
 case 'obra-novo': {
  if(!E.foco||!['tomada','interruptor'].includes(id))break;
  const s=P.malha.porId[E.foco],d=P.dados[s.id],nid=idLivre(s.id.toUpperCase()+'-'+(id==='tomada'?'T':'I'));
  const nova={id:nid,tipo:id,parede:'fundos',daEsquerda:Math.round(s.largura/2),doPiso:id==='tomada'?30:110,status:'proposta',obs:'Posição inicial de estudo; confirmar altura, eixo, circuito e interferências antes da obra.'};
  if(id==='tomada')nova.modulos=1;else {nova.teclas=1;nova.comanda=[];}
  if(!Array.isArray(d.pecas))d.pecas=[];d.pecas.push(nova);E.editar=true;aposEdicao(s.id);selecionar({tipo:'peca',comodo:s.id,id:nid});renderPontosObra();aviso('Proposta adicionada. Ajuste posição e comando na ficha.');break;}
 case 'obra-luz': {const local=salaWalk||E.foco;if(local){salaLuzes=local;alternarLuz(luminarias(local).flatMap(g=>g.pecas.map(p=>p.id)),id==='on');}break;}
 case 'obra-medidor': {const el=$('#walkMedidor');const abrir=el.hidden||!el.open;el.hidden=!abrir;el.open=abrir;if(abrir)agendarMedidor();break;}
 
    case 'solar': if(estudoComodos)estudoDoComodo(false);fecharPaineis();if(luzNatural?.ativo)luzNatural.toggle();else estudoSolar?.toggle();break;
    case 'externas': externasLigadas=!externasLigadas;{const url=new URL(location.href);url.searchParams.set('externas',externasLigadas?'1':'0');history.replaceState(null,'',url);}aplicarLuzes();break;
    case 'noite': if(estudoComodos)estudoDoComodo(false);if(luzNatural?.ativo)luzNatural.toggle(); if(estudoSolar?.ativo)estudoSolar.toggle(); E.noite = !E.noite; aplicarLuzes(); atualizarUI(); break;
    case 'editar': E.editar = !E.editar; E.fichaMin = !E.editar; atualizarUI(); if (E.editar) aviso('Modo de edição: toque numa peça e altere as medidas.'); break;
    case 'ficha-min': menus.close();E.fichaMin=!E.fichaMin;atualizarUI();pedir();break;
    case 'ir': fecharPaineis(); if (b.dataset.comodo) { if (E.foco !== b.dataset.comodo && !E.ids.includes(b.dataset.comodo)) focar(b.dataset.comodo); if (id) selecionar({ tipo: 'peca', comodo: b.dataset.comodo, id }); } break;
    case 'trocar-equipamento': {
      if (!p || !p.categoriaInventario) break;
      const categoria = P.catalogoEquipamentos.categorias[p.categoriaInventario];
      const escolhido = categoria && categoria.modelos.find(m => m.id === $('#inventarioModelo')?.value);
      if (!escolhido) { aviso('Modelo não encontrado no inventário.'); break; }
      p.modelo = escolhido.modelo;
      p.largura = escolhido.largura; p.profundidade = escolhido.profundidade; p.altura = escolhido.altura;
      p.nome = escolhido.nome; p.aberto = false;
      p.status = 'proposta';
      aposEdicao(com);
      aviso(`Equipamento alterado: ${escolhido.nome}. Confira as folgas e a abertura da tampa/porta.`);
      break;
    }
    case 'modelo-porta': if(sel?.tipo==='abertura')trocarModeloPorta(sel.id,id);break;
    case 'acionar': { const g = grupoDa(sel),ac=g?.userData.acoes[+b.dataset.i]; if(ac){if(luzNatural?.ativo&&sel?.tipo==='abertura'&&g.userData.abertura?.tipo==='porta'){$('#luzPortas').value=ac.alvo?'fechadas':'abertas';$('#luzPortas').dispatchEvent(new Event('change'));}else acionar(ac);atualizarUI();} break; }
    case 'luz': if (p) alternarLuz([p.id]); break;
    case 'interruptor-tecla': {const t=teclasDaPeca(p)[Number(b.dataset.i)];if(t)alternarLuz(t.ids);break;}
    case 'interruptor': if (p) { if(teclasDaPeca(p).length)break; if (idsComando(p.comanda).length) alternarLuz(p.comanda); else aviso('Este interruptor ainda não comanda nenhuma luz ("comanda").'); atualizarUI(); } break;
    case 'banquetas-painel': {const r=(P.res.cozinha||[]).find(q=>q.p.id==='COZ-ILHA-APOIO'&&q.env&&!ocultasVista.has(q.p.id));if(!r){aviso('Ilha indisponível ou oculta.');break;}if(!E.ids.includes('cozinha'))focar('cozinha');E.multi=false;selecionar({tipo:'peca',comodo:'cozinha',id:r.p.id});$('#fichaCorpo')?.querySelector('.estudo-banquetas')?.scrollIntoView({block:'nearest'});break;}
    case 'banquetas-estudo': aplicarEstudoBanquetas(id);break;
    case 'grupo-modo': E.multi=!E.multi;atualizarUI();aviso(E.multi?'Clique nas peças para adicionar ou retirar.':'Modo múltiplo desligado; grupo mantido.');break;
    case 'grupo-limpar': if(E.sel?.tipo==='peca')selecionar(E.sel);break;
    case 'grupo-principal': if(E.sel?.tipo==='peca'&&grupoAtual().includes(id)){E.sel={tipo:'peca',comodo:E.sel.comodo,id};refsCotas={};refPar='';moverCotas={};desenharSelecao();atualizarUI();}break;
    case 'grupo-retirar': if(E.sel?.tipo==='peca'&&grupoAtual().includes(id))selecionar({tipo:'peca',comodo:E.sel.comodo,id},true);break;
    case 'grupo-ilha': {if(E.sel?.comodo==='cozinha'){const regs=(P.res.cozinha||[]).filter(q=>q.env&&!ocultasVista.has(q.p.id)&&/^COZ-(ILHA-APOIO|BANQUETA-\d+)$/.test(q.p.id));if(regs.some(q=>q.p.id==='COZ-ILHA-APOIO')){E.sel={tipo:'peca',comodo:'cozinha',id:'COZ-ILHA-APOIO'};E.grupo=regs.map(q=>q.p.id);refsCotas={};refPar='';moverCotas={};desenharSelecao();atualizarUI();}}break;}
    case 'editar-cota': {if(E.fichaMin){E.fichaMin=false;atualizarUI();}const inp=$('#ficha input[data-pos="'+id+'"]');if(inp&&!inp.readOnly){inp.focus();inp.select();inp.scrollIntoView({block:'nearest'});}else aviso('Cota vinculada ao modelo ou à fixação.');break;}
    case 'pos-centralizar': {try{const r=achar(E.sel),s=P.malha.porId[com],c=cotasPosicao(r,s,P.forroDe(com));const k=id==='x'?'esquerda':'fundos',v=id==='x'?(s.largura-(c.centro?0:r.env.x1-r.env.x0))/2:(s.profundidade-(c.centro?0:r.env.z1-r.env.z0))/2;editarCota(k,v);}catch(e){aviso(e.message,4500);}break;}
    case 'pos-copiar': {const r=achar(E.sel);if(r?.env){const c=cotasPosicao(r,P.malha.porId[com],P.forroDe(com));copiar((r.p.nome||r.p.id)+' ('+r.p.id+') · '+P.malha.porId[com].nome+'\n'+['esquerda','direita','fundos','frente','altura'].map(k=>k+': '+cm(c[k])+' cm').join('\n')+'\nReferência: '+(c.centro?'eixo':'borda/base')+'\n'+JSON.stringify(r.p,null,2),'Cotas copiadas.');}break;}
    case 'passo': if (p) { p[b.dataset.k] = Math.round((num(p[b.dataset.k], 0) + (+b.dataset.d) * (ev.shiftKey ? 5 : 1)) * 10) / 10; aposEdicao(com); } break;
    case 'rem-campo': if (p) { delete p[b.dataset.k]; aposEdicao(com); } break;
    case 'add-campo': { const k = $('#novoK').value.trim(), v = $('#novoV').value.trim(); if (!p || !k) break; let val = v; try { val = JSON.parse(v); } catch (e) { /* texto */ } p[k] = val; aposEdicao(com); break; }
    case 'duplicar': if (p) { const c = JSON.parse(JSON.stringify(p)); c.id = idLivre(p.id); for (const k of ['daEsquerda', 'daDireita', 'dosFundos', 'daFrente']) if (typeof c[k] === 'number') { c[k] += 10; break; } c.status = 'proposta'; P.dados[com].pecas.push(c); aposEdicao(com); selecionar({ tipo: 'peca', comodo: com, id: c.id }); } break;
    case 'abrir-ocultas': {if(!$('#pOcultas').hidden){$('#pOcultas').hidden=true;atualizarUI();}else abrirOcultas();break;}
    case 'ocultar-peca': if(p&&com&&!ocultasVista.has(p.id)){
      registrarVisibilidade();E.ocultas.set(p.id,{nome:p.nome||p.id,comodo:P.malha.porId[com]?.nome||com});
      mudarOcultas();abrirOcultas();aviso('Peça ocultada. Restaure individualmente na lista Ocultas.');
    } break;
    case 'mostrar-peca': if(E.ocultas.has(id)){registrarVisibilidade();E.ocultas.delete(id);mudarOcultas();} break;
    case 'mostrar-vinculada': {const o=listaOcultas().find(q=>q.id===id);if(o){registrarVisibilidade();for(const raiz of o.roots)E.ocultas.delete(raiz);mudarOcultas();aviso('Peça e seus móveis de apoio restaurados. Confira a camada ativa.');}break;}
    case 'mostrar-todas-pecas': if(E.ocultas.size){registrarVisibilidade();E.ocultas.clear();mudarOcultas();} break;
    case 'remover': if (E.editar && p) { P.dados[com].pecas = P.dados[com].pecas.filter(q => q !== p); registrar(com); E.sel = null; aposEdicao(com); } break;
    case 'add-peca': {
      const tipo = $('#novoTipo').value, def = TIPOS[tipo], s = P.malha.porId[E.foco]; let nid = $('#novoId').value.trim();
      if (!def || !s) break;
      if (!nid) { aviso('Informe um ID para a peça (ex.: COZ-ILHA).'); break; }
      nid = idLivre(nid);
      const dm = def.dimensoes ? def.dimensoes({}, { forro: P.forroDe(E.foco) }) : {}, nova = { id: nid, tipo };
      if (def.fixacao === 'parede') { nova.parede = 'fundos'; nova.daEsquerda = Math.round(s.largura / 2); if (!def.doPisoFixo) nova.doPiso = num(dm.doPiso, 0); }
      else if (def.fixacao === 'teto' || def.fixacao === 'pontoPiso') { nova.daEsquerda = Math.round(s.largura / 2); nova.dosFundos = Math.round(s.profundidade / 2); }
      else { nova.daEsquerda = 20; nova.dosFundos = 20; nova.frentePara = 'frente'; }
      if (!def.ponto && def.fixacao !== 'teto' && def.fixacao !== 'pontoPiso') { nova.largura = num(dm.largura, 60); nova.profundidade = num(dm.profundidade, 60); if (!def.doPisoFixo) nova.altura = num(dm.altura, 90); }
      nova.status = 'proposta';
      if (!Array.isArray(P.dados[E.foco].pecas)) P.dados[E.foco].pecas = [];
      P.dados[E.foco].pecas.push(nova); aposEdicao(E.foco); selecionar({ tipo: 'peca', comodo: E.foco, id: nid }); break; }
    case 'abrir-ia': { const el = $('#pIA'), aberto = !el.hidden; fecharPaineis(); el.hidden = aberto; $('#iaOnde').textContent = E.foco ? P.malha.porId[E.foco].nome : 'nenhum cômodo aberto'; break; }
    case 'ia-copiar': iaCopiarPedido(); break;
    case 'ia-conferir': iaConferir(); break;
    case 'ia-aplicar': iaAplicar(id); break;
    case 'ia-copiar-erros': iaCopiarErros(); break;
    case 'ref': E.ref = !E.ref; if (!E.ref) { mostrarSonda(null); elFixa.hidden = true; } desenharEixos(); refazerRotulos(); atualizarUI(); aviso(E.ref ? 'Referência ligada: passe o mouse nas paredes, no piso e nas peças.' : 'Referência desligada.'); break;
    case 'ref-fechar': elFixa.hidden = true; mostrarSonda(null); break;
    case 'ref-copiar': if (elFixa.ref) copiar(textoRef(elFixa.ref), 'Referência copiada.'); break;
    case 'ref-pedido': if (elFixa.ref) { const t = $('#iaPedido'); t.value = (t.value.trim() ? t.value.trim() + '\n' : '') + '- ' + textoRef(elFixa.ref) + ': '; fecharPaineis(); $('#pIA').hidden = false; $('#iaOnde').textContent = P.malha.porId[E.foco].nome; elFixa.hidden = true; t.focus(); t.setSelectionRange(t.value.length, t.value.length); } break;
    case 'desfazer': desfazer(true); break;
    case 'refazer': desfazer(false); break;
    case 'enviar-textura': enviarTextura(); break;
    case 'fechar-paineis': fecharPaineis(); break;
    case 'abrir-textura': fecharPaineis(); $('#pTex').hidden = false; $('#btTex').textContent = P.servidor ? 'Criar material' : 'Preparar material';
      $('#texObs').innerHTML = P.servidor ? 'A foto é reduzida e gravada em <code>texturas/</code>. O material entra em <code>materiais.json</code> e pode ser usado em qualquer peça pelo nome.' : 'Sem o servidor de edição, a foto reduzida é baixada e a linha para o <code>materiais.json</code> é copiada, para você publicar à mão.'; break;
    case 'salvar': salvarNoServidor(E.foco); break;
    case 'baixar': baixar(E.foco); break;
    case 'copiar': { const txt = `Alterações em ${E.foco} (a partir da rev. ${JSON.parse(P.originais[E.foco] || '{}').revisao || '—'}):\n` + alteracoes(E.foco).join('\n'); (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => aviso('Alterações copiadas.'), () => aviso('Não foi possível copiar neste navegador.')); break; }
    case 'descartar': P.dados[E.foco] = JSON.parse(P.originais[E.foco]); E.sel = null; aposEdicao(E.foco, true); aviso('Alterações descartadas.'); break;
  }
});
$('#ficha').addEventListener('keydown',ev=>{if(ev.key==='Enter'&&ev.target.matches('input[data-pos]')){ev.preventDefault();ev.target.blur();}});
$('#ficha').addEventListener('change', ev => {
  if(ev.target.dataset.banquetasAfastar){aplicarEstudoBanquetas(ev.target.value);return;}
  if(ev.target.dataset.grupoAdd&&ev.target.value&&E.sel?.tipo==='peca'){selecionar({tipo:'peca',comodo:E.sel.comodo,id:ev.target.value},true);return;}
  if(ev.target.dataset.parMedida){refPar=ev.target.value;desenharSelecao();atualizarUI();return;}
  if(ev.target.dataset.cotasModo){modoCotas=ev.target.value;desenharSelecao();atualizarUI();return;}
  if(ev.target.dataset.ancoraDim){ancoraDim=ev.target.value;return;}
  if(ev.target.dataset.moverFolga){moverCotas[ev.target.dataset.moverFolga]=ev.target.value;desenharSelecao();atualizarUI();return;}
  if(ev.target.dataset.refFolga){refsCotas[ev.target.dataset.refFolga]=ev.target.value;desenharSelecao();atualizarUI();return;}
  if(ev.target.dataset.pos){
   try{editarCota(ev.target.dataset.pos,ev.target.value);}
   catch(e){cachePainel.delete('#fichaCorpo');atualizarUI();aviso(e.message,4500);}
   return;
  }
  const k = ev.target.dataset.k, p = pecaSel();
  if (!k || !p) return;
  if(k==='profundidade'&&ilhaProfundidadeFixa(p)){cachePainel.delete('#fichaCorpo');atualizarUI();aviso('Profundidade da ilha fixa em 100 cm.');return;}
  if(E.sel?.comodo==='cozinha'&&E.banquetasAfastamento){cachePainel.delete('#fichaCorpo');atualizarUI();aviso('Recolha as banquetas antes de editar a cozinha.');return;}
  let v;
  if (ev.target.type === 'checkbox') v = ev.target.checked;
  else if (ev.target.type === 'number') { v = parseFloat(ev.target.value); if (!Number.isFinite(v)) return; }
  else if (ev.target.dataset.json) { try { v = JSON.parse(ev.target.value); } catch (e) { aviso('JSON inválido neste campo: ' + e.message, 5000); return; } }
  else v = ev.target.value;
  p[k] = v; aposEdicao(E.sel.comodo, false);
});
window.addEventListener('keydown', e => {
  if(atalhoHistorico(e))return;
  if (/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
  const k=e.key.toLowerCase();
  if(k==='c'&&!e.ctrlKey&&!e.metaKey&&sondaAtual&&!elSonda.hidden)copiar(textoRef(sondaAtual),'Referência copiada.');
});
window.addEventListener('keydown', e => { if (e.key === 'Escape') { if(cancelarGuia())return;if(menus.close())return;if(PAINEIS_UI.some(p=>!$(p).hidden)){fecharPaineis();return;}if(caminhada?.ativo){sairCaminhada(true);return;}if(!E.fichaMin){E.fichaMin=true;atualizarUI();pedir();return;} if (regua.ativa) ativarRegua(false); else if (E.sel) selecionar(null); else if (E.foco) focar(null); } });
window.addEventListener('hashchange', () => { const [c] = location.hash.slice(1).split('/'); if ((c || null) !== E.foco) focar(c || null); });

// ---------- editar com IA: pedido pronto, colagem conferida, aplicação segura ----------
const APELIDOS_TIPO = ['ilha', 'balcao', 'guarda-roupa', 'aparador', 'torre', 'nicho'];
function ctxHigiene(idSala) {
  const usados = new Set();
  if (idSala) for (const [k, d] of Object.entries(P.dados)) if (k !== idSala) for (const q of d.pecas || []) if (q && q.id) usados.add(q.id);
  return { tipos: [...Object.keys(TIPOS), ...APELIDOS_TIPO], vocabulario: P.vocab, usados: idSala ? usados : null };
}
// Testa um cômodo hipotético sem mexer na maquete: devolve só os problemas que NÃO existiam antes.
function simular(id, novo) {
  const atual = P.dados[id], antes = new Set(P.problemas.filter(q => q.comodo === id).map(q => q.msg)), notas = P.notas[id];
  let probs = [];
  try {
    P.dados[id] = novo; P.notas[id] = []; resolverSala(id);
    const s = P.malha.porId[id];
    for (const r of P.res[id]) {                                    // ensaio de desenho: pega peça que quebraria ao montar
      if (!r.def || !r.env) continue;
      const g = new THREE.Group();
      try { r.def.construir(new Montagem({ mats: P.mats }, g), r.p, r.env); } catch (e) { r.erroConstrucao = e.message; }
      limpar(g);
    }
    probs = conferir().filter(q => q.comodo === id && !antes.has(q.msg));
    void s;
  } catch (e) { probs = [{ nivel: 'erro', comodo: id, id: null, msg: 'Este conteúdo quebraria o cômodo: ' + e.message }]; }
  finally { P.dados[id] = atual; P.notas[id] = notas; resolverSala(id); }
  return probs;
}
let ia = null;
function iaConferir() {
  const el = $('#iaResultado'), texto = $('#iaTexto').value;
  ia = null;
  let lido;
  try { lido = lerJSONTolerante(texto); } catch (e) { el.innerHTML = `<p class="alerta erro">${UI.esc(e.message)}</p><div class="botoes"><button data-acao="ia-copiar-erros">Copiar erro para a IA</button></div>`; ia = { erros: [e.message] }; return; }
  const bruto = lido.dado, citado = bruto && !Array.isArray(bruto) && typeof bruto.comodo === 'string' ? bruto.comodo : null;
  const id = citado && P.malha.porId[citado] ? citado : E.foco;
  if (!id) { el.innerHTML = '<p class="alerta erro">Abra um cômodo antes de conferir, ou inclua "comodo" no JSON.</p>'; return; }
  const avisoSala = citado && !P.malha.porId[citado] ? `O JSON cita o cômodo "${citado}", que não existe. Usei ${P.malha.porId[id].nome}.` : null;
  const ctx = ctxHigiene(id); ctx.reservados = new Set(); ctx.fixarComodo = false;
  const h = higienizar(bruto, id, ctx), inteiro = pareceArquivoInteiro(bruto, h.dado);
  const sim = {};
  for (const modo of inteiro ? ['mesclar', 'substituir'] : ['mesclar']) { const c = combinar(P.dados[id], h.dado, modo); sim[modo] = { ...c, probs: simular(id, c.novo) }; }
  const m = sim.mesclar, consertos = [...lido.consertos, ...h.notas.filter(n => n.nivel === 'conserto').map(n => (n.id ? n.id + ': ' : '') + n.msg)], notasRuins = h.notas.filter(n => n.nivel !== 'conserto');
  const erros = [...notasRuins.filter(n => n.nivel === 'erro').map(n => (n.id ? n.id + ': ' : '') + n.msg), ...m.probs.filter(q => q.nivel === 'erro').map(q => q.msg)];
  const avisos = [...(avisoSala ? [avisoSala] : []), ...notasRuins.filter(n => n.nivel === 'aviso').map(n => (n.id ? n.id + ': ' : '') + n.msg), ...m.probs.filter(q => q.nivel === 'aviso').map(q => q.msg)];
  ia = { id, sim, erros, avisos, inteiro };
  const lista = (itens, cls) => (itens.length ? `<ul class="alt ${cls || ''}">${itens.slice(0, 30).map(t => `<li>${UI.esc(t)}</li>`).join('')}${itens.length > 30 ? `<li>… e mais ${itens.length - 30}</li>` : ''}</ul>` : '');
  const r = m.resumo, vazio = !r.novas.length && !r.trocadas.length && !r.removidas.length && !(inteiro && sim.substituir.resumo.removidas.length);
  let hh = `<h4>${UI.esc(P.malha.porId[id].nome)}</h4>`;
  hh += `<p class="alerta ${erros.length ? 'erro' : avisos.length ? 'aviso' : ''}">${erros.length ? `${erros.length} erro(s): corrija antes de aplicar.` : avisos.length ? `Sem erros, com ${avisos.length} aviso(s).` : 'Sem erros e sem avisos.'}</p>`;
  hh += `<p class="obs"><b>${r.novas.length}</b> peça(s) nova(s)${r.novas.length ? ': ' + UI.esc(r.novas.join(', ')) : ''} · <b>${r.trocadas.length}</b> alterada(s)${r.trocadas.length ? ': ' + UI.esc(r.trocadas.join(', ')) : ''}${r.removidas.length ? ` · <b>${r.removidas.length}</b> removida(s): ${UI.esc(r.removidas.join(', '))}` : ''}</p>`;
  if (erros.length) hh += '<h4>Erros</h4>' + lista(erros);
  if (avisos.length) hh += '<h4>Avisos</h4>' + lista(avisos);
  if (consertos.length) hh += `<h4>Corrigido automaticamente (${consertos.length})</h4>` + lista(consertos);
  const sumidas = inteiro ? sim.substituir.resumo.removidas : [];
  if (sumidas.length) hh += `<p class="alerta aviso">A resposta não traz ${sumidas.length} peça(s) que existem hoje: ${UI.esc(sumidas.join(', '))}. A IA pode ter esquecido. <b>Mesclar</b> mantém essas peças; <b>Substituir</b> apaga.</p>`;
  hh += '<div class="botoes">';
  if (vazio) hh += '<span class="obs">Nada muda em relação ao que já está na maquete.</span>';
  else {
    hh += `<button class="${erros.length ? '' : 'primario'}" data-acao="ia-aplicar" data-id="mesclar">${sumidas.length ? 'Mesclar (mantém as atuais)' : erros.length ? 'Aplicar mesmo com erros' : 'Aplicar na maquete'}</button>`;
    if (sumidas.length) hh += `<button class="perigo" data-acao="ia-aplicar" data-id="substituir">Substituir (apaga ${sumidas.length})</button>`;
  }
  if (erros.length || avisos.length) hh += '<button data-acao="ia-copiar-erros">Copiar problemas para a IA</button>';
  hh += '</div>';
  el.innerHTML = hh;
}
function iaAplicar(modo) {
  if (!ia || !ia.sim || !ia.sim[modo]) return;
  const id = ia.id;
  P.dados[id] = ia.sim[modo].novo; E.sel = null; E.editar = true;
  aposEdicao(id, true);
  if (E.foco !== id && !E.ids.includes(id)) focar(id);
  $('#iaResultado').innerHTML = `<p class="alerta">Aplicado em ${UI.esc(P.malha.porId[id].nome)}. Confira na maquete. Ainda não foi salvo: use <b>Salvar no servidor</b> na ficha do cômodo, ou <b>Desfazer</b> (Ctrl+Z) se não gostou.</p><div class="botoes"><button data-acao="desfazer">Desfazer</button></div>`;
  ia = null;
}
const copiar = (txt, ok) => (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => aviso(ok), () => { const t = $('#iaTexto'); t.value = txt; t.select(); aviso('Não consegui copiar sozinho: o texto está na caixa de resposta, copie com Ctrl+C.', 6000); });
let guiaIA = null;
async function iaCopiarPedido() {
  const id = E.foco;
  if (!id) { aviso('Abra um cômodo primeiro.'); return; }
  if (guiaIA == null) { try { const r = await fetch('LEIA-ME-IA.md', { cache: 'no-store' }); guiaIA = r.ok ? await r.text() : ''; } catch (e) { guiaIA = ''; } }
  const s = P.malha.porId[id], d = P.dados[id], abs = aberturasDaSala(P.malha, s);
  const linhasAb = abs.map(a => `- ${a.a.id} (${a.a.tipo}) na parede ${a.parede}: de ${cm(a.s0)} a ${cm(a.s1)} cm, medido a partir ${EIXO[a.parede] === 'x' ? 'da esquerda' : 'dos fundos'}; do piso ${cm(a.y0)} até ${cm(Math.min(a.y1, P.casa.peDireito))} cm`);
  const probs = P.problemas.filter(q => q.comodo === id && q.nivel !== 'info').map(q => `- [${q.nivel}] ${q.msg}`);
  const txt = [
    'Você vai editar a maquete 3D da minha casa. Siga o GUIA no fim desta mensagem à risca.',
    '',
    'COMO RESPONDER (obrigatório):',
    '1. Se faltar qualquer medida, parede ou posição, NÃO escreva JSON: faça as perguntas numeradas, cada uma com uma sugestão.',
    '2. Quando tiver tudo, responda SOMENTE com um bloco JSON neste formato, sem texto antes ou depois:',
    `{ "comodo": "${id}", "modo": "mesclar", "pecas": [ ...só as peças NOVAS ou ALTERADAS, cada uma completa... ], "remover": [ ...ids a apagar, se houver... ] }`,
    '3. Não repita peças que não mudaram. Não mude ids existentes. Tudo em centímetros.',
    '',
    `CÔMODO: ${s.nome} (id "${id}")`,
    `- Largura (esquerda–direita): ${cm(s.largura)} cm · Profundidade (fundos–frente): ${cm(s.profundidade)} cm · Forro: ${cm(P.forroDe(id))} cm`,
    `- Prefixo dos ids: ${(d.pecas || []).map(q => String(q.id).split('-')[0])[0] || id.toUpperCase().slice(0, 3)}-`,
    '',
    'PORTAS, JANELAS E VÃOS DESTE CÔMODO (não coloque nada na frente):',
    linhasAb.length ? linhasAb.join('\n') : '- nenhuma',
    '',
    'TIPOS DE PEÇA QUE EXISTEM: ' + [...Object.keys(TIPOS), ...APELIDOS_TIPO].join(', '),
    'MATERIAIS QUE EXISTEM: ' + Object.keys(P.mats.defs).join(', '),
    '',
    'PROBLEMAS QUE A CONFERÊNCIA ACUSA HOJE:',
    probs.length ? probs.join('\n') : '- nenhum',
    '',
    'ARQUIVO ATUAL DO CÔMODO:',
    JSON.stringify(d, null, 1),
    '',
    'O QUE EU QUERO:',
    $('#iaPedido').value.trim() || '(escreva aqui o seu pedido)',
    '',
    '================ GUIA ================',
    guiaIA || 'Posição: use daEsquerda OU daDireita, e dosFundos OU daFrente. Peça encostada usa "parede" (fundos, frente, esquerda, direita). doPiso = altura do piso até a base (ou até o centro, em tomadas e pontos).',
  ].join('\n');
  copiar(txt, guiaIA ? 'Pedido copiado, com o guia e o cômodo atual. Cole na IA.' : 'Pedido copiado (sem o guia completo: LEIA-ME-IA.md não está acessível).');
}
function iaCopiarErros() {
  if (!ia) return;
  const linhas = [...(ia.erros || []).map(t => '- ERRO: ' + t), ...(ia.avisos || []).map(t => '- AVISO: ' + t)];
  copiar('Sua resposta teve os problemas abaixo ao ser testada na maquete. Corrija e devolva de novo SOMENTE o bloco JSON, no mesmo formato ("modo": "mesclar", só peças novas ou alteradas). Se para corrigir faltar alguma medida, pergunte.\n' + linhas.join('\n'), 'Problemas copiados. Cole na IA para ela corrigir.');
}

// ---------- início ----------
async function iniciar() {
  E.mostrarEtiquetas=ler('casa-sitio/mostrar-etiquetas')==='true';
  const [casa,defsMat,cenarios]=await Promise.all([lerJSON('dados/casa.json'),lerJSON('dados/materiais.json'),lerJSON('dados/eletrica/cenarios-luz.json?v=58')]);
  TETOS=cenarios.layouts;const prefs=lerCenario(cenarios.defaults);tetoEstudo=prefs.layout;modeloPendenteIlha=prefs.pendente;acabamentoTeto=prefs.acabamento;
  const extras=Promise.all([lerJSON('dados/catalogo-equipamentos.json').then(v=>P.catalogoEquipamentos=v).catch(e=>console.warn('Inventário indisponível',e)),lerJSON('dados/eletrica/cozinha-estudo.json').then(v=>P.eletricaCozinha=v).catch(e=>console.warn('Estudo elétrico indisponível',e)),lerJSON('dados/eletrica/social-estudo.json').then(v=>P.eletricaSocial=v).catch(e=>console.warn('Estudo social indisponível',e))]);
  const query=new URLSearchParams(location.search);E.tetoRustico=query.get('teto')==='rustico';
  for(const id of ['P1','P2']){const modo=query.get(id.toLowerCase())||query.get('portal');aplicarEstudoPortais(casa,casa.estudoPortais?.opcoes?.[modo]?modo:(casa.estudoPortais?.padrao||'210'),id);}
  const p2modo=query.get('p2sentido')||ler('casa-sitio/p2-sentido');if(MODOS_P2.includes(p2modo))aplicarSentidoP2(casa.aberturas.find(a=>a.id==='P2'),p2modo);
  if(query.get('fachada')==='1'){E.telhado=true;E.paredes='inteiras';}
  externasLigadas=query.get('externas')==='1'||(query.get('fachada')==='1'&&query.get('externas')!=='0');
  if(query.get('noite')==='1')E.noite=true;
  corFachadaAtiva=corFachada(query.get('cor'),casa)?.id||corFachada(ler(chaveCorFachada),casa)?.id||casa.estudoFachada.padrao;
  defsMat['fachada-estudo'].cor=corFachada(corFachadaAtiva,casa).cor;
  P.casa = casa; atualizarBotoesPortal(); P.mats = new Materiais(defsMat, () => { P.problemas = conferir(); atualizarUI(); pedir(); });
  P.malha = malhaCasa(casa);initDivisoes();
  try { const fontes = await Promise.all(['catalogo.js', 'base.js', 'validar.js'].map(f => fetch('motor/' + f).then(r => (r.ok ? r.text() : '')))); if (fontes[0]) P.vocab = vocabularioDe(...fontes); } catch (e) { P.vocab = null; }
  await Promise.all(casa.comodos.map(async c => {
    let d;
    try {
      const r = await fetch(`dados/comodos/${c.id}.json`, { cache: 'no-store' });
      if (!r.ok) throw new Error(`arquivo não encontrado (${r.status})`);
      const lido = lerJSONTolerante(await r.text()), h = higienizar(lido.dado, c.id, ctxHigiene());
      d = h.dado; P.notas[c.id] = [...lido.consertos.map(msg => ({ nivel: 'conserto', id: null, msg })), ...h.notas];
    } catch (e) { d = { comodo: c.id, pecas: [], _erro: e.message }; }
    P.originais[c.id] = JSON.stringify(d); P.dados[c.id] = d;
    const rasc = ler(chaveRascunho(c.id));
    if (rasc) { try { const rj = JSON.parse(rasc); if (rj && Array.isArray(rj.pecas)) P.dados[c.id] = migrarRascunhoLuz58(rj,c.id); else throw 0; } catch (e) { guardar(chaveRascunho(c.id), null); } }
    if(!rasc)guardar('casa-sitio/reset-luz-v58/'+c.id,'1');
    if(c.id==='cozinha'){const f=P.dados[c.id].pecas.find(q=>q.id==='COZ-GELADEIRA-RM905');if(f&&f.parede==='fundos'&&f.afastamento===undefined&&f.dosFundos===7.5){f.afastamento=7.5;delete f.dosFundos;}}
    if(c.id==='cozinha'&&normalizarIlhaFixa(P.dados[c.id],{migrarBanquetas:true})){guardar(chaveRascunho(c.id),JSON.stringify(P.dados[c.id]));}
    if(c.id==='cozinha'){try{const anterior=JSON.stringify(P.dados[c.id]),key='casa-sitio/padrao-coccao-v110';const primeira=ler(key)!=='1';const mudou=primeira?definirPadraoCoccao110(P.dados[c.id]):normalizarCoccao109(P.dados[c.id]);if(mudou&&rasc){guardar('casa-sitio/rascunho-antes-v110/cozinha',anterior);guardar(chaveRascunho(c.id),JSON.stringify(P.dados[c.id]));}if(primeira)guardar(key,'1');}catch(e){console.warn('Migração V110: '+e.message);}}
    if(c.id==='cozinha'&&ler('casa-sitio/sem-marcenaria-pia-v111')!=='1'){const antes=JSON.stringify(P.dados[c.id]);if(retirarMarcenariaPia111(P.dados[c.id])&&rasc){guardar('casa-sitio/rascunho-antes-v111/cozinha',antes);guardar(chaveRascunho(c.id),JSON.stringify(P.dados[c.id]));}guardar('casa-sitio/sem-marcenaria-pia-v111','1');}
    if(c.id==='cozinha'&&ler('casa-sitio/recuo-bancada-v112')!=='1'){try{const antes=JSON.stringify(P.dados[c.id]);if(recuarBancada112(P.dados[c.id])&&rasc){guardar('casa-sitio/rascunho-antes-v112/cozinha',antes);guardar(chaveRascunho(c.id),JSON.stringify(P.dados[c.id]));}guardar('casa-sitio/recuo-bancada-v112','1');}catch(e){console.warn('Migração V112: '+e.message);}}
    if(c.id==='cozinha'&&ler('casa-sitio/restaurar-bancada-v116')!=='1'){try{const antes=JSON.stringify(P.dados[c.id]);if(restaurarBancada116(P.dados[c.id])&&rasc){guardar('casa-sitio/rascunho-antes-v116/cozinha',antes);guardar(chaveRascunho(c.id),JSON.stringify(P.dados[c.id]));}guardar('casa-sitio/restaurar-bancada-v116','1');}catch(e){console.warn('Migração V116: '+e.message);}}
    if(c.id==='cozinha'&&corrigirFrentes118(P.dados[c.id])&&rasc){guardar(chaveRascunho(c.id),JSON.stringify(P.dados[c.id]));}
    if(c.id==='cozinha'&&ler('casa-sitio/encontro-l-v119')!=='1'){try{const antes=JSON.stringify(P.dados[c.id]);if(restaurarEncontro119(P.dados[c.id])&&rasc){guardar('casa-sitio/rascunho-antes-v119/cozinha',antes);guardar(chaveRascunho(c.id),JSON.stringify(P.dados[c.id]));}guardar('casa-sitio/encontro-l-v119','1');}catch(e){console.warn('Migração V119: '+e.message);}}
    if(['cozinha','jantar','estar'].includes(c.id)&&ler('casa-sitio/social-v120/'+c.id)!=='1'){
      const atual=P.dados[c.id],antes=JSON.stringify(atual),novos=d.pecas.filter(p=>p.estudoSocial120),ids=new Set(atual.pecas.map(p=>p.id));
      for(const p of novos)if(!ids.has(p.id))atual.pecas.push(JSON.parse(JSON.stringify(p)));
      for(const p of d.pecas.filter(p=>p.tipo==='interruptor'&&p.capacidadeTeclas)){const q=atual.pecas.find(q=>q.id===p.id);if(q)Object.assign(q,{teclas:p.teclas,capacidadeTeclas:p.capacidadeTeclas,layoutTeclas:p.layoutTeclas,teclasComandos:p.teclasComandos,comanda:p.comanda,obs:p.obs});}
      if(rasc&&antes!==JSON.stringify(atual)){guardar('casa-sitio/rascunho-antes-v120/'+c.id,antes);guardar(chaveRascunho(c.id),JSON.stringify(atual));}
      guardar('casa-sitio/social-v120/'+c.id,'1');
    }
    if(['cozinha','jantar','estar'].includes(c.id)&&ler('casa-sitio/social-v121/'+c.id)!=='1'){
      const atual=P.dados[c.id],antes=JSON.stringify(atual),antigos=new Set(["SOC120-J1","SOC120-J2","SOC120-J3","SOC120-JR1","SOC120-JR2","SOC120-E1","SOC120-E2","SOC120-E3","SOC120-E4","SOC120-E-LED","SOC120-ER1","SOC120-ER2"]);
      if(c.id!=='cozinha')atual.pecas=atual.pecas.filter(p=>!antigos.has(p.id));
      const ids=new Set(atual.pecas.map(p=>p.id));
      for(const p of d.pecas.filter(p=>p.estudoSocial121))if(!ids.has(p.id))atual.pecas.push(JSON.parse(JSON.stringify(p)));
      for(const p of d.pecas.filter(p=>['EST-INT-E','JAN-INT-C','JAN-INT-D','COZ-INT-B'].includes(p.id))){
        const q=atual.pecas.find(q=>q.id===p.id);if(q)Object.assign(q,{teclas:p.teclas,capacidadeTeclas:p.capacidadeTeclas,layoutTeclas:p.layoutTeclas,teclasComandos:p.teclasComandos,comanda:p.comanda,obs:p.obs});
      }
      if(rasc&&antes!==JSON.stringify(atual)){guardar('casa-sitio/rascunho-antes-v121/'+c.id,antes);guardar(chaveRascunho(c.id),JSON.stringify(atual));}
      guardar('casa-sitio/social-v121/'+c.id,'1');
    }
    P.instantaneo[c.id] = JSON.stringify(P.dados[c.id]);
  }));
  q2Original=JSON.parse(P.originais.quarto2||'{"pecas":[]}').pecas;
  q2Layout=Object.hasOwn(Q2_LAYOUTS,query.get('q2'))?query.get('q2'):Object.hasOwn(Q2_LAYOUTS,ler(q2Key))?ler(q2Key):'studio';q2Aberto=query.get('q2sofa')==='aberto'&&Q2_LAYOUTS[q2Layout].sofa;
  P.dados.quarto2=aplicarLayoutQ2(P.dados.quarto2,q2Original,q2Layout,q2Aberto);P.instantaneo.quarto2=JSON.stringify(P.dados.quarto2);
  await extras;
  try { const r = await fetch('api/estado', { cache: 'no-store' }); if (r.ok) { const j = await r.json(); P.servidor = !!j.edicao; } } catch (e) { P.servidor = false; }
  for (const c of casa.comodos) resolverSala(c.id);
  construirCasca(); construirEsquadrias(); construirBlocos();
  caminhada=criarCaminhada({THREE,P,raiz,camera,tela,U,pedir,acionar,onLocal:id=>{salaWalk=id;if(id&&id!==E.foco){E.foco=id;$('#tLocal').textContent=P.malha.porId[id].nome+' · caminhada';}if(caminhada?.ativo){salaLuzes=id||'cozinha';if(!$('#pCenasCoz').hidden)renderCenasCoz();}},onAviso:aviso,onInteragir:interagirWalk,onNivelar:restaurarProjecaoVisita});
  estudoSolar=criarEstudoSolar({cena,sol,hemi,renderer,config:casa.estudoSolar,limites:()=>{if(simulacaoCompartilhada()||caminhada?.ativo)return {x0:P.malha.X[0]-350,x1:P.malha.X.at(-1)+350,z0:P.malha.Z[0]-350,z1:P.malha.Z.at(-1)+350};const c=cantosTerreno();return c?{x0:Math.min(...c.map(p=>p[0])),x1:Math.max(...c.map(p=>p[0])),z0:Math.min(...c.map(p=>p[1])),z1:Math.max(...c.map(p=>p[1]))}:limites();},pedir,invalidar:()=>{sombraSuja=true;},atualizar:(modo)=>{if(caminhada?.ativo||estudoComodos){$('#pSolar').hidden=true;sincronizarVisita();mostrarPainelLuz();aplicarLuzes();return;}if(modo===true){E.noite=false;E.telhado=true;if(E.foco)focar(null);else{atualizarVisibilidade();refazerRotulos();atualizarUI();}}else if(modo===false){enquadrar();aplicarLuzes();atualizarUI();}else aplicarLuzes();}});
  $('#walkHora').addEventListener('input',e=>horaVisita(+e.target.value));
  for(const b of document.querySelectorAll('[data-walk-hora]'))b.onclick=()=>{pararVisitaDia();horaVisita(+b.dataset.walkHora);};
  $('#walkPlay').onclick=()=>{if(visitaTimer!==null){pararVisitaDia();return;}$('#walkPlay').textContent='Ⅱ Pausar';visitaTimer=setInterval(()=>{if(!simulacaoCompartilhada()){pararVisitaDia();return;}horaVisita((+$('#solarHora').value+10)%1440);},300);};
  $('#walkFonte').onchange=()=>{$('#solarNatural').checked=$('#walkFonte').value==='natural';aplicarLuzes();};
  $('#walkCeu').onchange=aplicarLuzes;
  $('#walkRustico').onclick=()=>{E.tetoRustico=!E.tetoRustico;atualizarVisibilidade();aviso(E.tetoRustico?'Estudo rústico social · luminárias de forro ocultas; medição de luz não validada.':'Forro original restaurado.',4500);};
  $('#walkForro').onchange=e=>{if(caminhada?.ativo)return;E.cam.forro=e.target.checked?1:0;E.visao='personalizada';atualizarVisibilidade();refazerRotulos();atualizarUI();};
  $('#walkRebote').onchange=aplicarLuzes;$('#walkSombrasArt').onchange=aplicarLuzes;
  $('#walkExposicao').oninput=()=>{if(medidorFrame.running)medidorFrame.stop();$('#walkExposicaoValor').textContent=Number($('#walkExposicao').value).toFixed(1)+' EV';renderer.toneMappingExposure=Math.pow(2,Number($('#walkExposicao').value));pedir();};
  $('#walkMedidorRef').onchange=agendarMedidor;
  $('#walkMedidor').ontoggle=agendarMedidor;$('#walkMedidorModo').onchange=agendarMedidor;$('#walkMedidorPessoa').onchange=agendarMedidor;
  $('#walkQualidadeLuz').onchange=()=>{medidorFrame.stop();$('#walkFPS').textContent='Em repouso · renderização sob demanda';aplicarLuzes();};
  $('#walkBenchmark').onclick=()=>{if(!simulacaoCompartilhada())return;const precisaCampo=$('#walkQualidadeLuz').value==='cache'&&$('#walkFonte').value!=='natural'&&fontesProjeto().some(l=>l.on);if((gradePendente&&gradePendente!==gradeChave)||(precisaCampo&&(!gradeReferencia||!gradeFull||!gradeChave))){$('#walkFPS').textContent='Campo incompleto · aguarde o resultado ou selecione Integral';return;}const size=renderer.getDrawingBufferSize(new THREE.Vector2());$('#walkBenchmarkInfo').textContent=size.x+' × '+size.y+' px · '+renderer.info.render.triangles.toLocaleString('pt-BR')+' triângulos · '+(medidorFrame.gpuSupported?'timer GPU disponível':'timer GPU não suportado');medidorFrame.start();};
  $('#walkPendente').onchange=e=>trocarPendenteIlha(e.target.value);
  $('#walkTeto').innerHTML=opcoesTeto();atualizarTetoEstudo();$('#walkTeto').onchange=e=>trocarTetoEstudo(e.target.value);$('#walkAcabamentoTeto').onchange=e=>trocarAcabamentoTeto(e.target.value);
  $('#walkData').onchange=()=>{if($('#walkData').value){$('#solarData').value=$('#walkData').value;$('#solarData').dispatchEvent(new Event('input'));}};
  $('#walkNorte').oninput=()=>{$('#solarNorte').value=$('#walkNorte').value;$('#solarNorte').dispatchEvent(new Event('input'));};
  P.problemas = conferir();
  // Modelos alternativos apenas neste estudo; sem modificar JSON da arquitetura.
  for(const v of P.malha.vaos)if(portaAlternativa(v.a.id)){modelosOriginais.set(v.a.id,v.a.modelo);$('#luz'+v.a.id).value=v.a.modelo==='vidro-quadriculado'?'vidro':'original';}
  function atualizarPortasEstudo(){
    for(const v of P.malha.vaos){if(!modelosOriginais.has(v.a.id))continue;v.a.modelo=$('#luz'+v.a.id).value==='vidro'?'vidro-quadriculado':modelosOriginais.get(v.a.id);}
    construirEsquadrias(true);
    const aberto=$('#luzPortas').value==='abertas'?1:0;
    for(const ab of P.aberturas.filter(q=>q.a.tipo==='porta'))for(const ac of ab.g.userData.acoes){ac.v=ac.alvo=aberto;ac.aplicar(aberto);}
    atualizarVisibilidade();sombraSuja=true;pedir();
  }
  luzNatural=criarLuzNatural({fontesProjeto:()=>fontesProjeto(),onDoors:atualizarPortasEstudo,P,raiz,scene:cena,cantos:cantosTerreno,pedir:()=>{sombraSuja=true;pedir();},onClock:aplicarLuzes,ligada:luzLigada,comandar:(id,on)=>alternarLuz(id,on),onOpen:()=>{if(!estudoSolar.ativo)estudoSolar.toggle(); $('#pSolar').hidden=true; E.telhado=false; E.paredes='auto'; focar(null,{vista:'cima'});atualizarPortasEstudo();},onClose:()=>{if(estudoSolar.ativo)$('#pSolar').hidden=false;aplicarLuzes();}});
  $('#lista-materiais').innerHTML = Object.keys(defsMat).map(k => `<option value="${UI.esc(k)}">`).join('');
  redimensionar();
  const [c, v] = location.hash.slice(1).split('/');
  if (v && UI.VISOES[v]) { E.visao = v; E.cam = { ...UI.VISOES[v].cam }; }
  focar(c && P.malha.porId[c] ? c : null, { instantaneo: true });
  $('#carregando').hidden = true;
  if(E.tetoRustico)entrarCaminhada();
  if (Object.keys(P.dados).some(sujo)) aviso('Há alterações locais ainda não publicadas neste aparelho.', 5000);
}
iniciar().catch(e => { console.error(e); $('#carregando').hidden = true; const el = $('#erroFatal'); el.hidden = false; el.querySelector('pre').textContent = e.message; });
Object.assign(window.CASA, { lerPonto, conferir, desfazer, iaConferir, iaAplicar, cena, focar, selecionar, enquadrar, pedir, aposEdicao, camera, controles, renderer });
