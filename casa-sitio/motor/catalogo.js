// Catálogo de peças paramétricas.
// Cada peça é registrada com:
//   rotulo     nome amigável
//   camada     moveis | decoracao | eletrica | iluminacao | hidraulica
//   fixacao    livre (padrão) | parede | teto | pontoPiso
//   ponto      true = a posição nos dados vai até o EIXO da peça (tomadas, pontos)
//   colide     true = entra na conferência de sobreposição e de passagens
//   dimensoes  medidas padrão quando o dado não informa
//   construir  desenha a peça no sistema local (ver montagem.js)
import { num, clamp, semente, naPeca, pontaFinal } from './base.js';
import * as THREE from 'three';

export const TIPOS = {};
const APELIDOS = { ilha: 'bancada', 'guarda-roupa': 'armario', torre: 'estante', balcao: 'bancada', aparador: 'armario', nicho: 'prateleiras' };
const reg = (nome, def) => { TIPOS[nome] = { nome, camada: 'moveis', colide: true, fixacao: 'livre', ...def }; };
export const tipoDe = p => (p && (TIPOS[p.tipo] || TIPOS[APELIDOS[p.tipo]])) || null;
// Material principal da peça (cor do bloco simples na visão geral).
export const materialPrincipal = (p, def) => (def.material ? def.material(p) : p.material || p.corpo || (p.tampo && p.tampo.material) || 'mdf-branco');

const GRAOS = ['#cba76a', '#a77d56', '#e7d7a5', '#8b6947', '#d2c5a9', '#b4553c', '#6f8f5a'];

// ---------- partes reaproveitadas ----------
function cesto(M, x0, x1, y0, h, z0, z1) {
  if (x1 - x0 < 8 || h < 6) return;
  M.cx(x0, x1, y0, y0 + h, z0, z1, 'palha');
  M.cx(x0 + 0.8, x1 - 0.8, y0 + h - 1.6, y0 + h + 0.6, z0 - 0.6, z1 + 0.6, 'madeira-clara', { sombra: false });
}
function potes(M, x0, x1, y, zc, r) {
  let x = x0 + 7;
  while (x < x1 - 7) {
    const raio = 4.6 + r() * 1.4, h = 15 + r() * 8;
    M.cil(x, zc, y, h, raio, 'vidro', { sombra: false, seg: 14 });
    M.cil(x, zc, y + 0.6, h * (0.45 + r() * 0.4), raio * 0.86, GRAOS[Math.floor(r() * GRAOS.length)], { sombra: false, seg: 12 });
    M.cil(x, zc, y + h, 1.8, raio + 0.5, 'madeira-clara', { seg: 14 });
    x += raio * 2 + 5 + r() * 6;
  }
}
function caixasDecor(M, x0, x1, y, z0, z1, r) {
  let x = x0 + 4;
  while (x < x1 - 14) { const w = 12 + r() * 14, h = 10 + r() * 14; M.cx(x, x + w, y, y + h, z0 + 3, z1 - 3, ['palha', 'tecido-cru', 'mdf-cinza', 'madeira-clara'][Math.floor(r() * 4)]); x += w + 3 + r() * 6; }
}

function modulosDe(p, L) {
  const ms = Array.isArray(p.modulos) && p.modulos.length ? p.modulos.map(m => ({ ...m })) : [{ tipo: p.base || 'nicho' }];
  const fixo = ms.reduce((s, m) => s + num(m.largura, 0), 0), livres = ms.filter(m => typeof m.largura !== 'number').length;
  const resto = Math.max(0, L - fixo);
  let x = 0;
  for (const m of ms) { const w = typeof m.largura === 'number' ? m.largura : resto / Math.max(1, livres); m.x0 = x; m.x1 = Math.min(L, x + w); x += w; }
  return ms;
}

// Casco modular: usado em bancadas e armários.
// B = limites do casco; o.semTopo quando um tampo cobre; o.y0mundo = altura do pé da peça ao piso.
// Frente shaker: painel liso recuado visualmente e moldura de quatro réguas.
function molduraShaker(M,x0,x1,y0,y1,z,dir,mat){
  const t=Math.min(4.5,(x1-x0)/4,(y1-y0)/4),a=Math.min(z,z+dir*.65),b=Math.max(z,z+dir*.65);
  if(t<.2)return;
  M.cx(x0,x0+t,y0,y1,a,b,mat);M.cx(x1-t,x1,y0,y1,a,b,mat);
  M.cx(x0+t,x1-t,y0,y0+t,a,b,mat);M.cx(x0+t,x1-t,y1-t,y1,a,b,mat);
}

function corpo(M, p, B, o = {}) {
  const e = num(p.chapa, 1.8), mc = p.corpo || p.material || 'mdf-branco', mf = p.frente || mc, pux = p.puxador || 'barra';
  const alto = (o.y0mundo || 0) > 100, mov = [], gruposMov=[];
  for (const m of modulosDe(p, B.x1 - B.x0)) {
    const tipo = m.tipo || 'nicho';
    if (tipo === 'vazio') continue;
    const a = B.x0 + m.x0, b = B.x0 + m.x1, fechado = tipo === 'portas' || tipo === 'gavetas';
    const original=B; const farmhouse=p.estilo==='farmhouse-shaker';
    if(farmhouse&&tipo==='filete'){M.cx(a,b,B.y0,B.y1,B.z1-2,B.z1,mf);continue;}
    if(farmhouse&&p.rodapeModular&&B.y0===0){M.cx(a,b,0,p.rodapeModular,B.z0,Math.max(B.z0+.1,B.z1-5),mc); B={...B,y0:p.rodapeModular};}
    const zf = fechado ? B.z1 - 1.9 : B.z1, topo = o.semTopo ? B.y1 : B.y1 - e;
    M.cx(a, a + e, B.y0, B.y1, B.z0, zf, mc); M.cx(b - e, b, B.y0, B.y1, B.z0, zf, mc);
    M.cx(a + e, b - e, B.y0, B.y0 + e, B.z0, zf, mc);
    if (!o.semTopo) M.cx(a + e, b - e, B.y1 - e, B.y1, B.z0, zf, mc);
    if (m.fundo ?? (fechado || p.fundo)) M.cx(a + e, b - e, B.y0 + e, topo, B.z0, B.z0 + 0.6, mc);
    const ia = a + e, ib = b - e, iy0 = B.y0 + e;
    let niv = [];
    if (Array.isArray(m.prateleiras)) niv = m.prateleiras.map(v => v - (o.y0mundo || 0));
    else if (typeof m.prateleiras === 'number') for (let i = 1; i <= m.prateleiras; i++) niv.push(iy0 + ((topo - iy0) * i) / (m.prateleiras + 1));
    else if (tipo === 'portas') niv.push((iy0 + topo) / 2);
    niv = niv.filter(y => y > iy0 + 2 && y < topo - 1).sort((u, v) => u - v);
    for (const y of niv) M.cx(ia, ib, y - e, y, B.z0, zf - (fechado ? 1 : 0), mc);
    const nd = typeof m.divisorias === 'number' ? clamp(Math.round(m.divisorias), 0, 30) : 0, col = nd + 1;
    for (let i = 1; i <= nd; i++) { const x = ia + ((ib - ia) * i) / col; M.cx(x - e / 2, x + e / 2, iy0, topo, B.z0, zf, mc); }
    if (m.cestos && !fechado) {
      const bases = [iy0, ...niv], tetos = [...niv.map(y => y - e), topo];
      bases.forEach((y, k) => {
        if (m.cestos === 'baixo' && k > 0) return;
        for (let c = 0; c < col; c++) cesto(M, ia + ((ib - ia) * c) / col + 3, ia + ((ib - ia) * (c + 1)) / col - 3, y, Math.min(22, tetos[k] - y - 8), B.z0 + 8, zf - 5);
      });
    }
    if (tipo === 'portas') {
      const n = num(m.portas, b - a > 60 ? 2 : 1), ya = B.y0 + 0.3, yb = B.y1 - 0.3;
      const folhas = n >= 2 ? [[a, 1, (b - a) / 2 - 0.3], [b, -1, (b - a) / 2 - 0.3]] : [pontaFinal(m.dobradica) ? [b, -1, b - a - 0.4] : [a, 1, b - a - 0.4]];
      for (const [px, dir, comp] of folhas) {
        const s = M.sub(px, 0, zf);
        s.cx(Math.min(dir * 0.2, dir * comp), Math.max(dir * 0.2, dir * comp), ya, yb, 0.1, 1.9, mf);
        if(farmhouse)molduraShaker(s,Math.min(dir*.2,dir*comp),Math.max(dir*.2,dir*comp),ya,yb,1.9,1,mf);
        if (pux !== 'nenhum') { const hx = dir * (comp - 4), hy = alto ? ya + 4 : yb - 16; s.cx(hx - 0.6, hx + 0.6, hy, hy + 12, 1.9, 4.2, farmhouse?'metal-preto':'inox', { sombra: false }); }
        const mover=v=>{s.g.rotation.y=-dir*v*1.75;};if(farmhouse){const act=M.acao('Porta '+(m.uso||'armário'),mover,!!p.aberto);s.g.userData.acaoDireta=act;act.rotuloFechado='Abrir porta · '+(m.uso||'armário');act.rotuloAberto='Fechar porta · '+(m.uso||'armário');}else {mov.push(mover);gruposMov.push(s.g);}
      }
    }
    if (tipo === 'gavetas') {
      const n = clamp(num(m.gavetas, 3), 1, 8), hf = (B.y1 - B.y0) / n;
      for (let k = 0; k < n; k++) {
        const y = B.y0 + k * hf, s = M.sub(0, 0, zf);
        s.cx(a + 0.3, b - 0.3, y + 0.3, y + hf - 0.3, 0.1, 1.9, mf);
        s.cx(ia + 1, ib - 1, y + 2, y + 3, -(zf - B.z0) + 4, 0.1, mc, { sombra: false });
        s.cx(ia + 1, ia + 2.2, y + 3, y + hf - 4, -(zf - B.z0) + 4, 0.1, mc, { sombra: false });
        s.cx(ib - 2.2, ib - 1, y + 3, y + hf - 4, -(zf - B.z0) + 4, 0.1, mc, { sombra: false });
        if(farmhouse)molduraShaker(s,a+.3,b-.3,y+.3,y+hf-.3,1.9,1,mf);
        if (pux !== 'nenhum') s.cx((a + b) / 2 - 7, (a + b) / 2 + 7, y + hf - 6, y + hf - 4.8, 1.9, 4.2, farmhouse?'metal-preto':'inox', { sombra: false });
        const zbase=B.z0,mover=v=>{s.g.position.z=zf+v*Math.min(32,zf-zbase-8)*(.55+.45*(k+1)/n);};if(farmhouse){const act=M.acao('Gaveta '+(k+1)+' '+(m.uso||''),mover,false);s.g.userData.acaoDireta=act;act.rotuloFechado='Abrir gaveta '+(k+1)+' · '+(m.uso||'');act.rotuloAberto='Fechar gaveta '+(k+1)+' · '+(m.uso||'');}else {mov.push(mover);gruposMov.push(s.g);}
      }
    }
    B=original;
  }
  if (mov.length){const a=M.acao('Abrir portas e gavetas', v => mov.forEach(f => f(v)), !!p.aberto);for(const g of gruposMov)g.userData.acaoDireta=a;}
}

// Cuba detalhada de bancada, coordenadas em cm. Ativada exclusivamente por cuba.detalhada.
// Contornos paramétricos: pedras, paredes curvas da cuba, fundo em declive e bica tubular.
function cubaDetalhada(M,L,y0,y1,z0,z1,mat,c){
  const w=c.largura,d=c.profundidade,x=naPeca(c,L,w),cx=x+w/2,za=z0+c.dosFundos,cz=za+d/2,r=c.raioCantos||3.5;
  const re=c.rebaixoItaliano,rw=re.largura,rd=re.profundidade,rx=cx-rw/2,rz=z0+re.dosFundos,ry=y1-re.desnivel,rcz=rz+rd/2,mi=c.material||'inox',t=c.torneira,by=ry-c.fundura;
  // Todos os anéis usam a mesma quantidade e ordem de vértices.
  const loop=(x,z,w,d,r,y)=>{
    r=Math.max(.02,Math.min(r,w/2,d/2));const pts=[];
    for(let k=0;k<4;k++){const a=k*Math.PI/2,sx=k===0||k===3?1:-1,sz=k<2?1:-1;
      for(let n=0;n<=8;n++){const ang=a+n*Math.PI/16;pts.push([x+sx*(w/2-r)+r*Math.cos(ang),y,z+sz*(d/2-r)+r*Math.sin(ang)]);}
    }return pts;
  };
  // Normais voltadas para cima no plano e para dentro nas paredes da cuba.
  function surface(g,rings,material){
    const N=rings[0].length,verts=rings.flat(),idx=[];
    for(let k=0;k<rings.length-1;k++)for(let i=0;i<N;i++){const j=(i+1)%N,a=k*N+i,b=k*N+j,c=(k+1)*N+j,d=(k+1)*N+i;idx.push(a,c,b,a,d,c);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts.flat(),3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(verts.flatMap(p=>[p[0],p[2]]),2));geo.setIndex(idx);geo.computeVertexNormals();geo.userData.descartavel=true;
    const mesh=new THREE.Mesh(geo,g.mat(material));mesh.castShadow=true;mesh.receiveShadow=true;g.g.add(mesh);
  }
  // Pedra sem tampa escondendo o buraco, com rebaixo italiano de estudo.
  M.cx(0,rx,y0,y1,z0,z1,mat);M.cx(rx+rw,L,y0,y1,z0,z1,mat);
  M.cx(rx,rx+rw,y0,y1,z0,rz,mat);M.cx(rx,rx+rw,y0,y1,rz+rd,z1,mat);
  const outer=loop(cx,rcz,rw,rd,.02,ry),rim=loop(cx,cz,w,d,r,ry);
  surface(M,[outer,rim],mat);
  // Fechamento das bordas inferiores do rebaixo: placas sob a faixa de granito.
  M.cx(rx,x,y0,ry-.06,rz,rz+rd,mat);M.cx(x+w,rx+rw,y0,ry-.06,rz,rz+rd,mat);
  M.cx(x,x+w,y0,ry-.06,rz,za,mat);M.cx(x,x+w,y0,ry-.06,za+d,rz+rd,mat);
  // Fino aro inox embutido, sem ressalto grande no granito.
  surface(M,[rim,loop(cx,cz,w-.55,d-.55,r-.15,ry-.10)],mi);
  const bottom=loop(cx,cz,w-5,d-5,r+1,by+.65);
  surface(M,[loop(cx,cz,w-.55,d-.55,r-.15,ry-.10),loop(cx,cz,w-1.4,d-1.4,r,ry-2),loop(cx,cz,w-3.5,d-3.5,r+.7,by+2),bottom],mi);
  const radius=(c.ralo?.diametro||9)/2;
  const drain=bottom.map(([px,_,pz])=>{const a=Math.atan2(pz-cz,px-cx);return [cx+radius*Math.cos(a),by,cz+radius*Math.sin(a)];});
  surface(M,[bottom,drain],mi);
  // Ralo com flange, cesto perfurado e pega central; as perfurações são detalhes visuais.
  M.cil(cx,cz,by-.45,.45,radius,mi,{seg:48});M.cil(cx,cz,by-.02,.12,radius-.65,'#353c40',{seg:40,sombra:false});
  M.cil(cx,cz,by+.1,.18,radius-1,mi,{seg:40,sombra:false});
  for(const [n,rr] of [[12,2.8],[7,1.45]])for(let i=0;i<n;i++){const a=i*2*Math.PI/n;M.cil(cx+rr*Math.cos(a),cz+rr*Math.sin(a),by+.28,.05,.27,'#30363a',{seg:10,sombra:false});}
  M.cil(cx,cz,by+.28,.9,.6,'cromado-torneira',{seg:20});M.cilX(cx-1.1,2.2,by+1.0,cz,.35,'cromado-torneira',{seg:16});
  // Bica nasce no granito horizontal atrás da cuba, nunca na parede.
  if(!t||t===false)return;
  const tx=t.eixoDaEsquerda,tz=z0+t.eixoDosFundos,chrome=t.material||'inox',reach=t.alcance,H=t.altura,R=reach/2,neck=H-R-1.25;
  M.cil(tx,tz,y1,.45,t.diametroBase/2,chrome,{seg:40});
  M.cil(tx,tz,y1+.45,7.8,1.95,chrome,{seg:40});
  M.cil(tx,tz,y1+8.25,.45,1.85,chrome,{seg:40});
  const sp=M.sub(tx,y1,tz),points=[new THREE.Vector3(0,8.2,0),new THREE.Vector3(0,neck-2,0)];
  for(let i=0;i<=24;i++){const a=Math.PI-i*Math.PI/24;points.push(new THREE.Vector3(0,neck+R*Math.sin(a),R+R*Math.cos(a)));}
  points.push(new THREE.Vector3(0,neck-2,reach));
  const path=new THREE.CatmullRomCurve3(points),geo=new THREE.TubeGeometry(path,80,1.05,18,false);geo.userData.descartavel=true;
  const pipe=new THREE.Mesh(geo,sp.mat(chrome));pipe.castShadow=true;pipe.receiveShadow=true;sp.g.add(pipe);
  sp.cil(0,reach,neck-3.3,1.5,1.14,chrome,{seg:32});sp.cil(0,reach,neck-3.45,.16,.83,'#434b50',{seg:24,sombra:false});
  // Cartucho lateral e manípulo monocomando, abre e fecha visualmente.
  M.cilX(tx+1.3,2.5,y1+5.2,tz,1.55,chrome,{seg:32});
  const lever=M.sub(tx+3.8,y1+5.2,tz);lever.cilX(-.1,1.05,0,0,1.4,chrome,{seg:28});lever.cil(.6,0,0,7,.55,chrome,{seg:20});lever.esfera(.6,7,0,.55,chrome);
  const jet=sp.sub(0,0,reach);jet.cil(0,0,by-y1+.6,neck-3.5-(by-y1+.6),.32,'agua-ilustrativa',{seg:12,sombra:false});
  const action=(rot,off,on,fn)=>{const a=M.acao(rot,fn,false);a.rotuloFechado=off;a.rotuloAberto=on;return a;};
  lever.g.userData.acaoDireta=action('Torneira — vazão','Abrir torneira','Fechar torneira',v=>{lever.g.rotation.z=-v*.65;jet.g.visible=v>.08;jet.g.scale.x=jet.g.scale.z=Math.max(.12,v);});
  sp.g.userData.acaoDireta=action('Torneira — giro','Girar bica 30°','Centralizar bica',v=>{sp.g.rotation.y=v*(t.giroGraus||30)*Math.PI/180;});
}

// Tampo com recorte de cuba.
function tampo(M, L, y0, y1, z0, z1, mat, cuba) {
  if(cuba?.detalhada){cubaDetalhada(M,L,y0,y1,z0,z1,mat,cuba);return;}
  if (!cuba) { M.cx(0, L, y0, y1, z0, z1, mat); return; }
  const w = num(cuba.largura, 50), d = num(cuba.profundidade, 40), x = clamp(naPeca(cuba, L, w), 2, L - w - 2), za = z0 + Math.max(6, (z1 - z0 - d) / 2 + 2), zb = za + d;
  M.cx(0, x, y0, y1, z0, z1, mat); M.cx(x + w, L, y0, y1, z0, z1, mat); M.cx(x, x + w, y0, y1, z0, za, mat); M.cx(x, x + w, y0, y1, zb, z1, mat);
  const f = num(cuba.fundura, 18), mi = cuba.material || 'inox', yb = y1 - f;
  M.cx(x, x + w, yb - 0.6, yb, za, zb, mi); M.cx(x, x + 0.6, yb, y1 - 0.2, za, zb, mi); M.cx(x + w - 0.6, x + w, yb, y1 - 0.2, za, zb, mi);
  M.cx(x, x + w, yb, y1 - 0.2, za, za + 0.6, mi); M.cx(x, x + w, yb, y1 - 0.2, zb - 0.6, zb, mi);
  M.cil(x + w / 2, (za + zb) / 2, yb, 0.4, 2.2, 'metal-preto', { seg: 12, sombra: false });
  if (cuba.torneira !== false) { const tx = x + w / 2, tz = za - 3.2; M.cil(tx, tz, y1, 24, 1.2, 'inox', { seg: 10 }); M.cx(tx - 1, tx + 1, y1 + 22, y1 + 24, tz, tz + 15, 'inox'); M.cil(tx, tz + 14, y1 + 19.5, 2.6, 1, 'inox', { seg: 10 }); }
}

// Comparação de forno sob cooktop: uma alternativa visível por vez.
// Só habilitada pelo campo fornoEstudo; medidas de referência nos dados.
// Efeitos ilustrativos de funcionamento, sem cálculo de energia, calor ou vazão.
function estadoVisual(M,rotulo,off,on,x0,x1,y0,y1,z0,z1,cor='#74d5f0'){
 const g=M.sub();g.cx(x0,x1,y0,y1,z0,z1,cor,{sombra:false});
 const a=M.acao(rotulo,v=>{g.g.visible=v>.5;},false);a.rotuloFechado=off;a.rotuloAberto=on;return a;
}
function jatoSimulado(M,rotulo,x,z,y0,y1,r=.35,n=1){
 const g=M.sub();for(let i=0;i<n;i++){const a=i*2.39996,d=n===1?0:Math.sqrt(i/n)*6;g.cil(x+Math.cos(a)*d,z+Math.sin(a)*d,y0,y1-y0,r,'agua-ilustrativa',{seg:8,sombra:false});}
 const a=M.acao(rotulo,v=>{g.g.visible=v>.08;g.g.scale.x=1;},false);a.rotuloFechado='Ligar '+rotulo;a.rotuloAberto='Desligar '+rotulo;
}

function fornoComparativo(M,p,{L,P,A,y0},esp,rec){
  const f=p.fornoEstudo,center=f.eixoLocal,m0=f.modulo.inicio,m1=m0+f.modulo.largura,e=1.8,mc=p.corpo||'mdf-branco',mf=p.frente||mc;
  // Módulos laterais preservam o acabamento da bancada. Vão central sem portas sobre o forno.
  if(!f.semMarcenaria) corpo(M,{...p,modulos:p.estilo==='farmhouse-shaker'?p.modulos:[{tipo:'portas',largura:m0,portas:1},{tipo:'vazio',largura:m1-m0},{tipo:'portas',largura:L-m1,portas:2}]},{x0:0,x1:L,y0:0,y1:A-esp,z0:0,z1:P-rec},{semTopo:true,y0mundo:y0});
  const entries=[];
  for(const model of f.modelos){
    const g=M.sub(),w=model.largura,h=model.altura,b=model.base,d=model.profundidade,x0=center-w/2,x1=center+w/2,top=b+h,door=model.projecaoPorta,hinge=b+2,doorTop=hinge+door,front=P,back=Math.max(0,P-d+3),inside0=x0+4,inside1=x1-4;
    // Painéis de preenchimento da reserva central. Não são desenho executivo.
    if(!f.semMarcenaria){g.cx(m0,x0-1,0,A-esp,0,P-1,mc);g.cx(x1+1,m1,0,A-esp,0,P-1,mc);
    g.cx(x0-1,x1+1,0,b-2,0,P-1,mf);g.cx(x0-1,x1+1,top+1,A-esp,0,P-1,mf);}
    // Apoio ilustrativo com canal traseiro aberto; cavidade esmaltada, sem bloco sólido.
    if(!f.semMarcenaria)g.cx(x0-1,x1+1,b-2,b,Math.max(4.5,back),P-2,mc);
    g.cx(x0,x1,b,b+3,back,front-1,'#27282a');g.cx(x0,x1,doorTop-1,top,back,front-1,'#242526');
    g.cx(x0,inside0,b+3,doorTop,back,front-1,'#343638');g.cx(inside1,x1,b+3,doorTop,back,front-1,'#343638');
    g.cx(inside0,inside1,b+3,doorTop,back,back+2,'#353739');
    // Painel fixo, comandos, visor e saídas de ventilação ilustrativas.
    g.cx(x0,x1,doorTop+0.2,top,front-1,front+0.8,'eletro-inox');
    g.cilZ(x0+10,(doorTop+top)/2,front+0.8,1.3,2.2,'metal-preto',{seg:20,sombra:false});
    g.cilZ(x1-10,(doorTop+top)/2,front+0.8,1.3,2.2,'metal-preto',{seg:20,sombra:false});
    g.cx(center-7,center+7,(doorTop+top)/2-2,(doorTop+top)/2+2,front+0.8,front+1.2,'#151c20',{sombra:false});
    for(let i=0;i<7;i++)g.cx(center-17+i*5,center-14+i*5,top-2,top-1.2,front+0.8,front+1.1,'metal-preto',{sombra:false});
    // Ventilador traseiro apenas como referência de opção com convecção.
    g.cilZ(center,b+(doorTop-b)*.55,back+2,0.8,7,'metal-preto',{seg:24,sombra:false});
    for(let i=0;i<4;i++){const blade=g.sub(center,b+(doorTop-b)*.55,back+3);blade.g.rotation.z=i*Math.PI/2;blade.cx(-1,1,0,5.4,0,.6,'inox',{sombra:false});}
    const yy=b+6,hh=Math.max(6,doorTop-b-12),levels=model.gradeNiveis||4;
    for(let i=0;i<levels;i++){let y=yy+i*hh/Math.max(1,levels-1);g.cx(inside0,inside0+1,y,y+.7,back+3,front-4,'inox',{sombra:false});g.cx(inside1-1,inside1,y,y+.7,back+3,front-4,'inox',{sombra:false});}
    const rack=g.sub(0,yy+hh/3,0);
    for(let i=0;i<=10;i++){const x=inside0+1+i*(inside1-inside0-2)/10;rack.cx(x-.18,x+.18,0,.35,back+4,front-3,'inox',{sombra:false});}
    rack.cx(inside0,inside1,0,.55,front-4,front-3,'inox',{sombra:false});rack.cx(inside0,inside1,0,.55,back+4,back+5,'inox',{sombra:false});
    // Porta com eixo horizontal INFERIOR: +90 graus leva o topo para fora (+z).
    const leaf=g.sub(x0,hinge,front);
    leaf.cx(0,w,0,door,0,2,'#202326');
    leaf.cx(3,w-3,3,door-5,2,2.35,'#11191f',{sombra:false});
    leaf.cx(2,w-2,door-3,door-.5,2.4,4.8,'eletro-inox',{sombra:false});
    leaf.cx(3,w-3,3,door-5,-.45,0,'#333a3d',{sombra:false});
    // Contorno no piso do alcance nominal (não confundir com área de trabalho).
    const guide=g.sub(),color=model.id==='A'?'#32a477':'#d98436',zEnd=front+door;
    guide.cx(x0,x1,.5,1,front,front+.65,color,{sombra:false});guide.cx(x0,x1,.5,1,zEnd-.65,zEnd,color,{sombra:false});
    guide.cx(x0,x0+.65,.5,1,front,zEnd,color,{sombra:false});guide.cx(x1-.65,x1,.5,1,front,zEnd,color,{sombra:false});
    const led=g.sub();led.cx(center-6,center+6,(doorTop+top)/2-1.3,(doorTop+top)/2+1.3,front+1.2,front+1.4,'#f9a84e',{sombra:false});
    const acabamento=g.sub();if(p.marcenariaEstudo?.modo==='d'){const frente=P-(p.marcenariaEstudo.avançoFrontal||2),lim=A-esp-.3,lo=top+4,hi=lim-4;
    // Painel decorativo destacável, sem fundo, com folgas abertas superior/inferior. Não é ventilação homologada nem peça para fabricação.
    if(hi>lo+1){acabamento.cx(x0+.5,x1-.5,lo,hi,frente-1.9,frente,mf);if(p.estilo==='farmhouse-shaker')molduraShaker(acabamento,x0+.5,x1-.5,lo,hi,frente,1,mf);}
    if(b>4)acabamento.cx(x0+.5,x1-.5,2,b-2,frente-1.9,frente,mf);}
    entries.push({g,leaf,rack,guide,model,led,acabamento});
  }
  let which=0,open=0,slide=0,mark=0,power=0,semAcabamento=0;
  function render(){for(let i=0;i<entries.length;i++){const e=entries[i];e.g.g.visible=i===which;e.leaf.g.rotation.x=open*(e.model.anguloPorta||90)*Math.PI/180;e.rack.g.position.z=slide*e.model.cursoGrade*Math.max(0,Math.min(1,(open-.75)*4));e.guide.g.visible=mark>.5;e.led.g.visible=power>.5;e.acabamento.g.visible=semAcabamento<.5;}}
  function control(rotulo,off,on,fn){const a=M.acao(rotulo,v=>{fn(v);render();},false);a.rotuloFechado=off;a.rotuloAberto=on;return a;}
  control('Modelo A/B','Trocar para grande (B)','Voltar ao compacto (A)',v=>{which=v>=.5?1:0;});
  const portaAc=control('Porta do forno','Abrir porta do forno','Fechar porta do forno',v=>{open=v;});for(const e of entries)e.leaf.g.userData.acaoDireta=portaAc;
  const gradeAc=control('Grade do forno','Puxar grade (porta aberta)','Recolher grade',v=>{slide=v;});for(const e of entries)e.rack.g.userData.acaoDireta=gradeAc;
  control('Projeção da porta','Mostrar alcance no piso','Ocultar alcance no piso',v=>{mark=v;});
  control('Forno — funcionamento simulado','Ligar forno (simulação)','Desligar forno',v=>{power=v;});
  if(p.marcenariaEstudo?.modo==='d')control('Acabamento frontal · estudo','Retirar acabamento visual (ver reserva)','Mostrar acabamento visual',v=>{semAcabamento=v;});
}

// Lava-louças genérica em vão livre da bancada. Nenhum corte real da alvenaria.
function lavaLoucasDetalhada(M,p,L,P,A){
  const f=p.lavaLoucas,x=f.daEsquerda,w=f.largura,h=f.altura,front=f.frenteDosFundos,back=front-f.profundidade,hinge=14,door=f.porta.projecaoNominal,top=hinge+door,inner0=x+3,inner1=x+w-3,mid=x+w/2;
  const g=M.sub(),inox='eletro-inox',wire='inox',dark='#3c4246';
  g.cx(x,x+2,0,h,back,front-1,inox);g.cx(x+w-2,x+w,0,h,back,front-1,inox);
  g.cx(x+2,x+w-2,0,h,back,back+2,inox);g.cx(x+2,x+w-2,h-3,h,back,front-1,inox);
  g.cx(x+2,x+w-2,0,hinge,back,front-1,dark);g.cx(x+2,x+w-2,top,h,back,front-1,inox);
  g.cx(x,x+w,top,h,front-1,front+.5,inox);
  g.cx(mid-13,mid+13,h-7,h-3,front+.5,front+.8,'#20292d',{sombra:false});
  for(let i=0;i<6;i++)g.cilZ(x+5+i*9,h-9,front+.5,.3,.65,'#51595e',{seg:12,sombra:false});
  g.cx(inner0,inner1,hinge,hinge+1.5,back+2,front-2,wire);
  g.cil(mid,back+f.profundidade/2,hinge+1.5,.45,4.5,'metal-preto',{seg:28});
  g.cx(mid-19,mid+19,hinge+2,hinge+3,back+f.profundidade/2-1.5,back+f.profundidade/2+1.5,dark);
  const leaf=g.sub(x,hinge,front);
  leaf.cx(0,w,0,door,-1.2,0,inox);leaf.cx(1,w-1,1,door-1,-2,-1.2,wire);
  leaf.cx(5,w-5,door-5,door-3,0,1.8,'metal-preto');
  leaf.cx(w*.63,w*.88,door*.65,door*.85,-3,-2,'#626b70');
  leaf.cx(w*.65,w*.86,door*.68,door*.8,-3.4,-3,'#b5babd');
  const baskets=[];
  for(const y of [hinge+7,hinge+32]){
    const rack=g.sub(0,y,0),zA=back+5,zB=front-5;
    // Rails and wire basket base.
    g.cx(inner0-.6,inner0,y,y+1.2,zA,zB,wire);g.cx(inner1,inner1+.6,y,y+1.2,zA,zB,wire);
    for(let i=0;i<=12;i++){let xx=inner0+1+i*(inner1-inner0-2)/12;rack.cx(xx-.15,xx+.15,0,.3,zA,zB,wire);}
    for(let i=0;i<=9;i++){let zz=zA+i*(zB-zA)/9;rack.cx(inner0+1,inner1-1,0,.35,zz-.15,zz+.15,wire);}
    for(const xx of [inner0+1,inner1-1]){rack.cx(xx-.3,xx+.3,0,10,zA,zA+.6,wire);rack.cx(xx-.3,xx+.3,0,10,zB-.6,zB,wire);rack.cx(xx-.3,xx+.3,9.5,10,zA,zB,wire);}
    for(let i=0;i<9;i++){let xx=inner0+4+i*5.3;for(const zz of [zA+14,zA+27])rack.cx(xx-.22,xx+.22,.3,8,zz,zz+.44,wire);}
    rack.cx(inner0+1,inner1-1,8,9,zB-.6,zB,wire);rack.cx(inner0+1,inner1-1,8,9,zA,zA+.6,wire);
    rack.cx(mid-6,mid+6,8,10,zB-.4,zB+.6,dark);baskets.push(rack);
  }
  const guide=M.sub(),zEnd=front+door;
  guide.cx(x,x+w,.25,.65,front,front+.5,'#32a477',{sombra:false});guide.cx(x,x+w,.25,.65,zEnd-.5,zEnd,'#32a477',{sombra:false});
  guide.cx(x,x+.5,.25,.65,front,zEnd,'#32a477',{sombra:false});guide.cx(x+w-.5,x+w,.25,.65,front,zEnd,'#32a477',{sombra:false});
  // Visualização técnica: contorno no plano da alvenaria, não cavidade nem cota de instalação.
  const niche=M.sub(),n=f.nichoAlvenaria,nx=n.eixoDaEsquerda-n.largura/2,ny=15,nh=n.altura,nw=n.largura,mc='#d08c38';
  niche.cx(nx,nx+nw,ny,ny+.8,.15,.8,mc,{sombra:false});niche.cx(nx,nx+nw,ny+nh-.8,ny+nh,.15,.8,mc,{sombra:false});
  niche.cx(nx,nx+.8,ny,ny+nh,.15,.8,mc,{sombra:false});niche.cx(nx+nw-.8,nx+nw,ny,ny+nh,.15,.8,mc,{sombra:false});
  let open=0,slides=[0,0],mark=0,inspect=0;
  const render=()=>{g.g.visible=inspect<.5;niche.g.visible=inspect>=.5;guide.g.visible=mark>.5&&inspect<.5;leaf.g.rotation.x=open*Math.PI/2;baskets.forEach((b,i)=>b.g.position.z=slides[i]*Math.max(0,Math.min(1,(open-.8)*5))*43);};
  const control=(name,off,on,fn)=>{const a=M.acao(name,v=>{fn(v);render();},false);a.rotuloFechado=off;a.rotuloAberto=on;return a;};
  leaf.g.userData.acaoDireta=control('Lava-louças — porta','Abrir lava-louças','Fechar lava-louças',v=>open=v);
  baskets[0].g.userData.acaoDireta=control('Lava-louças — cesto inferior','Puxar cesto inferior (porta aberta)','Recolher cesto inferior',v=>slides[0]=v);
  baskets[1].g.userData.acaoDireta=control('Lava-louças — cesto superior','Puxar cesto superior (porta aberta)','Recolher cesto superior',v=>slides[1]=v);
  control('Lava-louças — projeção','Mostrar alcance da porta','Ocultar alcance da porta',v=>mark=v);
  control('Lava-louças — reserva técnica','Inspecionar nicho na alvenaria','Voltar à lava-louças',v=>inspect=v);
  estadoVisual(g,'Lava-louças — ciclo simulado','Iniciar ciclo (simulação)','Parar ciclo',mid-11,mid+11,h-6.4,h-3.6,front+.8,front+1,'#79d4b0');
}

// V113: módulos independentes sobre base de alvenaria, sem invadir reservas técnicas.
function marcenariaBancada113(M,p,L,P,A,esp,y0){
 const f=p.marcenariaEstudo;if(!f)return;const z1=P-f.avançoFrontal,z0=z1-f.profundidade,h=f.baseAltura;
 // V119: canto cego, somente fechamento frontal de estudo, sem casco fixo ou apoio estrutural.
 if(f.modo==='d'&&f.canto119){const c=f.canto119,ini=Math.max(0,c.inicio),fim=Math.min(L,c.fim),mf=p.frente||'mdf-branco';if(fim>ini){M.cx(ini,fim,h,A-esp,z1-1.9,z1,mf);M.cx(ini,fim,0,h,z0,Math.max(z0+.1,z1-f.recuoPes),'porcelanato-bege');}if(c.retorno>0&&fim>ini){M.cx(ini,Math.min(fim,ini+1.9),h,A-esp,z1,Math.min(P,z1+c.retorno),mf);}}
 let x=0;for(const m of f.modulos){const end=Math.min(L,x+m.largura);
 if(m.tipo==='tecnico-porta'&&end>x){
  // V117: frente móvel de inspeção, não um casco ou apoio do forno. Sem base, fundo, prateleira ou divisória térmica simulada.
  const esquerda=m.uso.includes('esquerdo'),dir=esquerda?1:-1,eixo=esquerda?x:end,w=end-x,ya=h+.3,yb=A-esp-.3,g=M.sub(eixo,0,z1-1.9),a=Math.min(dir*.5,dir*(w-.5)),b=Math.max(dir*.5,dir*(w-.5)),mf=p.frente||'mdf-branco';
  // Frentes de inspeção inteiriças no estudo visual; não definem fechamento técnico real.
  const corte=yb;g.cx(a,b,ya,corte,0,1.9,mf);if(p.estilo==='farmhouse-shaker')molduraShaker(g,a,b,ya,corte,1.9,1,mf);
  const hx=dir*(w-4);g.cx(hx-.6,hx+.6,corte-16,corte-4,1.9,4.2,'metal-preto',{sombra:false});
  const ac=M.acao(m.uso,v=>{g.g.rotation.y=-dir*v*1.75;},false);ac.rotuloFechado='Abrir acesso técnico '+(esquerda?'esquerdo':'direito');ac.rotuloAberto='Fechar acesso técnico '+(esquerda?'esquerdo':'direito');g.g.userData.acaoDireta=ac;
 }else if(m.tipo!=='vazio'&&end>x){M.cx(x,end,0,h,z0,Math.max(z0+.1,z1-f.recuoPes),'porcelanato-bege');corpo(M,{...p,rodapeModular:0,modulos:[{...m,largura:end-x}]},{x0:x,x1:end,y0:h,y1:A-esp,z0,z1},{semTopo:false,y0mundo:y0});}x+=m.largura;}
}

// ---------- MÓVEIS ----------
reg('caixa', { rotulo: 'Caixa (peça genérica)', construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 0, P, p.material || 'mdf-branco'); } });
reg('objeto', { rotulo: 'Objeto decorativo', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 20, profundidade: 20, altura: 20 }),
  construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 0, P, p.material || 'mdf-cinza'); } });

reg('bancada', { rotulo: 'Bancada / ilha', dimensoes: () => ({ largura: 120, profundidade: 60, altura: 90 }),
  material: p => (p.tampo && p.tampo.material) || 'granito-cinza',
  construir(M, p, { L, P, A, y0 }) {
    const t = p.tampo || {}, esp = num(t.espessura, 3), mt = t.material || 'granito-cinza', r = num(p.rodape, 0), rec = num(p.recuo, 0);
    tampo(M, L, A - esp, A, 0, P, mt, p.cuba);
    if (p.cooktop) { const w = num(p.cooktop.largura, 60), d = num(p.cooktop.profundidade, 45), x = naPeca(p.cooktop, L, w), z = (P - d) / 2 + 1; M.cx(x, x + w, A, A + 0.8, z, z + d, 'vidro-escuro', { sombra: false });
      const n = num(p.cooktop.bocas, 4); for (let i = 0; i < n; i++) { const bx = x + w * (n > 4 && i === 4 ? 0.5 : i % 2 ? 0.74 : 0.26), bz = z + d * (n > 4 && i === 4 ? 0.5 : i < 2 ? 0.28 : 0.72); M.cil(bx, bz, A + 0.8, 1.2, i === 4 ? 6.5 : 4.8, 'metal-preto', { seg: 16, sombra: false }); const flame=M.sub();const rr=i===4?5.7:4;for(let k=0;k<12;k++){const a=k*Math.PI/6;flame.cil(bx+rr*Math.cos(a),bz+rr*Math.sin(a),A+2,1.8,.65,'#54a8ff',{seg:8,rTopo:.12,sombra:false});}const ac=M.acao('Cooktop — boca '+(i+1),v=>{flame.g.visible=v>.5;},false);ac.rotuloFechado='Acender boca '+(i+1)+' (simulação)';ac.rotuloAberto='Apagar boca '+(i+1); } }
    if (num(p.frontao, 0) > 0) M.cx(0, L, A, A + p.frontao, 0, 2, mt);
    if (r > 0 && !p.semMarcenaria && !p.fornoEstudo?.semMarcenaria) M.cx(0, L, 0, r, 0, P - rec - 5, p.corRodape || 'mdf-preto');
    if(p.marcenariaEstudo)marcenariaBancada113(M,p,L,P,A,esp,y0);
    if (p.fornoEstudo?.modelos?.length===2) fornoComparativo(M,p,{L,P,A,y0},esp,rec);
    else if(p.lavaLoucas){if(!p.semMarcenaria)corpo(M,p,{x0:0,x1:L,y0:r,y1:A-esp,z0:0,z1:P-rec},{semTopo:true,y0mundo:y0});lavaLoucasDetalhada(M,p,L,P,A);}
    else if(p.semMarcenaria){} 
    else if (p.base !== 'aberta') corpo(M, p, { x0: 0, x1: L, y0: r, y1: A - esp, z0: 0, z1: P - rec }, { semTopo: true, y0mundo: y0 });
    else for (const [x, z] of [[3, 3], [L - 9, 3], [3, P - 9], [L - 9, P - 9]]) M.cx(x, x + 6, 0, A - esp, z, z + 6, p.corpo || 'madeira-clara');
  } });

// Ilha de gravação: simulação de volume, marcenaria e equipamentos; não é detalhamento de ventilação.
// Ilha de gravação: modelo de marcenaria ilustrativo, em cm.
// Fischer Infinity Touch Grill 25L: dimensões oficiais 59,5 x 39 x 38,2;
// nicho de instalação e chaminé segundo manual 40737 rev00.
// ATENÇÃO: duto/grelha no tampo da ILHA são hipótese NÃO HOMOLOGADA.
// Não executar corte na pedra ou fechar nicho sem aprovação da Fischer e da marmoraria.
reg('ilha-gravacao', { rotulo: 'Ilha de gravação · MDF e Fischer 25L', dimensoes: () => ({ largura: 180, profundidade: 100, altura: 90 }),
  material: p => (p.tampo && p.tampo.material) || 'granito-branco-itaunas',
  construir(M, p, { L, P, A }) {
    const e = 1.8, esp = num(p.tampo && p.tampo.espessura, 2);
    const granito = (p.tampo && p.tampo.material) || 'granito-branco-itaunas';
    const joelho = num(p.recuo, 30), caixa = P - joelho;
    const xMicro0 = 5, xMicro1 = 66.5, divisor = 70;
    // Estrutura integral: painéis nas laterais até o piso e por TODA profundidade.
    // Lateral esquerda íntegra até o chão, exceto abertura técnica alta para a grelha proposta.
    // Abertura em y=62..74, z=18..48; preserva bordas e travessas contínuas.
    M.cx(0, e, 0, 62, 0, P, 'mdf-branco');
    M.cx(0, e, 74, A - esp, 0, P, 'mdf-branco');
    M.cx(0, e, 62, 74, 0, 18, 'mdf-branco');
    M.cx(0, e, 62, 74, 48, P, 'mdf-branco');
    M.cx(L-e, L, 0, A - esp, 0, P, 'mdf-branco');
    M.cx(e, L-e, 0, 2.5, 0, caixa, 'mdf-branco');
    // Fundo recuado para vão das pernas das três banquetas.
    M.cx(e, L-e, 2.5, A - esp, caixa-e, caixa, 'mdf-branco');
    // Divisória alta entre eletrodoméstico e armário de portas.
    M.cx(divisor, divisor+e, 2.5, A - esp, 0, caixa, 'mdf-branco');
    // Suporte nivelado do micro, base inferior independente, ajustável na execução.
    const suporteY = 37;
    M.cx(e, divisor, suporteY-2.5, suporteY, 0, 48, 'mdf-branco');
    // Porta de abrir sob o micro (sem trilhos de correr).
    const inferior = M.sub(3.4, 0, -0.8);
    inferior.cx(0, divisor-6.5, 4.5, suporteY-4, -1.5, 0.6, 'mdf-branco');
    inferior.cx(divisor-13, divisor-11, 14, 27, -2.3, -1.5, p.estilo==='farmhouse-shaker'?'metal-preto':'madeira-mel', {sombra:false});
    if(p.estilo==='farmhouse-shaker')molduraShaker(inferior,0,divisor-6.5,4.5,suporteY-4,-1.5,-1,'mdf-branco');
    inferior.g.userData.acaoDireta=M.acao('Abrir armário sob o Fischer', v => { inferior.g.rotation.y = v*1.6; }, !!p.aberto);
    // Duas portas amplas no módulo direito: 2 dobradiças independentes.
    const dx0=divisor+3, dx1=L-e-1.5, meia=(dx0+dx1)/2;
    const d1=M.sub(dx0,0,-0.8), d2=M.sub(dx1,0,-0.8);
    d1.cx(0,meia-dx0-0.6,4.5,A-esp-2,-1.5,0.6,'mdf-branco');
    d2.cx(meia-dx1+0.6,0,4.5,A-esp-2,-1.5,0.6,'mdf-branco');
    d1.cx(meia-dx0-6,meia-dx0-4,38,52,-2.3,-1.5,'madeira-mel',{sombra:false});
    d2.cx(meia-dx1+4,meia-dx1+6,38,52,-2.3,-1.5,'madeira-mel',{sombra:false});
    if(p.estilo==='farmhouse-shaker'){molduraShaker(d1,0,meia-dx0-.6,4.5,A-esp-2,-1.5,-1,'mdf-branco');molduraShaker(d2,meia-dx1+.6,0,4.5,A-esp-2,-1.5,-1,'mdf-branco');}
    d1.g.userData.acaoDireta=M.acao('Abrir porta direita 1',v=>{d1.g.rotation.y=v*1.6;},false);
    d2.g.userData.acaoDireta=M.acao('Abrir porta direita 2',v=>{d2.g.rotation.y=-v*1.6;},false);
    // Prateleira interna do armário direito.
    M.cx(divisor+e+1,L-e-1,41,42.8,5,caixa-5,'mdf-branco');
    // Fischer 25L — painel e cavidade volumétrica acima do armário inferior.
    const frontY=39, wFace=59.5, hFace=39, xFace=xMicro0;
    M.cx(xMicro0-1,xMicro1+1,frontY-1.5,frontY+hFace+1,4,5.2,'mdf-branco');
    M.cx(xFace,xFace+wFace,frontY,frontY+hFace,-1.5,1.2,'#101114');
    M.cx(xFace+3,xFace+wFace-3,frontY+5,frontY+30,-1.8,-1.3,'#24282c',{sombra:false});
    M.cx(xFace+6,xFace+wFace-6,frontY+31.5,frontY+33.7,-3.1,-1.8,'inox',{sombra:false});
    M.cx(xFace+26,xFace+37,frontY+35.4,frontY+37.2,-2.4,-1.2,'#2d85b7',{sombra:false});
    // Porta ilustrativa Fischer: dobradiça HORIZONTAL inferior, abre para fora e para baixo.
    // Eixo local X no rodapé da porta; ângulo negativo conduz a borda superior ao exterior (z<0).
    const portaMicro=M.sub(xFace+1.8,frontY+3.5,-2.8);
    portaMicro.cx(0,wFace-3.6,0,28,-1.2,0.9,'vidro-escuro',{sombra:false});
    portaMicro.cx(5,wFace-8,25.8,27.5,-1.8,-1.1,'inox',{sombra:false});
    portaMicro.g.userData.acaoDireta=M.acao('Abrir porta do micro-ondas para baixo (ilustrativo)',v=>{portaMicro.g.rotation.x=-v*1.48;},false);
    estadoVisual(M,'Micro-ondas — funcionamento simulado','Ligar micro-ondas (simulação)','Desligar micro-ondas',xFace+26,xFace+37,frontY+35.4,frontY+37.2,-2.6,-2.4,'#b1f0ff');
    // Volume interno do micro: exato apenas em caixa externa, não instalação definitiva.
    M.cx(xFace+3,xFace+55,frontY+1,frontY+35,4,42,'#3b4149',{sombra:false});
    // Alternativa de ventilação LATERAL ESQUERDA: caminho conceitual, ainda NÃO homologado.
    // Tampo inteiriço sem abertura. Conduto indica desvio do ar pela caixa técnica;
    // a viabilidade termo-fluidodinâmica e as cotas do duto dependem do fabricante.
    const duto=M.sub(0,0,0);
    duto.cx(9,61,62,74,44,56,'#67bfd3',{sombra:false});
    duto.cx(2,10,62,74,18,48,'#67bfd3',{sombra:false});
    duto.cx(3,10,62,74,40,49,'#67bfd3',{sombra:false});
    duto.g.visible=false;
    M.acao('Mostrar caminho lateral de ventilação proposto',v=>{duto.g.visible=v>0.5;},false);
    // Grelha fixa na LATERAL ESQUERDA, não no granito.
    // Face lisa do MDF com recorte técnico previsto de 30 x 12 cm (hipotético).
    M.cx(-0.8,0,62,74,18,48,'metal-preto',{sombra:false});
    for(let z=20;z<47;z+=3.4) M.cx(-1.2,-0.7,63,73,z,z+1,'inox',{sombra:false});
    // Tampo Branco Itaúnas CONTÍNUO, sem frestas e sem recortes de exaustão.
    M.cx(0,L,A-esp,A,0,P,granito);
    // Revisão 11: torre no tampo à direita do Fischer, na MESMA zona técnica.
    // x=79 cm da borda esquerda, z=12 cm da borda voltada à cozinha.
    // Posição do centro: x≈83,25 cm; reservar corte/ferragem conforme modelo adquirido.
    // O Fischer tem alimentação independente. Conferir folgas, dobradiças, fiação
    // e possível interferência do nicho/duto antes de executar marcenaria.
    const torre=M.sub(79,A-esp,12);
    torre.cx(0,8.5,0,2,0,8.5,'metal-preto');
    torre.cx(1,7.5,2,18,1,7.5,'metal-preto');
    for(const y of [5,10.5,16]) torre.cx(2,6.5,y-1,y+1,0.3,1,'placa-branca',{sombra:false});
    // Revisão 12: tampa camuflada em Branco Itaúnas. Fechada, cobre o vão da torre
    // e acompanha visualmente o granito; aberta, oculta a tampa e exibe tomadas.
    // O modelo real exige mecanismo próprio, tampa em pedra e recorte dimensionados
    // pelo fabricante e marmoraria; não é uma tampa estrutural especificada.
    const tampa=M.sub(79,A-0.3,12);
    tampa.cx(-0.4,8.9,0,0.3,-0.4,8.9,granito,{sombra:false});
    M.acao('Abrir torre camuflada em Itaúnas (ilustrativa)',v=>{
      torre.g.position.y=A-esp-(1-v)*16;
      tampa.g.visible=v<0.5;
    },false);
  }
});

// Módulo suspenso: micro-ondas na parte superior da parede esquerda e armário com porta de ABRIR.
// Nicho e exaustão são apenas mockup; compatibilizar o produto Fischer antes da fabricação.
reg('modulo-alto-fischer', { rotulo: 'Armário alto com Fischer Infinity 25L', fixacao: 'parede',
  dimensoes: () => ({ largura: 140, profundidade: 55, altura: 76, doPiso: 145 }),
  material: () => 'mdf-branco',
  construir(M, p, { L, P, A }) {
    const e = 2, wMicro = 66;
    M.cx(0, e, 0, A, 0, P, 'mdf-branco');
    M.cx(L - e, L, 0, A, 0, P, 'mdf-branco');
    M.cx(0, L, 0, e, 0, P, 'mdf-branco');
    M.cx(0, L, A - e, A, 0, P, 'mdf-branco');
    M.cx(0, L, 0, A, 0, e, 'mdf-branco');
    M.cx(wMicro, wMicro + e, 0, A, 0, P, 'mdf-branco');
    // Micro em nicho superior, frente voltada para o ambiente.
    const x0 = 4, y0 = 25, w = 59.5, h = 39;
    const mw = M.sub(x0, y0, P - 4);
    mw.cx(0, w, 0, h, 0, 3, '#151619');
    mw.cx(4, w - 4, 6, h - 8, 3, 3.8, '#292d34', { sombra: false });
    mw.cx(5, w - 5, h - 8, h - 5, 4, 4.8, 'inox', { sombra: false });
    mw.cx(w * .43, w * .62, h - 3, h - 1.5, 3.8, 4.8, '#307bad', { sombra: false });
    // Armário adjacente com dobradiça (não porta de correr).
    const x1 = wMicro + 2, x2 = L - e;
    const porta = M.sub(x2, 0, P);
    porta.cx(x1 - x2, 0, 3, A - 3, -2.2, 0, 'mdf-branco');
    porta.cx(x1 - x2 + 3, x1 - x2 + 5, A / 2 - 7, A / 2 + 7, -3, -2.3, 'madeira-mel', { sombra: false });
    porta.g.userData.acaoDireta=M.acao('Abrir porta do armário superior', v => { porta.g.rotation.y = v * 1.65; }, !!p.aberto);
  }
});

reg('armario', { rotulo: 'Armário', dimensoes: p => ({ largura: 80, profundidade: num(p.doPiso, 0) > 100 ? 35 : 55, altura: num(p.doPiso, 0) > 100 ? 70 : 240 }),
  construir(M, p, { L, P, A, y0 }) {
    const r = y0 < 1 ? num(p.rodape, 0) : 0;
    if (r > 0) M.cx(0, L, 0, r, 0, P - 5, p.corRodape || 'mdf-preto');
    const friso=p.estilo==='farmhouse-shaker'?Math.max(0,Math.min(5,num(p.molduraInferior?.altura,0))):0;
    if(friso>0){
      const m=p.frente||'mdf-branco';
      // Acabamento inferior dentro do envelope; não ocupa o futuro recorte do depurador.
      M.cx(0,L,0,friso*.35,P-2.4,P,m);
      M.cx(0,L,friso*.35,friso*.7,P-1.9,P-.25,m);
      M.cx(0,L,friso*.7,friso,P-1.4,P-.5,m);
      for(const x of [0,L-1.8])M.cx(x,x+1.8,0,friso,0,P-2.4,m);
    }
    corpo(M, { base: 'portas', fundo: true, ...p }, { x0: 0, x1: L, y0: r+friso, y1: A, z0: 0, z1: P }, { y0mundo: y0 });
  } });

reg('prateleiras', { rotulo: 'Prateleiras de parede', fixacao: 'parede', doPisoFixo: true,
  dimensoes(p) { const n = [...(p.niveis || [150])].sort((a, b) => a - b), e = num(p.chapa, 3); return { profundidade: 30, doPiso: n[0] - e, altura: n[n.length - 1] - n[0] + e }; },
  construir(M, p, { L, P, A, y0 }) {
    const e = num(p.chapa, 3), m = p.material || 'mdf-branco', niv = [...(p.niveis || [150])].sort((a, b) => a - b).map(v => v - y0), r = semente(p.id || 'prat');
    for (const y of niv) M.cx(0, L, y - e, y, 0, P, m);
    if (p.laterais) { M.cx(0, e, 0, A, 0, P, m); M.cx(L - e, L, 0, A, 0, P, m); }
    const div = Array.isArray(p.divisorias) ? p.divisorias : typeof p.divisorias === 'number' ? Array.from({ length: p.divisorias }, (_, i) => (L * (i + 1)) / (p.divisorias + 1)) : [];
    for (const x of div) M.cx(x - e / 2, x + e / 2, 0, A, 0, P, m);
    if (p.decor) {
      const cortes = [0, ...div, L].sort((a, b) => a - b), ultimo = p.laterais ? niv.length - 1 : niv.length;
      for (let k = 0; k < ultimo; k++) for (let c = 0; c < cortes.length - 1; c++) {
        const tipo = p.decor === 'misto' ? (r() < 0.6 ? 'potes' : 'caixas') : p.decor;
        if (tipo === 'caixas') caixasDecor(M, cortes[c] + e, cortes[c + 1] - e, niv[k], 0, P, r); else potes(M, cortes[c] + e, cortes[c + 1] - e, niv[k], P * 0.5, r);
      }
    }
  } });

reg('estante', { rotulo: 'Estante / torre', dimensoes: () => ({ largura: 70, profundidade: 40, altura: 200 }),
  construir(M, p, { L, P, A, y0 }) {
    const e = num(p.chapa, 2.5), m = p.material || 'mdf-branco', niv = (p.niveis || []).map(v => v - y0);
    if (p.laterais !== false) { M.cx(0, e, 0, A, 0, P, m); M.cx(L - e, L, 0, A, 0, P, m); }
    if (p.tampo) M.cx(e, L - e, A - e, A, 0, P, m);
    if (p.fundo) M.cx(e, L - e, 0, A, 0, 0.6, m);
    for (const y of niv) M.cx(e, L - e, y - e, y, 0, P, m);
    for (const it of p.itens || []) {
      const def = tipoDe(it); if (!def) continue;
      const d = def.dimensoes ? def.dimensoes(it, {}) : {}, w = num(it.largura, num(d.largura, 40)), dd = num(it.profundidade, num(d.profundidade, 30)), h = num(it.altura, num(d.altura, 30));
      const y = niv[num(it.nivel, 0)] ?? 0;
      def.construir(M.sub((L - w) / 2, y, Math.max(0, P - dd - 6)), it, { L: w, P: dd, A: h, y0: y0 + y });
    }
  } });

const ELETROS = {
  geladeira: [70, 72, 178, 'eletro-inox'], 'freezer-vertical': [60, 65, 184, 'eletro-branco'], microondas: [48, 36, 27, 'eletro-inox'], forno: [55, 48, 36, 'eletro-preto'],
  airfryer: [30, 36, 34, 'eletro-preto'], fogao: [76, 62, 90, 'eletro-inox'], 'lava-roupas': [60, 65, 100, 'eletro-branco'], 'lavadora-frontal': [60, 65.9, 85, 'eletro-branco'], 'lavadora-superior': [59.1, 66.5, 105.2, 'eletro-branco'], tanquinho: [58, 58, 95, 'eletro-branco'], 'tanquinho-suggar-eco20': [55, 59.5, 95.7, 'eletro-branco'], 'lava-loucas': [60, 60, 82, 'eletro-inox'],
  cafeteira: [22, 30, 34, 'eletro-preto'], liquidificador: [18, 18, 40, 'eletro-preto'], generico: [40, 35, 30, 'eletro-inox'],
};
// Modelo dedicado Midea RM905 (MDRM905MMD463), dimensões externas e portas conforme manual 2026 rev.04.
// Prateleiras/gavetas internas ilustrativas: o fabricante não fornece todas as cotas internas.
// As ações são independentes: duas portas superiores, porta inferior do freezer e três gavetas.
reg('geladeira-midea-rm905', { rotulo: 'Midea RM905 Multidoor 672 L', dimensoes: () => ({ largura: 83.5, profundidade: 71.8, altura: 184.5 }),
  material: () => 'eletro-inox',
  construir(M, p, { L, P, A }) {
    const cor = p.material || 'eletro-inox', frente = P - 2.5, meio = L / 2;
    const pisoFreezer = A * 0.35, topo = A - 2.5, base = 2.5;
    // Corpo e cavidades: fundo, laterais, teto e divisão entre freezer e refrigerador.
    M.cx(0, L, 0, A, 0, 4, cor);
    M.cx(0, 3.5, 2, A, 4, frente, cor); M.cx(L - 3.5, L, 2, A, 4, frente, cor);
    M.cx(3.5, L - 3.5, A - 4, A, 4, frente, 'mdf-branco');
    M.cx(3.5, L - 3.5, pisoFreezer - 2, pisoFreezer + 2, 4, frente, 'mdf-branco');
    M.cx(3.5, L - 3.5, 2, 5, 4, frente, 'mdf-branco');
    // Interior branco, prateleiras de vidro e gavetas.
    M.cx(4, L - 4, pisoFreezer + 3, topo, 4.1, 5, 'mdf-branco', { sombra: false });
    for (const y of [pisoFreezer + 40, pisoFreezer + 60, pisoFreezer + 80, pisoFreezer + 100]) {
      if (y < topo - 4) M.cx(4.5, L - 4.5, y, y + 0.7, 7, frente - 4, 'vidro', { sombra: false });
    }
    // Iluminação interna estilizada.
    M.cx(35, 48, topo - 5, topo - 3.5, 6, 7, '#fff8dc', { sombra: false });
    // Gavetas refrigeradas: duas hortifruti e uma grande (curso ilustrativo).
    const gav = (nome, x0, x1, y, h, z0, z1, curso) => {
      const g = M.sub(0, 0, 0);
      g.cx(x0, x1, y, y + h, z0, z1, 'vidro', { sombra: false });
      g.cx(x0, x1, y, y + 2, z1 - 1, z1 + 0.6, 'mdf-branco', { sombra: false });
      g.g.userData.acaoDireta=M.acao(nome, v => { g.g.position.z = curso * v; }, false);
    };
    gav('RM905 · gaveta de legumes esquerda', 5, meio - 1, pisoFreezer + 5, 16, 8, frente - 4, 23);
    gav('RM905 · gaveta de legumes direita', meio + 1, L - 5, pisoFreezer + 5, 16, 8, frente - 4, 23);
    gav('RM905 · gaveta extra fria', 5, L - 5, pisoFreezer + 23, 12, 8, frente - 4, 22);
    // Freezer: duas gavetas internas independentes, com ice maker esquemático.
    gav('RM905 · gaveta freezer superior', 5, L - 5, 31, 18, 8, frente - 4, 23);
    gav('RM905 · gaveta freezer inferior', 5, L - 5, 7, 20, 8, frente - 4, 23);
    M.cx(10, 29, 50, 54, 13, 29, 'mdf-branco', { sombra: false });
    // Portas superiores francesas: 2 folhas ~41 cm, dobradiças externas.
    const porta = (nome, lado, x0, x1, y0, y1, angulo, prateleiras) => {
      const eixo = lado === 'esquerda' ? 1.4 : L - 1.4;
      const g = M.sub(eixo, 0, frente);
      g.cx(x0 - eixo, x1 - eixo, y0, y1, 0, 3.4, cor);
      g.cx(x0 - eixo + 1, x1 - eixo - 1, y0 + 1, y1 - 1, 3.4, 3.8, '#9fa7ac', { sombra: false });
      if (prateleiras) {
        for (const y of [y0 + 22, y0 + 48, y0 + 76]) if (y < y1 - 6) {
          g.cx(Math.min(x0 - eixo + 5, x1 - eixo - 5), Math.max(x0 - eixo + 5, x1 - eixo - 5), y, y + 2, -10, 0, 'mdf-branco', { sombra: false });
        }
      }
      g.g.userData.acaoDireta=M.acao(nome, v => { g.g.rotation.y = (lado === 'esquerda' ? -1 : 1) * angulo * Math.PI / 180 * v; }, false);
    };
    porta('RM905 · porta superior esquerda', 'esquerda', 1.4, meio - 0.5, pisoFreezer + 1.5, topo, 130, true);
    porta('RM905 · porta superior direita', 'direita', meio + 0.5, L - 1.4, pisoFreezer + 1.5, topo, 130, true);
    // Porta inferior única do freezer, abertura lateral ilustrativa; verificar lado da dobradiça na unidade.
    porta('RM905 · porta inferior do freezer', 'esquerda', 1.4, L - 1.4, base, pisoFreezer - 0.7, 110, false);
    M.cx(3, L - 3, 0.5, 2.5, P - 12, P - 3, '#42484d');
    M.cx(meio - 3, meio + 3, pisoFreezer + 17, pisoFreezer + 32, P + 1, P + 1.3, '#656c72', { sombra: false });
  }
});

reg('eletro', { rotulo: 'Eletrodoméstico',
  dimensoes(p) { const e = ELETROS[p.modelo] || ELETROS.generico; return { largura: e[0], profundidade: e[1], altura: e[2] }; },
  material: p => p.material || (ELETROS[p.modelo] || ELETROS.generico)[3],
  construir(M, p, { L, P, A }) {
    const m = p.material || (ELETROS[p.modelo] || ELETROS.generico)[3], fim = pontaFinal(p.dobradica), dir = fim ? -1 : 1;
    if(['lavadora-frontal','lavadora-superior','tanquinho','tanquinho-suggar-eco20','lava-roupas','microondas','forno','airfryer','liquidificador','cafeteira','lava-loucas'].includes(p.modelo))estadoVisual(M,'Funcionamento simulado','Ligar / iniciar (simulação)','Desligar / parar',L*.42,L*.58,A-7,A-5,P+.9,P+1.1,'#79d4b0');
    switch (p.modelo) {
      case 'geladeira': case 'freezer-vertical': {
        const pe = 2, cz = P - 4.5, mov = [];
        M.cx(0, L, pe, A, 0, cz, m);
        M.cx(2.5, L - 2.5, pe + 3, A - 3, cz - 0.3, cz + 0.05, '#e6eaea', { sombra: false });
        for (let k = 1; k < 5; k++) M.cx(2.5, L - 2.5, pe + ((A - pe) * k) / 5, pe + ((A - pe) * k) / 5 + 0.8, cz - 0.2, cz + 0.2, '#c9d2d4', { sombra: false });
        const partes = p.modelo === 'geladeira' ? [[pe, pe + (A - pe) * 0.66, 0.5, 0.86], [pe + (A - pe) * 0.66 + 0.6, A, 0.12, 0.6]] : [[pe, A, 0.5, 0.86]];
        for (const [ya, yb, ha, hb] of partes) {
          const s = M.sub(fim ? L : 0, 0, cz), hx = dir * (L - 5);
          s.cx(Math.min(0, dir * L), Math.max(0, dir * L), ya, yb, 0.1, 4.5, m);
          s.cx(hx - 1.2, hx + 1.2, ya + (yb - ya) * ha, ya + (yb - ya) * hb, 4.5, 7.2, 'inox', { sombra: false });
          mov.push(v => { s.g.rotation.y = -dir * v * 1.55; });
        }
        M.acao('Abrir porta', v => mov.forEach(f => f(v)), !!p.aberto);
        break; }
      case 'fogao': {
        M.cx(0, L, 4, A - 3, 0, P - 3, m); for (const [x, z] of [[2, 2], [L - 6, 2], [2, P - 9], [L - 6, P - 9]]) M.cx(x, x + 4, 0, 4, z, z + 4, 'metal-preto');
        M.cx(3, L - 3, 14, A - 22, P - 3, P - 1, 'vidro-escuro', { sombra: false }); M.cx(6, L - 6, A - 21, A - 19.4, P - 1, P + 1.4, 'inox', { sombra: false });
        M.cx(0, L, A - 3, A - 1.6, 0, P - 3, 'vidro-escuro');
        const n = L > 70 ? 5 : 4; for (let i = 0; i < n; i++) { const bx = L * (i === 4 ? 0.5 : i % 2 ? 0.78 : 0.22), bz = (P - 3) * (i === 4 ? 0.5 : i < 2 ? 0.28 : 0.72); M.cil(bx, bz, A - 1.6, 1.6, i === 4 ? 7 : 5, 'metal-preto', { seg: 16 }); }
        for (let i = 0; i < n; i++) M.cilZ(L * 0.14 + (i * L * 0.72) / (n - 1), A - 9, P - 3, 3, 1.7, 'metal-preto', { seg: 12, sombra: false });
        break; }
      case 'lavadora-frontal': {
        M.cx(0, L, 1.5, A, 0, P - 2, m);
        M.cx(2, L - 2, A - 13, A - 2.5, P - 2, P - 0.6, '#edf0f1', { sombra: false });
        M.cx(5, L * .38, A - 11, A - 6, P - .6, P, 'vidro-escuro', { sombra: false });
        const cy = (A - 13) / 2 + 3, r = Math.min(L * .32, (A - 15) * .45);
        M.cilZ(L / 2, cy, P - 1.7, 1.1, r + 1.3, 'inox', { seg: 40, sombra: false });
        M.cilZ(L / 2, cy, P - .6, .6, r - 3, 'vidro-escuro', { seg: 40, sombra: false });
        // Porta frontal articulada na lateral esquerda; braço da dobradiça em Y.
        const porta = M.sub(2, 0, P - .2);
        porta.cilZ(L / 2 - 2, cy, 0, 1.5, r, 'inox', { seg: 40, sombra: false });
        porta.cilZ(L / 2 - 2, cy, 1.5, 1, r - 4, 'vidro-escuro', { seg: 40, sombra: false });
        porta.g.userData.acaoDireta=M.acao('Abrir porta frontal', v => { porta.g.rotation.y = -v * 1.75; }, !!p.aberto);
        break; }
      case 'lavadora-superior': case 'tanquinho': case 'tanquinho-suggar-eco20': {
        const tq = p.modelo === 'tanquinho' || p.modelo === 'tanquinho-suggar-eco20';
        M.cx(0, L, tq ? 6 : 2, A - 3, 0, P - 1.5, m);
        M.cx(2, L - 2, A - (tq ? 20 : 14), A - 4, P - 1.5, P - .3, tq ? 'eletro-branco' : '#e4e8e9', { sombra: false });
        if (tq) for (let i = 0; i < 4; i++) M.cx(L * .15 + i * L * .18, L * .24 + i * L * .18, A - 13, A - 9, P - .3, P + .7, 'vidro-escuro', { sombra: false });
        if (p.modelo === 'tanquinho-suggar-eco20') M.cx(0.8, L - 0.8, 14, 18, P - 1, P + 0.5, '#65adb4', { sombra: false });
        const tampa = M.sub(0, A - 3, 4);
        tampa.cx(2, L - 2, 0, 2.5, 0, P - 7, tq ? 'eletro-branco' : '#dfe5e6', { sombra: false });
        tampa.cx(5, L - 5, 2.5, 2.9, 5, P - 14, tq ? 'placa-branca' : 'vidro-escuro', { sombra: false });
        tampa.g.userData.acaoDireta=M.acao('Abrir tampa superior', v => { tampa.g.rotation.x = -v * (tq ? 1.25 : 0.61); }, !!p.aberto);
        break; }
      case 'lava-roupas': {
        M.cx(0, L, 2, A, 0, P - 1.5, m); M.cx(2, L - 2, A - 14, A - 3, P - 1.5, P - 0.6, 'vidro-escuro', { sombra: false });
        M.cilZ(L / 2, (A - 14) / 2 + 3, P - 1.5, 1.5, L * 0.3, 'inox', { seg: 28, sombra: false }); M.cilZ(L / 2, (A - 14) / 2 + 3, P - 1, 1.2, L * 0.23, 'vidro-escuro', { seg: 28, sombra: false });
        break; }
      case 'microondas': case 'forno': {
        M.cx(0, L, 1, A, 0, P - 0.8, m); M.cx(1.5, L * 0.74, 3, A - 2, P - 0.8, P - 0.2, 'vidro-escuro', { sombra: false });
        M.cx(L * 0.77, L - 1.5, 3, A - 2, P - 0.8, P - 0.3, '#2a2e30', { sombra: false }); M.cx(L * 0.705, L * 0.73, 4, A - 3, P - 0.2, P + 1.6, 'inox', { sombra: false });
        break; }
      case 'airfryer': {
        M.cx(1, L - 1, 0, A * 0.88, 1, P - 2, m); M.cx(3, L - 3, A * 0.88, A, 3, P - 4, m);
        M.cx(3, L - 3, 3, A * 0.5, P - 2, P - 1, '#22262a', { sombra: false }); M.cx(L / 2 - 4, L / 2 + 4, A * 0.3, A * 0.36, P - 1, P + 3, '#22262a', { sombra: false });
        break; }
      case 'liquidificador': case 'cafeteira': {
        M.cx(1, L - 1, 0, A * 0.32, 1, P - 1, m); M.cil(L / 2, P / 2, A * 0.32, A * 0.6, Math.min(L, P) * 0.36, 'vidro', { sombra: false, seg: 14 }); M.cil(L / 2, P / 2, A * 0.92, A * 0.08, Math.min(L, P) * 0.38, m, { seg: 14 });
        break; }
      default: {
        M.cx(0, L, 0, A, 0, P - 0.8, m); M.cx(L * 0.07, L * 0.93, A * 0.16, A * 0.86, P - 0.8, P - 0.2, m === 'eletro-preto' ? 'inox' : 'vidro-escuro', { sombra: false });
        if (p.modelo === 'lava-loucas') M.cx(L * 0.2, L * 0.8, A - 9, A - 7.6, P - 0.2, P + 2, 'inox', { sombra: false });
      }
    }
  } });

reg('mesa', { rotulo: 'Mesa', dimensoes: () => ({ largura: 160, profundidade: 90, altura: 76 }), material: p => p.tampo || p.material || 'madeira-mel',
  construir(M, p, { L, P, A }) {
    const mt = p.tampo || p.material || 'madeira-mel', me = p.estrutura || mt, e = num(p.espessura, 4);
    if (p.redonda) { M.cil(L / 2, P / 2, A - e, e, Math.min(L, P) / 2, mt, { seg: 40 }); M.cil(L / 2, P / 2, 3, A - e - 3, 5, me); M.cil(L / 2, P / 2, 0, 3, Math.min(L, P) * 0.3, me, { seg: 28 }); return; }
    M.cx(0, L, A - e, A, 0, P, mt);
    if (p.pes === 'central') { M.cx(L / 2 - 30, L / 2 + 30, 0, A - e, P / 2 - 5, P / 2 + 5, me); M.cx(L / 2 - 40, L / 2 + 40, 0, 4, P / 2 - 25, P / 2 + 25, me); }
    else { for (const [x, z] of [[5, 5], [L - 11, 5], [5, P - 11], [L - 11, P - 11]]) M.cx(x, x + 6, 0, A - e, z, z + 6, me); M.cx(8, L - 8, A - e - 7, A - e, 7, 9.5, me, { sombra: false }); M.cx(8, L - 8, A - e - 7, A - e, P - 9.5, P - 7, me, { sombra: false }); }
  } });

// Sala de jantar: DUAS ALTERNATIVAS no mesmo conjunto, sem mobiliário duplicado.
// Ações do 3D: oval/retangular e horizontal/vertical, ambas com SEIS cadeiras.
// Dimensões do tampo 180x90x77 cm, cadeira visual 48x56x88 cm.
// A caixa declarada corresponde somente ao tampo: cadeiras ultrapassam-na.
// Ver ESTUDO-MESAS-SALA-JANTAR.md antes de definir lustre/tomadas.
reg('conjunto-jantar-duas-opcoes', {
  rotulo: 'Jantar 6 lugares · oval/retangular · girar 90°',
  dimensoes: () => ({ largura: 180, profundidade: 90, altura: 77 }),
  material: p => p.material || 'madeira-mel',
  construir(M, p, { L, P, A }) {
    const madeira = p.material || 'madeira-mel', estofado = p.estofado || 'tecido-cru';
    // Rotacionar em torno do centro geométrico preserva o posicionamento.
    const conjunto = M.sub(L / 2, 0, P / 2);
    const oval = conjunto.sub(), retangular = conjunto.sub();
    // Mesa oval 180 x 90: cilindro achatado em elipse (escala x=2).
    const elipse = oval.cil(0, 0, A - 4, 4, P / 2, madeira, { seg: 64 });
    elipse.scale.x = L / P;
    // Retangular igual em dimensões e altura.
    retangular.cx(-L/2, L/2, A-4, A, -P/2, P/2, madeira);
    // Apoios centrais mantêm cabeceiras com espaço para pernas.
    for (const corpo of [oval, retangular]) {
      corpo.cx(-10, 10, 4, A - 4, -26, 26, madeira);
      corpo.cx(-41, 41, 0, 4, -30, 30, madeira);
    }
    // Seis cadeiras compactas 48 x 56: 2 de cada lado e uma em cada cabeceira.
    // Coordenadas do centro da cadeira relativas ao centro da mesa.
    const cadeiras = [
      [-L*48/180, -P/2-13, 0], [L*48/180, -P/2-13, 0],
      [-L*48/180, P/2+13, Math.PI], [L*48/180, P/2+13, Math.PI],
      [-L/2-12, 0, Math.PI/2], [L/2+12, 0, -Math.PI/2]
    ];
    const lugares = [];
    for (const [x, z, ang] of cadeiras) {
      const lugar = conjunto.sub(x, 0, z);
      lugares.push(lugar);
      lugar.g.rotation.y = ang;
      const w=48, d=56, hAssento=46;
      lugar.cx(-w/2, w/2, hAssento-5, hAssento, -d/2+5, d/2-3, estofado);
      for (const px of [-w/2+3, w/2-6]) for (const pz of [-d/2+4, d/2-7])
        lugar.cx(px, px+3, 0, hAssento-5, pz, pz+4, madeira);
      lugar.cx(-w/2+3, w/2-3, 62, 87, -d/2+1, -d/2+6, estofado);
      lugar.cx(-w/2+3, -w/2+7, hAssento, 88, -d/2+1, -d/2+5, madeira);
      lugar.cx(w/2-7, w/2-3, hAssento, 88, -d/2+1, -d/2+5, madeira);
    }
    const formatoInicial = p.formatoInicial === 'retangular';
    oval.g.visible = !formatoInicial;
    retangular.g.visible = formatoInicial;
    M.acao('Mesa retangular / oval (comparar)', v => {
      oval.g.visible = v < 0.5;
      retangular.g.visible = v >= 0.5;
    }, formatoInicial);
    M.acao('Girar conjunto vertical / horizontal (90°)', v => {
      conjunto.g.rotation.y = v * Math.PI / 2;
    }, p.orientacaoInicial === 'vertical');
    // Revisão 03: duas posições REALISTAS, debaixo do tampo e junto à mesa para sentar.
    // Recolhida: a borda da cadeira avança cerca de 15 cm sob o tampo.
    // Para sentar: desloca 16 cm, deixando a borda da cadeira quase alinhada à mesa.
    // Coordenadas relativas ao conjunto: funciona nas duas orientações e formatos.
    M.acao('Cadeiras recolhidas / afastadas para sentar', v => {
      const afastamento = 16 * v;
      lugares.forEach((lugar, i) => {
        const [x, z] = cadeiras[i];
        lugar.g.position.x = x + (i < 4 ? 0 : (x < 0 ? -afastamento : afastamento));
        lugar.g.position.z = z + (i < 4 ? (z < 0 ? -afastamento : afastamento) : 0);
      });
    }, !!p.sentarInicial);
  }
});

reg('cadeira', { rotulo: 'Cadeira', dimensoes: () => ({ largura: 45, profundidade: 48, altura: 90 }), material: p => p.material || 'madeira-mel',
  construir(M, p, { L, P, A }) {
    const m = p.material || 'madeira-mel', as = num(p.assento, 45);
    for (const [x, z] of [[1, 2], [L - 5, 2], [1, P - 6], [L - 5, P - 6]]) M.cx(x, x + 4, 0, z < 5 ? A : as - 4, z, z + 4, m);
    M.cx(0, L, as - 4, as, 2, P, p.estofado || m); M.cx(1, L - 1, A - 26, A - 4, 2.5, 5.5, p.estofado || m);
  } });
reg('banqueta', { rotulo: 'Banqueta', dimensoes: () => ({ largura: 38, profundidade: 38, altura: 70 }), material: p => p.material || 'madeira-mel',
  construir(M, p, { L, P, A }) {
    const m = p.material || 'madeira-mel';
    M.cx(0, L, A - 4, A, 0, P, p.estofado || m);
    for (const [x, z] of [[2, 2], [L - 5, 2], [2, P - 5], [L - 5, P - 5]]) M.cx(x, x + 3, 0, A - 4, z, z + 3, p.estrutura || m);
    M.cx(4, L - 4, A * 0.3, A * 0.3 + 2, 2.5, 4.5, p.estrutura || m, { sombra: false }); M.cx(4, L - 4, A * 0.3, A * 0.3 + 2, P - 4.5, P - 2.5, p.estrutura || m, { sombra: false });
  } });

const CAMAS = { solteiro: [88, 188], casal: [138, 188], queen: [158, 198], king: [193, 203] };
reg('cama', { rotulo: 'Cama', dimensoes(p) { const c = CAMAS[p.tamanho] || CAMAS.casal; return { largura: c[0] + 6, profundidade: c[1] + 8, altura: 55 }; }, material: p => p.roupa || 'tecido-cru',
  construir(M, p, { L, P, A }) {
    const me = p.estrutura || 'madeira-mel', cab = p.cabeceira === false ? null : p.cabeceira || {}, hc = cab ? num(cab.altura, 110) : 0, ec = cab ? num(cab.espessura, 6) : 0;
    if (cab) M.cx(0, L, 0, hc, 0, ec, cab.material || me);
    M.cx(0, L, 8, A - 24, ec, P, me); for (const [x, z] of [[4, ec + 4], [L - 10, ec + 4], [4, P - 10], [L - 10, P - 10]]) M.cx(x, x + 6, 0, 8, z, z + 6, me);
    M.cx(3, L - 3, A - 24, A, ec + 1, P - 3, 'tecido-cru');
    M.cx(2, L - 2, A - 12, A + 1.2, ec + P * 0.3, P - 2, p.roupa || 'tecido-cinza', { sombra: false });
    const np = L > 120 ? 2 : 1, wp = (L - 16) / np - 4;
    for (let i = 0; i < np; i++) M.cx(8 + i * (wp + 8), 8 + i * (wp + 8) + wp, A, A + 11, ec + 6, ec + 44, 'placa-branca');
  } });

reg('sofa', { rotulo: 'Sofá', dimensoes: () => ({ largura: 220, profundidade: 92, altura: 85 }), material: p => p.material || 'tecido-cinza',
  construir(M, p, { L, P, A }) {
    const m = p.material || 'tecido-cinza', br = 16, as = num(p.assento, 42), n = clamp(num(p.lugares, Math.round((L - 2 * br) / 72)), 1, 6), w = (L - 2 * br) / n;
    M.cx(0, L, 6, as - 12, 0, P, m); for (const [x, z] of [[4, 4], [L - 9, 4], [4, P - 9], [L - 9, P - 9]]) M.cx(x, x + 5, 0, 6, z, z + 5, 'metal-preto');
    M.cx(0, L, as - 12, A, 0, 20, m); M.cx(0, br, as - 12, as + 18, 20, P, m); M.cx(L - br, L, as - 12, as + 18, 20, P, m);
    for (let i = 0; i < n; i++) { M.cx(br + i * w + 0.6, br + (i + 1) * w - 0.6, as - 12, as, 20, P - 1, m); M.cx(br + i * w + 1.5, br + (i + 1) * w - 1.5, as, A - 6, 20, 34, m); }
  } });

// Biblioteca comparativa de sofás REAIS com chaise, para sala integrada 450x400cm.
// Envelope máximo da biblioteca 260x164cm; eixo longo em Z global (frentePara: direita).
// As medidas e os links dos produtos estão em ESTUDO-SOFAS-SALA-ESTAR.md.
// A representação é VOLUMÉTRICA, não reproduz costuras/estruturas patenteadas.
// Duas ações binárias combinadas oferecem QUATRO modelos sem sobreposição.
// Um terceiro controle muda a chaise de extremidade, quando houver opção do fabricante.
// Comparador de sofás da sala integrada: quatro MODELOS COMERCIAIS
// + quatro GABARITOS DIMENSIONAIS de estilos adicionais, sem marca associada.
// Todos compartilham um envelope de 260cm (eixo longo) x 190cm (prof. max).
// A escolha afeta apenas o volume visível, nunca pontos elétricos.
reg('sofa-biblioteca-8', {
  rotulo: 'Comparador de sofás · oito cenários',
  dimensoes: () => ({ largura: 260, profundidade: 190, altura: 105 }),
  material: p => p.material || 'tecido-cru',
  construir(M,p,{L}) {
    const tecido=p.material || 'tecido-cru';
    const tipos=[
      {nome:'Pierri 240x160',l:240,p:160,h:82,c:85,f:'chaise'},
      {nome:'Mercúrio 250x153',l:250,p:153,h:89,c:90,f:'chaise'},
      {nome:'Canyon 250x160',l:250,p:160,h:105,c:100,f:'chaise'},
      {nome:'Beny 260x164',l:260,p:164,h:82,c:80,f:'chaise'},
      {nome:'Reto compacto 220x95',l:220,p:95,h:85,c:95,f:'reto'},
      {nome:'Reto grande 260x105',l:260,p:105,h:85,c:105,f:'reto'},
      {nome:'Retrátil ABERTO 250x180',l:250,p:180,h:100,c:100,f:'retratil'},
      {nome:'Canto em L 260x190',l:260,p:190,h:85,c:95,f:'canto'}
    ];
    const elementos=[];
    let a=!!p.selecaoBit1,b=!!p.selecaoBit2,c=!!p.selecaoBit3,lado=!!p.chaiseNaPontaFundos;
    for(const t of tipos){
      const m=M.sub((L-t.l)/2,0,0);elementos.push(m);
      const ass=43,br=14,enc=19;
      m.cx(0,t.l,5,ass-5,0,t.c,tecido);
      m.cx(0,t.l,ass-5,t.h,0,enc,tecido);
      m.cx(0,br,ass-5,ass+15,enc,t.c,tecido);
      m.cx(t.l-br,t.l,ass-5,ass+15,enc,t.c,tecido);
      const n=3,div=(t.l-2*br)/n;
      for(let i=0;i<n;i++){
        m.cx(br+i*div+1,br+(i+1)*div-1,ass-4,ass,enc,t.c-1,tecido);
        m.cx(br+i*div+2,br+(i+1)*div-2,ass,t.h-7,enc,enc+15,tecido);
      }
      // O mecanismo retrátil aberto ocupa toda a largura; o fechado fica no corpo base.
      if(t.f==='retratil') {
        m.cx(br,t.l-br,5,ass,t.c-1,t.p,tecido);
        m.cx(br+2,t.l-br-2,ass,ass+3,t.c,t.p-4,tecido);
      }
      const ch=[];
      if(t.f==='chaise'||t.f==='canto')for(const noFundo of [false,true]){
        const mod=m.sub(),ext=t.f==='canto'?90:78;
        const x0=noFundo?0:t.l-ext,x1=x0+ext;
        mod.cx(x0,x1,5,ass,t.c-1,t.p,tecido);
        mod.cx(x0+4,x1-4,ass,ass+3,t.c,t.p-4,tecido);
        mod.cx(x0,x0+br,ass-5,ass+12,t.c,t.p-5,tecido);
        ch.push(mod.g);
      }
      m.g.userData.chaiseGrupos=ch;
    }
    const atualizar=()=>{
      const ativo=(a?1:0)+(b?2:0)+(c?4:0);
      elementos.forEach((m,i)=>{
        m.g.visible=i===ativo;
        m.g.userData.chaiseGrupos.forEach((ch,k)=>{ch.visible=k===(lado?1:0);});
      });
    };
    M.acao('Sofá bit 1: 1/3/5/7 ↔ 2/4/6/8',v=>{a=v>=0.5;atualizar();},a);
    M.acao('Sofá bit 2: grupo (1–2/5–6) ↔ (3–4/7–8)',v=>{b=v>=0.5;atualizar();},b);
    M.acao('Sofá bit 3: comerciais ↔ outros estilos',v=>{c=v>=0.5;atualizar();},c);
    M.acao('Chaise: ponta da frente ↔ fundos (se aplicável)',v=>{lado=v>=0.5;atualizar();},lado);
    atualizar();
  }
});

reg('tapete', { rotulo: 'Tapete', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 200, profundidade: 150, altura: 1 }), material: p => p.material || 'tecido-cru',
  construir(M, p, { L, P }) { M.cx(0, L, 0, 1, 0, P, p.material || 'tecido-cru', { sombra: false }); } });


// Comparações locais da suíte; ações de escolha não alteram os dados nem outros objetos.
function escolherSuite(M,grupos,nomes,inicial=0){
  let atual=Math.max(0,Math.min(grupos.length-1,inicial)),botoes=[];
  const atualizar=()=>{grupos.forEach((g,i)=>g.g.visible=i===atual);botoes.forEach((a,i)=>{a.v=a.alvo=i===atual?1:0;a.rotuloFechado=nomes[i];a.rotuloAberto=nomes[i]+' ✓';});};
  grupos.forEach((g,i)=>{const a=M.acao(nomes[i],v=>{if(v>.5){atual=i;atualizar();}},i===atual);a.escolher=()=>{atual=i;atualizar();};botoes.push(a);});
  atualizar();
}
reg('rack-suite-comparador',{rotulo:'Rack suspenso · 3 modelos',fixacao:'parede',dimensoes:()=>({largura:180,profundidade:36,altura:30}),material:p=>p.material||'madeira-mel',
  construir(M,p,{L,P,A}){
    const grupos=[],portas=[],m=p.material||'madeira-mel',e=1.6;
    for(const t of p.modelos||[]){
      const w=t.largura,h=t.altura,dep=t.profundidade,g=M.sub((L-w)/2,0,0);grupos.push(g);
      g.cx(0,w,0,e,0,dep,m);g.cx(0,w,h-e,h,0,dep,m);
      g.cx(0,e,e,h-e,0,dep,m);g.cx(w-e,w,e,h-e,0,dep,m);
      // Sem painel traseiro fechado: reserva de acesso aos pontos elétricos.
      const n=t.formato==='duas'?2:3,c=(w-2*e)/n;
      for(let i=1;i<n;i++){const x=e+c*i;g.cx(x-e/2,x+e/2,e,h-e,4,dep-e,m);}
      for(let i=0;i<n;i++){
        const x=e+i*c+0.6,wc=c-1.2;
        if(t.formato==='nicho'&&i===1){g.cx(x,x+wc,h/2-.7,h/2+.7,3,dep-2,m);continue;}
        const a=g.sub(x,e,dep-e);
        const frente=t.formato==='nicho'?'mdf-branco':m;
        a.cx(0,wc,0,h-2*e-.6,0,e,frente);
        if(t.formato==='tres')a.cx(wc/2-5,wc/2+5,h-2*e-2.2,h-2*e-1.1,e,e+.6,'metal-preto',{sombra:false});
        portas.push(a);
      }
    }
    if(!grupos.length)return;
    escolherSuite(M,grupos,p.modelos.map(t=>t.nome),num(p.modeloInicial,0));
    const a=M.acao('Portas do rack',v=>portas.forEach(g=>g.g.rotation.x=v*Math.PI/2),false);
    a.rotuloFechado='Abrir portas do rack';a.rotuloAberto='Fechar portas do rack';
  }});
reg('tapete-suite-comparador',{rotulo:'Tapete · 2 tamanhos',camada:'decoracao',colide:false,dimensoes:()=>({largura:300,profundidade:200,altura:1}),material:p=>p.material||'tecido-cru',
  construir(M,p,{L,P}){
    const grupos=[];
    for(const [w,m,borda] of [[250,'tecido-cru','#b9ae9d'],[300,'#c8bba6','#a28f75']]){
      const g=M.sub((L-w)/2,0,0);grupos.push(g);
      g.cx(0,w,0,.65,0,P,borda,{sombra:false});
      g.cx(1,w-1,.65,.9,1,P-1,m,{sombra:false});
      if(w===300){for(const x of [5,w-6])g.cx(x,x+1,.9,1,5,P-5,'#aa9b84',{sombra:false});for(const z of [5,P-6])g.cx(5,w-5,.9,1,z,z+1,'#aa9b84',{sombra:false});}
    }
    escolherSuite(M,grupos,['Discreto · 250 × 200 cm','Amplo · 300 × 200 cm'],num(p.modeloInicial,0));
  }});
reg('cortina-suite',{rotulo:'Cortina dupla · linho e blackout',camada:'decoracao',colide:false,
  dimensoes:(p,{forro}={})=>({largura:180,profundidade:12,altura:num(forro,280)-num(p.doPiso,2)}),
  construir(M,p,{L,P,A}){
    // Camadas separadas e pregas contínuas. A abertura recolhe os painéis para as laterais.
    for(const z of [3,9])M.cx(0,L,A-1.5,A,z-.65,z+.65,'aluminio');
    for(const [nome,z,mat,inicial] of [['Blackout',3,'#c5baa8',true],['Linho',9,'tecido-cru',false]]){
      const g1=M.sub(0,0,0),g2=M.sub(L/2,0,0),w=L/2,n=28,passo=w/n;
      for(const g of [g1,g2])for(let i=0;i<n;i++){
        const d=(i%2)*1.6;g.cx(i*passo,(i+1)*passo,0,A-1.5,z-1.1+d,z+1.1+d,mat,{sombra:false});
      }
      const a=M.acao(nome,v=>{const s=1-.76*v;g1.g.scale.x=s;g2.g.scale.x=s;g2.g.position.x=L-w*s;},inicial);
      a.rotuloFechado='Abrir '+nome;a.rotuloAberto='Fechar '+nome;
    }
  }});
reg('poltrona-suite',{rotulo:'Poltrona compacta',fixacao:'parede',dimensoes:()=>({largura:68,profundidade:65,altura:83}),material:p=>p.material||'tecido-cru',
  construir(M,p,{L,P,A}){
    const m=p.material||'tecido-cru',w=p.estrutura||'madeira-mel';
    for(const x of [4,L-8])for(const z of [4,P-8])M.cx(x,x+4,0,22,z,z+4,w);
    M.cx(4,L-4,21,32,3,P-3,w);
    M.cx(6,L-6,32,43,8,P-4,m);
    M.cx(5,L-5,30,A,2,12,w);
    M.cx(7,L-7,43,A-2,10,23,m);
    for(const x of [2,L-6]){M.cx(x,x+4,30,60,9,13,w);M.cx(x,x+4,31,60,P-12,P-8,w);M.cx(x,x+4,60,64,7,P-6,w);}
  }});

// TVs de 55, 65, 75, 85 e 98 polegadas, 16:9, SEM reproduzir marcas.
// Borda inferior inicial = doPiso (70cm), permitindo rack de 35–55cm.
// O segundo modo eleva a tela em 10cm para comparar rack mais alto.
// Ponto de energia NÃO se move com a televisão: continua como proposta separada.
reg('tv-comparador', {
  rotulo: 'Comparador de TV · 55/65/75/85/98 polegadas',
  fixacao:'parede', colide:false,
  dimensoes: () => ({largura:220,profundidade:5,altura:126,doPiso:70}),
  material: () => 'vidro-escuro',
  construir(M,p,{L}){
    const telas=[
      {pol:55,w:122,h:69},
      {pol:65,w:145,h:82},
      {pol:75,w:167,h:94},
      {pol:85,w:189,h:107},
      {pol:98,w:218,h:123}
    ];
    const suporte=M.sub(0,0,0),grupos=[];
    for(const t of telas){
      const g=suporte.sub((L-t.w)/2,0,0);grupos.push(g);
      g.cx(0,t.w,0,t.h,0,4.5,'metal-preto',{sombra:false});
      g.cx(1,t.w-1,1,t.h-1,4.5,4.8,'vidro-escuro',{sombra:false});
      g.cx(t.w*0.37,t.w*0.63,t.h*0.3,t.h*0.7,0,1.3,'metal-preto',{sombra:false});
    }
    let ligada=false;const screens=grupos.map((g,i)=>{const t=telas[i],s=g.sub();s.cx(1,t.w-1,1,t.h-1,4.8,5,'#597e97',{sombra:false});return s;});
    const power=M.acao('TV — tela',v=>{ligada=v>.5;screens.forEach(s=>s.g.visible=ligada);},false);power.rotuloFechado='Ligar TV';power.rotuloAberto='Desligar TV';
    // Compatível com os campos antigos: preserva a seleção inicial da sala.
    let selecionada=p.tv98?4:(p.tvBit1?1:0)+(p.tvBit2?2:0),elevada=!!p.tvElevada;
    const botoes=[];
    const atualizar=()=>{
      grupos.forEach((g,k)=>{g.g.visible=k===selecionada;});
      suporte.g.position.y=elevada?10:0;
      botoes.forEach((a,k)=>{
        a.v=a.alvo=k===selecionada?1:0;
        a.rotuloFechado=telas[k].pol+'″';
        a.rotuloAberto=telas[k].pol+'″ ✓';
      });
    };
    telas.forEach((t,k)=>{
      const a=M.acao('TV: '+t.pol+' polegadas',v=>{if(v>=0.5){selecionada=k;atualizar();}},k===selecionada);
      a.escolher=()=>{selecionada=k;atualizar();};
      botoes.push(a);
    });
    const base=num(p.doPiso,70);
    const altura=M.acao('TV: altura',v=>{elevada=v>=0.5;atualizar();},elevada);
    altura.rotuloFechado='Elevar para '+(base+10)+' cm';
    altura.rotuloAberto='Baixar para '+base+' cm';
    atualizar();
  }
});
reg('tv', { rotulo: 'TV', fixacao: 'parede', colide: false, dimensoes: () => ({ largura: 123, profundidade: 5, altura: 71, doPiso: 105 }), material: () => 'vidro-escuro',
  construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 1.5, P, 'metal-preto'); M.cx(1, L - 1, 1, A - 1, P, P + 0.2, 'vidro-escuro', { sombra: false }); M.cx(L * 0.3, L * 0.7, A * 0.3, A * 0.7, 0, 1.5, 'metal-preto'); estadoVisual(M,'TV — tela','Ligar TV','Desligar TV',1,L-1,1,A-1,P+.2,P+.4,'#597e97'); } });
reg('espelho', { rotulo: 'Espelho', fixacao: 'parede', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 60, profundidade: 2, altura: 80, doPiso: 100 }), material: () => 'espelho',
  construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 0, P - 0.4, p.moldura || 'mdf-preto'); M.cx(1.5, L - 1.5, 1.5, A - 1.5, P - 0.4, P, 'espelho', { sombra: false }); } });

 // Closet: módulos de estudo exclusivos, sem definir fabricação nem divisão por pessoa.
 reg('closet-modulo-estudo',{rotulo:'Closet · módulo de estudo',fixacao:'parede',dimensoes:()=>({largura:100,profundidade:60,altura:240}),material:p=>p.material||'mdf-branco',
 construir(M,p,{L,P,A}){
  const m=p.material||'mdf-branco',f=p.frente||'madeira-clara',e=1.8,base=8;
  M.cx(0,L,0,base,0,P-4,f);
  M.cx(0,e,base,A,0,P,m);M.cx(L-e,L,base,A,0,P,m);
  if(p.acessoTomada){M.cx(e,L/2-8,base,A,0,.6,m);M.cx(L/2+8,L-e,base,A,0,.6,m);M.cx(L/2-8,L/2+8,base,23,0,.6,m);M.cx(L/2-8,L/2+8,37,A,0,.6,m);}else M.cx(e,L-e,base,A,0,.6,m);
  const shelf=y=>M.cx(e,L-e,y-e,y,0,P,m);
  shelf(base+e);shelf(A);shelf(205);
  const cores=['#b7bda9','#d0b8a0','#e2d8c8','#8d9da1','#a58d7c','#e0dfd5'];
  const fold=(x,y,z,w,depth,h,i)=>M.cx(x,x+w,y,y+h,z,z+depth,cores[i%cores.length]);
  // Maleiro em caixas simples; volumes de roupa não são catálogo de produtos.
  for(let i=0;i<2;i++)M.cx(8+i*45,46+i*45,206,232,5,P-7,i?'tecido-cru':'palha');
  function hang(y,len,n){
    M.cilX(e,L-2*e,y,P*.48,1.2,'aluminio');
    for(let i=0;i<n;i++){
      const x=9+(L-18)*(i+.5)/n,z=P*.48,col=cores[i%cores.length],w=Math.min(7,(L-18)/n-1),dep=36;
      M.cilZ(x,y-4,z-1,2,.8,'metal-preto',{seg:8});
      M.cx(x-w/2,x+w/2,y-9,y-5,z-dep/2,z+dep/2,'madeira-mel');
      M.cx(x-w/2,x+w/2,y-len,y-9,z-dep/2,z+dep/2,col);
      M.cx(x-w/2+.3,x+w/2-.3,y-len-1,y-len+.5,z-dep/2+2,z+dep/2-2,col);
    }
  }
  if(p.ocupacao==='longos'){hang(165,140,8);}
  else if(p.ocupacao==='misto'){
    shelf(65);hang(165,85,8);
    // Três gavetas independentes com puxador discreto.
    for(let i=0;i<3;i++){const y=11+i*17,g=M.sub(0,0,0);g.cx(3,L-3,y,y+15,3,P-2,f);g.cx(L/2-6,L/2+6,y+9,y+10,P-2,P,'metal-preto');const a=M.acao('Gaveta '+(i+1),v=>{g.g.position.z=30*v;},false);g.g.userData.acaoDireta=a;a.rotuloFechado='Abrir gaveta '+(i+1);a.rotuloAberto='Fechar gaveta '+(i+1);}
  }else if(p.ocupacao==='duplo'){
    shelf(90);hang(165,69,8);hang(87,68,8);
  }else{
    const levels=p.ocupacao==='sapatos'?[10,33,56,79,102,125,148,171,194]:[10,45,80,115,150,185];
    for(const y of levels.slice(1))shelf(y);
    for(let i=0;i<levels.length;i++){
      const y=levels[i]+.4;
      if(p.acessoTomada&&i===0)continue;
      if(p.ocupacao==='dobrados')for(let j=0;j<3;j++)for(let k=0;k<3;k++)fold(6+31*j,y+4*k,4,26,Math.min(28,P-8),3.8,i+j+k);
      else if(p.ocupacao==='bolsas')for(let j=0;j<3;j++){const x=8+j*31;M.cx(x,x+23,y,y+18,6,P-8,cores[(i+j)%cores.length]);M.cx(x+6,x+17,y+18,y+22,12,14,'madeira-mel');}
      else if(i===0)M.cx(7,L-7,y,y+18,4,P-4,'palha');
      else for(let j=0;j<6;j++){const x=7+j*14;M.cx(x,x+10,y,y+6,4,P-5,cores[(i+j)%cores.length]);M.cx(x,x+10,y+6,y+9,4,13,cores[(i+j)%cores.length]);}
    }
  }
 }});
 reg('closet-espelho-comparador',{rotulo:'Espelho de corpo inteiro · 2 posições',camada:'decoracao',colide:false,dimensoes:()=>({largura:410,profundidade:155,altura:200,doPiso:5}),material:()=> 'espelho',
 construir(M,p){
  const fundos=M.sub(320,0,0),lateral=M.sub(0,0,155);lateral.g.rotation.y=Math.PI/2;
  for(const g of [fundos,lateral])TIPOS.espelho.construir(g,p,{L:90,P:2,A:200});
  escolherSuite(M,[fundos,lateral],['Fundos · em frente à entrada','Lateral esquerda · eixo longo'],num(p.modeloInicial,0));
 }});


reg('closet-painel-ripado',{rotulo:'Painel ripado',camada:'decoracao',colide:false,fixacao:'parede',dimensoes:()=>({largura:120,profundidade:2.5,altura:165}),construir(M,p,{L,P,A}){M.cx(0,L,0,A,0,.6,'#a68c6e');for(let x=0;x<L-.1;x+=3.4)M.cx(x,Math.min(x+2.6,L),0,A,.6,P,p.material||'madeira-clara');}});
reg('caixa-reserva-closet',{rotulo:'Caixa de reserva',camada:'eletrica',colide:false,ponto:true,fixacao:'parede',etiqueta:'R',dimensoes:()=>({largura:7.5,profundidade:1.2,altura:11.5,doPiso:255}),construir(M,p,{L,A}){placa(M,L,A,'placa-branca');M.cx(1,L-1,1,A-1,.8,1.2,'#e3e0d9',{sombra:false});}});
reg('caixa-reserva-closet-teto',{rotulo:'Reserva elétrica · forro',camada:'eletrica',colide:false,fixacao:'teto',etiqueta:'R',dimensoes:()=>({largura:7.5,profundidade:11.5,altura:1.2}),construir(M,p,{L,P,A}){M.cx(0,L,0,A,0,P,'placa-branca',{sombra:false});}});
reg('closet-difuso-linear',{rotulo:'Difusor linear de teto',camada:'iluminacao',colide:false,fixacao:'teto',etiqueta:'L',dimensoes:()=>({largura:120,profundidade:5,altura:3}),construir(M,p,{L,P,A}){const em=M.emissivo(p.temperatura);M.cx(0,L,.4,A,0,P,'placa-branca',{sombra:false});M.cx(.4,L-.4,0,.4,.4,P-.4,em,{sombra:false});for(let i=0;i<3;i++)M.luz({tipo:'foco',x:L*(i+.5)/3,y:-1,z:P/2,lumens:p.lumens/3,temperatura:p.temperatura,abertura:p.abertura,emissivos:i?[]:[em]});}});
reg('closet-espelho-led',{rotulo:'Espelho horizontal iluminado',camada:'iluminacao',colide:false,fixacao:'parede',etiqueta:'L',dimensoes:()=>({largura:120,profundidade:3,altura:70,doPiso:95}),material:()=> 'espelho',construir(M,p,{L,P,A}){const em=M.emissivo(p.temperatura),b=2;M.cx(0,L,0,A,0,P-.6,'mdf-branco');M.cx(b,L-b,b,A-b,P-.6,P,'espelho',{sombra:false});M.cx(0,L,0,b,P-.5,P,em,{sombra:false});M.cx(0,L,A-b,A,P-.5,P,em,{sombra:false});M.cx(0,b,b,A-b,P-.5,P,em,{sombra:false});M.cx(L-b,L,b,A-b,P-.5,P,em,{sombra:false});for(const x of [b,L-b])for(const y of [A*.28,A*.72])M.luz({tipo:'ponto',x,y,z:P+2,lumens:num(p.lumens,500)/4,temperatura:p.temperatura,emissivos:x===b&&y===A*.28?[em]:[]});}});
reg('closet-luz-linear',{rotulo:'Perfil difuso · estudo closet',camada:'iluminacao',colide:false,fixacao:'parede',etiqueta:'L',dimensoes:()=>({largura:1.5,profundidade:1.5,altura:160,doPiso:30}),construir(M,p,{L,P,A}){const em=M.emissivo(p.temperatura);M.cx(0,L,0,A,0,P*.45,'aluminio',{sombra:false});M.cx(0,L,0,A,P*.45,P,em,{sombra:false});for(let i=0;i<2;i++)M.luz({tipo:'ponto',x:A>L?L/2:L*(i+.5)/2,y:A>L?A*(i+.5)/2:A/2,z:P+2,lumens:num(p.lumens,220)/2,temperatura:p.temperatura,emissivos:i?[]:[em]});}});
reg('quadro', { rotulo: 'Quadro', fixacao: 'parede', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 60, profundidade: 3, altura: 80, doPiso: 110 }),
  construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 0, P - 0.5, p.moldura || 'madeira-mel'); M.cx(3, L - 3, 3, A - 3, P - 0.5, P, p.material || '#d9d3c4', { sombra: false }); } });

reg('planta', { rotulo: 'Vaso com planta', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 40, profundidade: 40, altura: 110 }), material: () => 'folhagem',
  construir(M, p, { L, P, A }) {
    const r = semente(p.id || 'planta'), rv = Math.min(L, P) * 0.32, hv = Math.min(34, A * 0.3);
    M.cil(L / 2, P / 2, 0, hv, rv * 0.8, p.vaso || 'ceramica-vaso', { rTopo: rv, seg: 18 });
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * rv * 0.9, y = hv + (A - hv) * (0.3 + r() * 0.6); M.cx(L / 2 + Math.cos(a) * d * 0.4 - 0.5, L / 2 + Math.cos(a) * d * 0.4 + 0.5, hv, y, P / 2 + Math.sin(a) * d * 0.4 - 0.5, P / 2 + Math.sin(a) * d * 0.4 + 0.5, '#6b5a3c', { sombra: false }); M.esfera(L / 2 + Math.cos(a) * d, y, P / 2 + Math.sin(a) * d, L * (0.2 + r() * 0.13), 'folhagem', { escala: [1, 0.75, 1] }); }
  } });
reg('cesto', { rotulo: 'Cesto', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 35, profundidade: 28, altura: 20 }), material: () => 'palha', construir(M, p, { L, P, A }) { cesto(M, 0, L, 0, A, 0, P); } });
reg('potes', { rotulo: 'Potes de mantimentos', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 60, profundidade: 14, altura: 24 }), construir(M, p, { L, P }) { potes(M, -6, L + 6, 0, P / 2, semente(p.id || 'potes')); } });

reg('grelha', { rotulo: 'Grelha de ventilação', fixacao: 'parede', colide: false, dimensoes: () => ({ largura: 60, profundidade: 2, altura: 30, doPiso: 240 }), material: () => 'placa-branca',
  construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 0, 0.6, '#5d6562', { sombra: false }); M.cx(0, L, 0, 2, 0, P, 'placa-branca'); M.cx(0, L, A - 2, A, 0, P, 'placa-branca'); M.cx(0, 2, 0, A, 0, P, 'placa-branca'); M.cx(L - 2, L, 0, A, 0, P, 'placa-branca');
    const n = Math.max(2, Math.round((A - 4) / 5)); for (let i = 0; i < n; i++) { const y = 2 + ((A - 4) * (i + 0.5)) / n; M.cx(2, L - 2, y - 1.2, y + 1.2, 0.6, P - 0.2, 'placa-branca', { sombra: false }); } } });
reg('revestimento', { rotulo: 'Revestimento de parede', fixacao: 'parede', camada: 'decoracao', colide: false, dimensoes: () => ({ largura: 100, profundidade: 1, altura: 60 }),
  construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 0, P, p.material || 'ceramica-banho', { sombra: false }); } });

// Revestimento cerâmico branco tipo metrô / tijolinho, com juntas desencontradas.
// Peça fina fixada à parede, sem colisão funcional.
reg('revestimento-tijolinho', { rotulo: 'Azulejo branco tipo tijolinho', fixacao: 'parede', camada: 'decoracao', colide: false,
  dimensoes: () => ({ largura: 150, profundidade: 0.9, altura: 130, doPiso: 93 }),
  construir(M, p, { L, A }) {
    const largTile = num(p.larguraPeca, 16), altTile = num(p.alturaPeca, 7.5);
    const junta = 0.35, n = Math.ceil(A / altTile);
    M.cx(0, L, 0, A, 0, 0.4, '#dad9d4', { sombra: false });
    for (let linha = 0; linha < n; linha++) {
      const y0 = linha * altTile + junta / 2, y1 = Math.min(A, (linha + 1) * altTile - junta / 2);
      if (y1 <= y0) continue;
      const desloc = linha % 2 ? largTile / 2 : 0;
      for (let k = -1; k <= Math.ceil(L / largTile) + 1; k++) {
        const x0 = Math.max(0, k * largTile - desloc + junta / 2);
        const x1 = Math.min(L, (k + 1) * largTile - desloc - junta / 2);
        if (x1 <= x0) continue;
        M.cx(x0, x1, y0, y1, 0.42, 0.95, (k + linha) % 7 === 0 ? '#eeece8' : '#faf9f5', { sombra: false });
      }
    }
  } });

// ---------- LOUÇAS ----------
reg('vaso-sanitario', { rotulo: 'Vaso sanitário', dimensoes: () => ({ largura: 38, profundidade: 66, altura: 78 }), material: () => 'louca-branca',
  construir(M, p, { L, P }) { const m = 'louca-branca'; M.cx(0, L, 36, 78, 0, 18, m); M.cx(4, L - 4, 0, 36, 6, 40, m); M.cil(L / 2, 42, 0, 36, L * 0.36, m, { seg: 22 }); M.cil(L / 2, 44, 36, 4, L * 0.5, m, { seg: 26 }).scale.set(1, 1, 1.25); M.cx(L / 2 - 3, L / 2 + 3, 78, 79.5, 6, 12, 'inox', { sombra: false }); } });
reg('lavatorio', { rotulo: 'Lavatório', fixacao: 'parede', dimensoes: () => ({ largura: 46, profundidade: 38, altura: 86 }), material: () => 'louca-branca',
  construir(M, p, { L, P, A }) { const m = 'louca-branca'; M.cx(0, L, A - 16, A, 0, P, m); M.cx(4, L - 4, A - 1.5, A + 0.2, 6, P - 4, '#dfe6e6', { sombra: false }); if (p.coluna !== false) M.cx(L / 2 - 8, L / 2 + 8, 0, A - 16, 3, 19, m); M.cil(L / 2, 4, A, 14, 1.1, 'inox', { seg: 10 }); M.cx(L / 2 - 1, L / 2 + 1, A + 12, A + 14, 4, 15, 'inox'); jatoSimulado(M,'torneira do lavatório',L/2,14,A+.3,A+12); } });
reg('tanque', { rotulo: 'Tanque', dimensoes: () => ({ largura: 60, profundidade: 52, altura: 86 }), material: () => 'louca-branca',
  construir(M, p, { L, P, A }) { const m = 'louca-branca'; M.cx(0, L, A - 30, A, 0, P, m); M.cx(4, L - 4, A - 1.5, A + 0.2, 10, P - 4, '#dfe6e6', { sombra: false }); M.cx(L / 2 - 10, L / 2 + 10, 0, A - 30, 6, 26, m); M.cil(L / 2, 5, A, 16, 1.1, 'inox', { seg: 10 }); M.cx(L / 2 - 1, L / 2 + 1, A + 14, A + 16, 5, 18, 'inox'); jatoSimulado(M,'torneira do tanque',L/2,17,A+.3,A+14); } });
reg('box', { rotulo: 'Box de vidro', dimensoes: () => ({ largura: 120, profundidade: 90, altura: 190 }), material: () => 'vidro',
  construir(M, p, { L, P, A }) {
    const lados = Array.isArray(p.vidros) ? p.vidros : ['frente'];
    for (const v of lados) {
      if (v === 'frente') { M.cx(0, L * 0.5, 1, A, P - 1, P - 0.2, 'vidro', { sombra: false }); const s = M.sub(0, 0, 0); s.cx(L * 0.46, L, 1, A, P - 2.2, P - 1.4, 'vidro', { sombra: false }); s.cx(L - 6, L - 4.5, 90, 120, P - 1.4, P + 1.5, 'inox', { sombra: false }); s.g.userData.acaoDireta=M.acao('Abrir box', x => { s.g.position.x = -L * 0.44 * x; }, !!p.aberto); M.cx(0, L, A, A + 2.5, P - 2.6, P, 'inox'); }
      else { const x = pontaFinal(v) ? L - 1 : 0.2; M.cx(x, x + 0.8, 1, A, 0, P, 'vidro', { sombra: false }); }
    }
    M.cx(0, L, 0, 1, 0, P, p.piso || 'ceramica-banho', { sombra: false });
  } });

// ---------- ELÉTRICA ----------
function placa(M, L, A, cor) { M.cx(0, L, 0, A, 0, 0.8, cor || 'placa-branca', { sombra: false }); }
reg('tomada', { rotulo: 'Tomada', camada: 'eletrica', colide: false, ponto: true, fixacao: 'parede', etiqueta: 'T',
  dimensoes: p => ({ largura: p.orientacao==='horizontal'?11.5:7.5, profundidade: 1.4, altura: p.orientacao==='horizontal'?7.5:11.5, doPiso: 30 }),
  construir(M, p, { L, A }) {
    placa(M, L, A, p.cor);
    const n = clamp(num(p.modulos, 1), 1, 3), horizontal=p.orientacao==='horizontal';
    if(horizontal){
      const passo=n===3?3.4:4.6;
      for(let i=0;i<n;i++){
        const x=L/2+(i-(n-1)/2)*passo,y=A/2;
        M.cx(x-1.9,x+1.9,y-1.8,y+1.8,.8,1.08,p.cor||'placa-branca',{sombra:false});
        M.cilZ(x,y,1.08,.15,1.65,'#dedbd3',{seg:12,sombra:false});
        for(const [dx,dy] of [[-.95,0],[.95,0],[0,-.75]])M.cilZ(x+dx,y+dy,1.23,.13,num(p.amperagem,10)>=20?.29:.23,'#272727',{seg:12,sombra:false});
      }
    }else{
      for (let i = 0; i < n; i++) { const y = A / 2 + (i - (n - 1) / 2) * 3.4; M.cilZ(L / 2, y, 0.8, 0.5, 1.75, num(p.amperagem, 10) >= 20 ? '#7a2e22' : 'placa-furo', { seg: 14, sombra: false }); for (const dx of [-0.75, 0.75]) M.cilZ(L / 2 + dx, y, 1.3, 0.12, 0.22, '#111111', { seg: 6, sombra: false }); }
    }
  } });
// Espelho de comunicação 4×4: sem contatos de energia.
reg('caixa-comunicacao-tv', {rotulo:'Caixa 4×4 de comunicação',camada:'eletrica',colide:false,ponto:true,fixacao:'parede',etiqueta:'COM',
  dimensoes:()=>({largura:12,altura:12,profundidade:1.4,doPiso:30}),
  construir(M,p,{L,A}){
    placa(M,L,A,p.cor);
    M.cx(2,L-2,2,A-2,.8,1.05,'#dededa',{sombra:false});
    M.cx(3,L-3,3,5.2,1.05,1.25,'#343b40',{sombra:false});
    M.cx(4,L-4,7,9,1.05,1.25,'#343b40',{sombra:false});
  }});
reg('interruptor', { rotulo: 'Interruptor', camada: 'eletrica', colide: false, ponto: true, fixacao: 'parede', etiqueta: 'I',
  dimensoes: p => ({ largura: ['2x2','2x3'].includes(p.layoutTeclas)?12:7.5, profundidade: 1.6, altura: ['2x2','2x3'].includes(p.layoutTeclas)?12:11.5, doPiso: 110 }),
  construir(M, p, { L, A }) { placa(M, L, A, p.cor); if(['2x2','2x3'].includes(p.layoutTeclas)){const rows=p.layoutTeclas==='2x3'?3:2,dy=rows===3?3:4.7,h=rows===3?1.18:2;for(let i=0;i<rows*2;i++){const x=L/2+(i%2?2.35:-2.35),y=A/2+((rows-1)/2-Math.floor(i/2))*dy;const ativo=p.capacidadeTeclas==null||i<num(p.teclas,0);M.cx(x-2,x+2,y-h,y+h,.8,ativo?1.5:1.05,ativo?(p.cor||'#e9e9e6'):'#d2d4cf',{sombra:false});}return;} const n = clamp(num(p.teclas, 1), 1, 3); for (let i = 0; i < n; i++) { const y = A / 2 + (i - (n - 1) / 2) * 3.1; M.cx(L / 2 - 1.9, L / 2 + 1.9, y - 1.3, y + 1.3, 0.8, 1.5, '#e9e9e6', { sombra: false }); } } });

// Placa conjugada: interruptor simples + tomada 2P+T em uma única caixa 4x2.
reg('interruptor-tomada', { rotulo: 'Interruptor + tomada', camada: 'eletrica', colide: false, ponto: true, fixacao: 'parede', etiqueta: 'I+T',
  dimensoes: () => ({ largura: 7.5, profundidade: 1.6, altura: 11.5, doPiso: 110 }),
  construir(M, p, { L, A }) {
    placa(M, L, A, p.cor);
    M.cx(L / 2 - 2.4, L / 2 + 2.4, A * 0.58, A * 0.83, 0.9, 1.7, '#e9e9e6', { sombra: false });
    const y = A * 0.29;
    M.cilZ(L / 2, y - 0.3, 1, 0.65, 1.65, 'placa-furo', { seg: 16, sombra: false });
    for (const dx of [-0.85, 0.85]) M.cilZ(L / 2 + dx, y, 1.55, 0.16, 0.3, '#111111', { seg: 8, sombra: false });
  } });

// ---------- ILUMINAÇÃO ----------
// Abajur apoiado em móvel; cabo externo ao envelope nominal e plugue na tomada indicada.
reg('abajur', { rotulo:'Abajur de mesa', camada:'moveis', emiteLuz:true, colide:false,
  dimensoes:()=>({largura:28,profundidade:28,altura:42}),
  material:p=>p.material||'tecido-cru',
  construir(M,p,{L,P,A}){
    const x=L/2,z=P/2,metal='metal-dourado',tecido=p.material||'tecido-cru';
    M.cil(x,z,0,2.2,8,metal,{seg:32});
    M.cil(x,z,2.2,19,1.25,metal,{seg:20});
    M.cil(x,z,19,3,3.4,'#e5e1d8',{seg:20});
    const em=M.emissivo(p.temperatura);
    M.cil(x,z,22,.45,12.5,em,{seg:32,sombra:false});
    // Cúpula acompanha o estado da fonte sem depender do cálculo assíncrono de reflexão.
    // O registrador fotométrico retorna null em emissivo; não exige material nem malha.
    const cupula=M.emissivo(p.temperatura);
    if(cupula){
      const base=M.mat(tecido);
      if(base?.color)cupula.color.copy(base.color);
      if(base?.map)cupula.map=base.map;
      cupula.roughness=base?.roughness??.85;
    }
    M.cil(x,z,22.45,19,14,cupula||tecido,{rTopo:9.5,seg:40,sombra:false});
    M.cil(x,z,41.45,.55,9.5,cupula||tecido,{seg:40,sombra:false});
    M.luz({tipo:'ponto',x,y:21.5,z,potencia:num(p.potencia,5),lumens:num(p.lumens,350),temperatura:num(p.temperatura,2700),emissivos:[em,cupula].filter(Boolean)});
    if(p.cabo){
      const c=p.cabo,cor='#504238',pts=[[x,.95,z-7.5],[x,1.0,2],[x,.6,-2.3],[x,-2,-4.2],[x,-8,-4.2],[c.x,c.y+4,c.z],[c.x,c.y,c.z]];
      for(let i=1;i<pts.length;i++){
        const a=new THREE.Vector3(...pts[i-1]),b=new THREE.Vector3(...pts[i]),v=b.clone().sub(a),len=v.length();
        if(len<.01)continue;
        const m=M.cil(0,0,0,len,.19,cor,{seg:8,sombra:false});
        // O registrador fotométrico executa este catálogo sem criar meshes.
        if(!m)continue;
        m.position.copy(a.clone().add(b).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());
      }
      // Corpo de plugue encaixado, sem pinos expostos. A tomada continua fixa na alvenaria.
      M.cx(c.x-1.6,c.x+1.6,c.y-1.4,c.y+1.4,c.z-2.45,c.z+.25,'#504238',{sombra:false});
    }
  }
});


reg('plafon', { rotulo: 'Plafon', camada: 'iluminacao', colide: false, fixacao: 'teto', etiqueta: 'L',
  dimensoes: p => ({ largura: num(p.diametro, 30), profundidade: num(p.diametro, 30), altura: 4 }),
  construir(M, p, { L, P, A }) { const em = M.emissivo(p.temperatura); if (p.quadrado) M.cx(0, L, 0, A, 0, P, em, { sombra: false }); else M.cil(L / 2, P / 2, 0, A, L / 2, em, { seg: 32, sombra: false });
    M.luz({ tipo: 'foco', x: L / 2, y: -6, z: P / 2, potencia: num(p.potencia, 18), lumens:p.lumens??p.fluxoLuminoso, temperatura: p.temperatura, abertura: 140, sombra: ['DES-L1','LAV-ILUM-TETO'].includes(p.id), emissivos: [em] }); } });
// Difusor branco de sobrepor, para comparar a estética sem especificar produto comercial.
reg('difuso-estudo', {rotulo:'Plafon difuso · estudo',camada:'iluminacao',colide:false,fixacao:'teto',etiqueta:'L',
 dimensoes:p=>({largura:num(p.diametro,35),profundidade:num(p.diametro,35),altura:num(p.espessura,4)}),
 construir(M,p,{L,P,A}){const em=M.emissivo(p.temperatura),x=L/2,z=P/2;M.cil(x,z,.3,A-.3,L/2,'placa-branca',{seg:40,sombra:false});M.cil(x,z,0,.35,L*.47,em,{seg:40,sombra:false});M.luz({tipo:'foco',x,y:-1,z,lumens:p.lumens??p.fluxoLuminoso,temperatura:p.temperatura,abertura:p.abertura,difusa:true,emissivos:[em]});}
});
reg('spot', { rotulo: 'Spot embutido', camada: 'iluminacao', colide: false, fixacao: 'teto', etiqueta: 'S',
  dimensoes: p => ({ largura: num(p.diametro, 9), profundidade: num(p.diametro, 9), altura: 1.2 }),
  construir(M, p, { L, P, A }) { const em = M.emissivo(p.temperatura); if(p.antiofuscante){const x=L/2,z=P/2;M.cil(x,z,.35,A-.35,L/2,'placa-branca',{seg:32,sombra:false});M.cil(x,z,.12,.24,L*.37,'#35332e',{seg:32,sombra:false});M.cil(x,z,0,.13,L*.23,em,{seg:24,sombra:false});}else{M.cil(L / 2, P / 2, 0.4, A - 0.4, L / 2, 'placa-branca', { seg: 20, sombra: false }); M.cil(L / 2, P / 2, 0, 0.5, L * (p.lumens>=1400?.46:.36), em, { seg: 20, sombra: false });}
    M.luz({ tipo: 'foco', x: L / 2, y: -1, z: P / 2, potencia: num(p.potencia, 7), lumens:p.lumens??p.fluxoLuminoso, temperatura: p.temperatura, abertura: p.abertura, emissivos: [em] }); } });
reg('pendente', { rotulo: 'Pendente', camada: 'iluminacao', colide: false, fixacao: 'teto', etiqueta: 'L',
  dimensoes: p => ({ largura: p.modeloPendente==='linear'?num(p.largura,100):num(p.diametro,32), profundidade:p.modeloPendente==='linear'?6:num(p.diametro,32), altura: num(p.queda,90) }),
  construir(M, p, { L, P, A }) { const em = M.emissivo(p.temperatura), hc = Math.min(24, A * 0.4);
    const modelo=p.modeloPendente, x=L/2,z=P/2;
    if(modelo==='cupula-opal121'){
      // Single sculptural opal shade, restrained bronze detailing, concealed diffuser.
      const h=23, bronze='#9a794f', shade='#f4eee2';M.cil(x,z,A-2,2,5,bronze,{seg:32,sombra:false});M.cil(x,z,h+5,A-h-7,.22,'#54483a',{seg:12,sombra:false});M.cil(x,z,h,5,2.5,bronze,{seg:24});
      const rad=[.5,.50,.49,.46,.41,.34,.25,.14];for(let i=0;i<rad.length-1;i++)M.cil(x,z,i*h/7,h/7,L*rad[i],shade,{rTopo:L*rad[i+1],seg:48,sombra:false});M.cil(x,z,0,.55,L*.5,bronze,{seg:48,sombra:false});M.cil(x,z,-.08,.15,L*.465,em,{seg:48,sombra:false});M.luz({tipo:'foco',x,y:-1,z,lumens:p.lumens??p.fluxoLuminoso,temperatura:p.temperatura,abertura:105,emissivos:[em]});return;
    }
    if(modelo==='tecido'){
      const h=18;
      M.cil(x,z,A-2,2,5,'metal-preto',{seg:24,sombra:false});
      M.cil(x,z,h,A-h-2,.24,'metal-preto',{seg:8,sombra:false});
      M.cil(x,z,0,h,L/2,'#d8c7ad',{rTopo:L*.37,seg:40});
      M.cil(x,z,-.08,.16,L*.45,em,{seg:40,sombra:false});
      M.luz({tipo:'foco',x,y:-1,z,lumens:p.lumens??p.fluxoLuminoso,temperatura:p.temperatura,abertura:105,emissivos:[em]});return;
    }
    if(modelo==='vidro'){
      const h=13,wood=6;
      M.cil(x,z,A-2,2,4,'#e4dfd4',{seg:24,sombra:false});
      M.cil(x,z,h+wood,A-h-wood-2,.22,'#d7d1c5',{seg:8,sombra:false});
      M.cil(x,z,h,wood,2.6,'#a77b4a',{seg:24});
      // Curva do sino em vidro opalino, com anéis contíguos.
      const radii=[L*.50,L*.49,L*.46,L*.40,L*.32,L*.23,L*.17];
      for(let i=0;i<radii.length-1;i++)M.cil(x,z,i*h/6,h/6,radii[i],em,{rTopo:radii[i+1],seg:40,sombra:false});
      M.luz({tipo:'foco',x,y:-1,z,lumens:p.lumens??p.fluxoLuminoso,temperatura:p.temperatura,abertura:110,emissivos:[em]});return;
    }
    if(modelo==='linear'){
      for(const xx of [L*.13,L*.87]){
        M.cil(xx,z,A-2,2,3.5,'metal-preto',{seg:20,sombra:false});
        M.cil(xx,z,5,A-7,.18,'#35312d',{seg:8,sombra:false});
      }
      M.cx(0,L,.65,5,0,P,'#a8794c');
      M.cx(1,L-1,0,.65,.7,P-.7,em,{sombra:false});
      for(const xx of [L/6,L/2,L*5/6])M.luz({tipo:'foco',x:xx,y:-1,z,lumens:p.lumens/3,temperatura:p.temperatura,abertura:110,emissivos:xx===L/2?[em]:[]});return;
    }
    M.cil(L / 2, P / 2, A - 2, 2, 5, 'metal-preto', { seg: 14, sombra: false }); M.cil(L / 2, P / 2, hc, A - hc - 2, 0.35, 'metal-preto', { seg: 6, sombra: false });
    M.cil(L / 2, P / 2, 0, hc, L / 2, p.material || 'metal-preto', { rTopo: L * 0.16, seg: 28 }); M.esfera(L / 2, 3.5, P / 2, Math.min(5, L * 0.2), em, { sombra: false });
    M.luz({ tipo: p.lumens?'foco':'ponto', x: L / 2, y: -4, z: P / 2, potencia: num(p.potencia, 12), lumens:p.lumens??p.fluxoLuminoso, abertura:p.abertura, temperatura: p.temperatura, emissivos: [em] }); } });
reg('arandela', { rotulo: 'Arandela', camada: 'iluminacao', colide: false, fixacao: 'parede', ponto: true, etiqueta: 'L',
  dimensoes: () => ({ largura: 12, profundidade: 10, altura: 18, doPiso: 190 }),
  construir(M, p, { L, P, A }) { const em = M.emissivo(p.temperatura); M.cx(2, L - 2, 3, A - 3, 0, 2, p.material || 'metal-preto'); M.cx(0, L, 0, A, 2, P, em, { sombra: false });
    M.luz({ tipo: 'ponto', x: L / 2, y: A / 2, z: P + 6, potencia: num(p.potencia, 7), lumens:p.lumens??p.fluxoLuminoso, temperatura: p.temperatura, emissivos: [em] }); } });
reg('fita-led', { rotulo: 'Fita de LED', camada: 'iluminacao', colide: false, fixacao: 'parede', etiqueta: 'L',
  dimensoes: () => ({ largura: 100, profundidade: 1.2, altura: 1.2, doPiso: 140 }),
  construir(M, p, { L, P, A }) { const em = M.emissivo(p.temperatura); M.cx(0, L, 0, A, 0, P, em, { sombra: false });
    const n = clamp(Math.round(L / 110), 1, 3), w = num(p.potencia, L * 0.1) / n; for (let i = 0; i < n; i++) M.luz({ tipo: 'ponto', x: (L * (i + 0.5)) / n, y: -4, z: P + 6, potencia: w, lumens:Number.isFinite(p.lumens??p.fluxoLuminoso)?(p.lumens??p.fluxoLuminoso)/n:undefined, temperatura: p.temperatura, emissivos: i ? [] : [em] }); } });

// Luz de tarefa com difusor opalino sob armário, sem diodos aparentes.
reg('perfil-embutido', {rotulo:'Perfil com difusor oculto',camada:'iluminacao',colide:false,fixacao:'parede',etiqueta:'L',
 dimensoes:p=>({largura:num(p.largura,40),profundidade:2,altura:.3,doPiso:169.7}),
 construir(M,p,{L,P,A}){const em=M.emissivo(p.temperatura);M.cx(0,L,0,A,0,P,'placa-branca',{sombra:false});M.cx(.4,L-.4,-.06,.05,.2,P-.2,em,{sombra:false});const n=Math.max(2,Math.ceil(L/18));for(let i=0;i<n;i++)M.luz({tipo:'foco',x:L*(i+.5)/n,y:-1,z:P/2,potencia:num(p.potencia,4)/n,lumens:Number.isFinite(p.lumens??p.fluxoLuminoso)?(p.lumens??p.fluxoLuminoso)/n:undefined,temperatura:p.temperatura,abertura:100,emissivos:i?[]:[em]});}
});
// ---------- HIDRÁULICA ----------
reg('ponto-agua', { rotulo: 'Ponto de água', camada: 'hidraulica', colide: false, ponto: true, fixacao: 'parede', etiqueta: 'A',
  dimensoes: () => ({ largura: 6, profundidade: 3, altura: 6, doPiso: 60 }),
  construir(M, p, { L, P, A }) { M.cilZ(L / 2, A / 2, 0, 0.6, L / 2, 'inox', { seg: 16, sombra: false }); M.cilZ(L / 2, A / 2, 0.6, P - 0.6, 1.3, p.agua === 'quente' ? '#c8412c' : '#2f6fb0', { seg: 12, sombra: false }); } });
reg('ponto-esgoto', { rotulo: 'Ponto de esgoto', camada: 'hidraulica', colide: false, ponto: true, fixacao: 'parede', etiqueta: 'E',
  dimensoes: p => ({ largura: num(p.diametro, 50) / 10 + 2, profundidade: 3, altura: num(p.diametro, 50) / 10 + 2, doPiso: 45 }),
  construir(M, p, { L, P, A }) { M.cilZ(L / 2, A / 2, 0, P, L / 2 - 1, '#7a6a55', { seg: 16, sombra: false }); M.cilZ(L / 2, A / 2, P - 0.3, 0.35, L / 2 - 1.6, '#2b2622', { seg: 16, sombra: false }); } });
reg('registro', { rotulo: 'Registro', camada: 'hidraulica', colide: false, ponto: true, fixacao: 'parede', etiqueta: 'R',
  dimensoes: () => ({ largura: 7, profundidade: 6, altura: 7, doPiso: 110 }),
  construir(M, p, { L, P, A }) { M.cilZ(L / 2, A / 2, 0, 1, L / 2, 'inox', { seg: 18, sombra: false }); M.cilZ(L / 2, A / 2, 1, P - 3, 1.2, 'inox', { seg: 10, sombra: false }); M.cx(L / 2 - 3, L / 2 + 3, A / 2 - 0.8, A / 2 + 0.8, P - 2, P, 'inox', { sombra: false }); M.cx(L / 2 - 0.8, L / 2 + 0.8, A / 2 - 3, A / 2 + 3, P - 2, P, 'inox', { sombra: false }); } });
reg('chuveiro', { rotulo: 'Chuveiro', camada: 'hidraulica', colide: false, ponto: true, fixacao: 'parede', etiqueta: 'CH',
  dimensoes: () => ({ largura: 18, profundidade: 34, altura: 12, doPiso: 210 }),
  construir(M, p, { L, P, A }) { M.cilZ(L / 2, A / 2, 0, P - 9, 1, 'inox', { seg: 10 }); M.cil(L / 2, P - 9, A / 2 - 4, 3, 9, 'inox', { seg: 22 }); jatoSimulado(M,'chuveiro',L/2,P-9,-190,A/2-4,.12,24); } });
reg('ralo', { rotulo: 'Ralo', camada: 'hidraulica', colide: false, fixacao: 'pontoPiso', etiqueta: 'RL',
  dimensoes: () => ({ largura: 10, profundidade: 10, altura: 0.6 }),
  construir(M, p, { L, P, A }) { M.cx(0, L, 0, A, 0, P, 'inox', { sombra: false }); for (let i = 1; i < 4; i++) M.cx(1, L - 1, A, A + 0.05, (P * i) / 4 - 0.4, (P * i) / 4 + 0.4, '#222222', { sombra: false }); } });

// Quarto 2: modelos paramétricos de estudo, sem reproduzir marca comercial.
reg('cadeira-office',{rotulo:'Cadeira ergonômica',dimensoes:()=>({largura:68,profundidade:68,altura:120}),construir(M,p,{L,P,A}){
 const m=p.material||'metal-preto',t=p.estofado||'tecido-cinza',cx=L/2,cz=P/2;
 M.cil(cx,cz,9,39,3.2,m,{seg:16});
 for(let i=0;i<5;i++){const a=i*Math.PI*2/5,S=M.sub(cx,0,cz);S.g.rotation.y=a;S.cx(-2.3,2.3,5,9,0,P/2-5,m);S.cil(0,P/2-5,0,5,4,m,{seg:12});}
 M.cx(8,L-8,45,51,9,P-8,t);M.cx(9,L-9,51,A-16,5,11,m);M.cx(13,L-13,58,A-20,10,13,t);
 M.cx(L/2-13,L/2+13,A-16,A,7,15,t);
 for(const x of [4,L-10]){M.cx(x,x+6,49,68,22,28,m);M.cx(x-1,x+7,66,71,15,P-15,m);}
}});
reg('sofa-cama-estudo',{rotulo:'Sofá-cama · estudo de envelope',dimensoes:()=>({largura:195,profundidade:90,altura:85}),construir(M,p,{L,P,A}){
 const m=p.material||'tecido-cru';M.cx(0,L,6,32,0,P,m);for(const x of [5,L-10])for(const z of [5,P-10])M.cx(x,x+5,0,6,z,z+5,'metal-preto');
 if(p.aberto){M.cx(1,L-1,32,45,0,P/2,m);M.cx(1,L-1,32,45,P/2,P,m);for(const z of [5,P/2+5])M.cx(5,42,45,54,z,z+40,'placa-branca');}
 else{M.cx(0,L,32,A,0,19,m);for(const x of [2,L/2+1])M.cx(x,x+L/2-3,32,45,19,P-1,m);for(const x of [5,L/2+3])M.cx(x,x+L/2-8,45,A-5,19,30,m);}
}});
reg('painel-q2',{rotulo:'Painel cenário tecnológico',fixacao:'parede',camada:'decoracao',colide:false,dimensoes:()=>({largura:150,profundidade:3,altura:160}),construir(M,p,{L,P,A}){
 M.cx(0,L,0,A,0,1.2,p.material||'mdf-cinza');
 for(let x=0;x<L*.30-2;x+=5)M.cx(x,x+2.6,0,A,1.2,P,'carvalho-mel-vertical');
 for(let x=L*.84;x<L-2;x+=5)M.cx(x,x+2.6,0,A,1.2,P,'carvalho-mel-vertical');
}});
reg('persiana-q2',{rotulo:'Persiana rolô · linho marfim',fixacao:'parede',camada:'decoracao',colide:false,dimensoes:()=>({largura:140,profundidade:7,altura:140}),material:p=>p.material||'q2-linho-marfim',construir(M,p,{L,P,A}){
 const tecido=p.material||'q2-linho-marfim',acab='q2-persiana-acabamento',top=A-6;
 // Bandô fino, rolo embutido e tampas laterais.
 M.cx(0,L,top,A,0,P,acab);M.cx(.6,L-.6,top-.35,top+.3,P-.5,P,acab);
 for(const x of [0,L-1.2])M.cx(x,x+1.2,top-1,A,0,P,acab);
 // Tecido e barra inferior se movem juntos, mantendo a espessura da barra.
 const S=M.sub(0,top,0),B=M.sub(0,0,0);
 S.cx(1.2,L-1.2,-top+.9,0,P-2.8,P-2.35,tecido,{sombra:false});
 B.cx(.85,L-.85,-.9,.9,P-3.1,P-1.8,acab);
 const ac=M.acao('Persiana',v=>{const f=Math.max(.035,1-v);S.g.scale.y=f;B.g.position.y=top-top*f;},false);
 ac.rotuloFechado='Abrir persiana';ac.rotuloAberto='Fechar persiana';
}});

 // Estante vertical clássica: marcenaria modular de referência, sem iluminação elétrica nova.
reg('estante-classica-q2',{rotulo:'Torre de livros clássica',dimensoes:()=>({largura:35,profundidade:38,altura:250}),material:p=>p.material||'q2-greige',construir(M,p,{L,P,A}){
 const m=p.material||'q2-greige',w='madeira-clara',e=1.8,rod=6,base=75;
 M.cx(0,L,0,rod,0,P-3,m);M.cx(0,e,rod,A,0,P,m);M.cx(L-e,L,rod,A,0,P,m);M.cx(e,L-e,rod,A,0,1.2,w);M.cx(e,L-e,A-e,A,0,P,m);
 M.cx(e,L-e,base-e,base,0,P,w);M.cx(e,L-e,rod+1,base-1,P-1.8,P,m);
 molduraShaker(M,e,L-e,rod+1,base-1,P,1,m);M.esfera(L-6,base-9,P+1.1,1.1,'metal-dourado');
 const rng=semente(p.id||'estante-q2'),cores=['#e9dfcb','#b0a597','#454743','#d7cbb6','#7a776c','#8c694e'];
 for(let i=0;i<5;i++){const y=base+i*(A-base-2)/5;if(i)M.cx(e,L-e,y-e,y,1.2,P-1.5,w);
 let x=e+2;while(x<L-e-4){const bw=Math.min(2.5+rng()*2.5,L-e-x-1),bh=17+rng()*9;if(bw<1)break;M.cx(x,x+bw,y+.1,y+bh,4,Math.min(P-4,18+rng()*6),cores[(i+Math.floor(rng()*cores.length))%cores.length]);M.cx(x+.4,x+bw-.4,y+bh*.65,y+bh*.65+.6,Math.min(P-4,18),Math.min(P-3.7,18.3),'#c5b697',{sombra:false});x+=bw+.5;}
 }
}});