// Esquadrias: portas, vãos e janelas.
// Sistema local da abertura (cm):
//   x: 0..largura ao longo da parede (ordem da planta)
//   y: 0 no pé do vão (piso para portas, peitoril para janelas)
//   z: 0 na face da parede do lado do cômodo "dono"; z = espessura do outro lado.
import * as THREE from 'three';
import { num, pontaFinal } from './base.js';
import { ehPortal,layoutPortal,pivoPortal,pontosPivo } from './portal-farmhouse.js?v=104';

export function matrizAbertura(a, r, s) {
  let ox, oz, ax, az;
  switch (a.parede) {
    case 'fundos':   ox = r.x0; oz = s.z0; ax = [1, 0]; az = [0, -1]; break;
    case 'frente':   ox = r.x0; oz = s.z1; ax = [1, 0]; az = [0, 1]; break;
    case 'esquerda': ox = s.x0; oz = r.z0; ax = [0, 1]; az = [-1, 0]; break;
    default:         ox = s.x1; oz = r.z0; ax = [0, 1]; az = [1, 0];
  }
  return new THREE.Matrix4().set(ax[0], 0, az[0], ox, 0, 1, 0, r.y0, ax[1], 0, az[1], oz, 0, 0, 0, 1);
}

// Para que lado a folha abre: -1 = para dentro do cômodo dono, +1 = para o outro lado.
export const ladoQueAbre = a => (a.abrePara === a.comodo || a.abrePara === 'dentro' ? -1 : 1);
export const comprimentoFolha = a => ehPortal(a)?layoutPortal(a).comp:(a.largura - 6) / (num(a.folhas, 1) >= 2 ? 2 : 1);

function folha(M, comp, dir, alt, a) {
  const m = a.material || 'madeira-mel', x0 = Math.min(0, dir * comp), x1 = Math.max(0, dir * comp), esp = 1.75;
  const modelo = a.modelo || 'lisa';
  if (modelo === 'vidro' || modelo === 'vidro-quadriculado') {
    const q = 9;
    M.cx(x0, x0 + q, 0.8, alt, -esp, esp, m); M.cx(x1 - q, x1, 0.8, alt, -esp, esp, m);
    M.cx(x0 + q, x1 - q, 0.8, 0.8 + q * 1.6, -esp, esp, m); M.cx(x0 + q, x1 - q, alt - q, alt, -esp, esp, m);
    M.cx(x0 + q, x1 - q, 0.8 + q * 1.6, alt - q, -0.4, 0.4, 'vidro', { sombra: false });
    if(modelo==='vidro-quadriculado'){
      const xa=x0+q,xb=x1-q,ya=.8+q*1.6,yb=alt-q,b=1.75;
      M.cx((xa+xb)/2-b,(xa+xb)/2+b,ya,yb,-esp,esp,m);
      for(let i=1;i<4;i++){const y=ya+(yb-ya)*i/4;M.cx(xa,xb,y-b,y+b,-esp,esp,m);}
    }
  } else {
    M.cx(x0, x1, 0.8, alt, -esp, esp, m);
    if (modelo === 'almofadada') {
      const b = 9;
      for (const [ya, yb] of [[16, alt * 0.44], [alt * 0.44 + 9, alt - 11]]) for (const s of [-1, 1]) M.cx(x0 + b, x1 - b, ya, yb, s > 0 ? esp : -esp - 0.7, s > 0 ? esp + 0.7 : -esp, m, { sombra: false });
    } else if (modelo === 'ripada') {
      const n = Math.max(3, Math.round(comp / 9));
      for (let i = 0; i < n; i++) { const xa = x0 + (i + 0.2) * (comp / n); for (const s of [-1, 1]) M.cx(xa, xa + (comp / n) * 0.6, 3, alt - 2, s > 0 ? esp : -esp - 0.8, s > 0 ? esp + 0.8 : -esp, m, { sombra: false }); }
    }
  }
  // maçaneta dos dois lados
  const hx = dir * (comp - 6.5);
  M.cilZ(hx, 102, -esp - 4, esp * 2 + 8, 1, 'inox', { seg: 10 });
  for (const s of [-1, 1]) M.cx(Math.min(hx, hx - dir * 11), Math.max(hx, hx - dir * 11), 101.2, 102.8, s > 0 ? esp + 3.2 : -esp - 4.6, s > 0 ? esp + 4.6 : -esp - 3.2, 'inox', { sombra: false });
}

// Portal detalhado: madeira com veios orientados, molduras em relevo e vidro sem travessas.
function portalFarmhouse(M,a,w,t){
 const q=layoutPortal(a),{W,H,E,J,f,lo,hi,top,base,folhas,comp}=q,mat=a.material,mh=a.portal.materialHorizontal,metal=a.portal.metal,sz=ladoQueAbre(a),zc=sz>0?t:0;
 const cx=(x0,x1,y0,y1,z0,z1,m=mat,o={})=>M.cx(x0,x1,y0,y1,z0,z1,m,o);
 const mold=(S,x0,x1,y0,y1,z0,z1,b)=>{S.cx(x0,x0+b,y0,y1,z0,z1,mat);S.cx(x1-b,x1,y0,y1,z0,z1,mat);S.cx(x0+b,x1-b,y0,y0+b,z0,z1,mh);S.cx(x0+b,x1-b,y1-b,y1,z0,z1,mh);};
 cx(0,E,0,H,-1,t+1);cx(W-E,W,0,H,-1,t+1);cx(E,W-E,H-E,H,-1,t+1,mh);
 for(const side of [-1,1])for(const [b,d,off] of [[6,1.6,0],[4.3,1.15,1.6],[2.4,.85,2.75],[.9,.5,3.6]]){const face=side<0?0:t,z0=face+side*off,z1=face+side*(off+d),zl=Math.min(z0,z1),zh=Math.max(z0,z1);cx(-b,0,0,H+b,zl,zh);cx(W,W+b,0,H+b,zl,zh);cx(0,W,H,H+b,zl,zh,mh);}
 cx(0,W,0,base,-1,t+2,"granito-preto");for(const x of [f,W-f])cx(x-J/2,x+J/2,base,top,-1,t+1);cx(E,W-E,top,top+3,-1,t+1,mh);
 for(const [x0,x1,y0,y1] of q.vidros.slice(0,q.nFixos)){const side=y0<top-10,xa=x0-(side?4:1),xb=x1+(side?4:1),ya=y0-(side?13.8:1),yb=y1+(side?7:1);cx(xa,x0,ya,yb,zc-2.25,zc+2.25);cx(x1,xb,ya,yb,zc-2.25,zc+2.25);cx(x0,x1,ya,y0,zc-2.25,zc+2.25,mh);cx(x0,x1,y1,yb,zc-2.25,zc+2.25,mh);cx(x0,x1,y0,y1,zc-.4,zc+.4,'vidro',{sombra:false});for(const sign of [-1,1]){const z=zc+sign*2.25;mold(M,x0-.6,x1+.6,y0-.6,y1+.6,Math.min(z,z+sign*.65),Math.max(z,z+sign*.65),.8);}}
 const tw=(W-2*E-3*J)/4;if(a.portal.bandeira>0)for(let i=1;i<4;i++){const x=E+i*tw+(i-1)*J;cx(x,x+J,top+3,H-E,-1,t+1);}
 function painel(S,x0,x1,y0,y1){for(const sign of [-1,1]){const mm=(a,b)=>[Math.min(sign*a,sign*b),Math.max(sign*a,sign*b)];const [p0,p1]=mm(2.25,2.58);S.cx(x0+2.6,x1-2.6,y0+2.6,y1-2.6,p0,p1,'portal-painel-mel');for(const [inset,depth,thick,b] of [[0,2.25,.75,1],[.8,3,.65,1],[1.7,2.5,.55,1]]){const [z0,z1]=mm(depth,depth+thick);mold(S,x0+inset,x1-inset,y0+inset,y1-inset,z0,z1,b);}}}
 function ferragem(S,x,dir,principal){for(const sign of [-1,1]){const z=sign*2.4;S.cx(x-1.4,x+1.4,91,114,Math.min(z,z+sign*.65),Math.max(z,z+sign*.65),metal);S.cilZ(x,111,Math.min(z,z+sign*1.1),1.1,1.1,metal,{seg:16});if(principal){for(const yy of [94,105])S.cilZ(x,yy,Math.min(z,z+sign*4.7),4.7,.8,metal,{seg:16});S.cx(x-.65,x+.65,94,105,Math.min(z+sign*3.7,z+sign*5),Math.max(z+sign*3.7,z+sign*5),metal);S.cilZ(x,118,Math.min(z,z+sign*1),1,1.7,metal,{seg:18});}else{S.cilZ(x,101,Math.min(z,z+sign*3.7),3.7,.8,metal,{seg:16});S.cx(Math.min(x,x-dir*8),Math.max(x,x-dir*8),100.4,101.6,Math.min(z+sign*3,z+sign*4.4),Math.max(z+sign*3,z+sign*4.4),metal);}}}
 const pivo=pivoPortal(a),pivos=pivo?[[pivo.x,-1]]:folhas===2?[[lo,1],[hi,-1]]:[[a.dobradica==='direita'?hi:lo,a.dobradica==='direita'?-1:1]],mov=[],arcos=[],ang=(a.angulo||90)*Math.PI/180;
 for(const [px,dir] of pivos){const pivot=pivo?pivo.z:sz>0?t+8:-7,off=zc-pivot,S=M.sub(px,0,pivot),leaf=S.sub(0,0,off),x0=pivo?-pivo.longo:Math.min(0,dir*comp),x1=pivo?pivo.recuo:Math.max(0,dir*comp),yt=top-.5;
 if(a.portal.centro==='almofadas'){leaf.cx(x0,x1,base,yt,-2.25,2.25,mat);const mid=(x0+x1)/2;for(const [xa,xb] of [[x0+8,mid-3],[mid+3,x1-8]])for(const [ya,yb] of [[12,77],[87,yt-9]])painel(leaf,xa,xb,ya,yb);}
 else{leaf.cx(x0,x0+7,base,yt,-2.25,2.25,mat);leaf.cx(x1-7,x1,base,yt,-2.25,2.25,mat);leaf.cx(x0+7,x1-7,base,49,-2.25,2.25,mh);leaf.cx(x0+7,x1-7,yt-8.5,yt,-2.25,2.25,mh);leaf.cx(x0+7,x1-7,49,top-9,-.4,.4,'vidro',{sombra:false});painel(leaf,x0+9,x1-9,10,42);for(const sign of [-1,1]){const z=sign*2.25;mold(leaf,x0+6.4,x1-6.4,48.4,top-8.4,Math.min(z,z+sign*.75),Math.max(z,z+sign*.75),1);}}
 ferragem(leaf,pivo?x0+4.5:dir*(comp-4.5),dir,folhas===1);if(pivo){M.cil(px,pivot,0,base,1.3,metal,{seg:16});M.cil(px,pivot,yt,top+2-yt,1.3,metal,{seg:16});}else for(const y of [20,Math.round(top/2),top-22]){M.cil(px,pivot,y,5,.7,metal,{seg:16});S.cx(-.7,.7,y+.6,y+4.2,Math.min(0,off),Math.max(0,off),metal);}
 mov.push(v=>{S.g.rotation.y=-dir*sz*ang*v;});if(pivo){for(const k of [0,1]){const pts=[[px,pivot]];for(let i=32;i>=0;i--)pts.push(pontosPivo(a,i/32)[k]);arcos.push(pts);}continue;}const pts=[[px,pivot]];for(let i=32;i>=0;i--){const b=i/32*ang;pts.push([px+dir*comp*Math.cos(b)-dir*sz*off*Math.sin(b),pivot+sz*comp*Math.sin(b)+off*Math.cos(b)]);}arcos.push(pts);}
 const act=M.acao(folhas===2?'Folhas centrais':'Folha principal',v=>mov.forEach(fn=>fn(v)),a.estado==='aberta');act.rotuloFechado=folhas===2?'Abrir as duas folhas':'Abrir porta principal';act.rotuloAberto='Fechar porta';
 // Par de lanternas clássicas, apenas decorativo.
 if(a.portal.arandelas)for(const x of [-27,W+27]){const S=M.sub(x,150,t+1),black='metal-preto',z=13;S.cx(-3.5,3.5,-20,10,0,2,black);S.cilZ(0,-8,1,13,1.2,black,{seg:12});S.cil(0,z,-21,3,2.8,black,{rTopo:1.1,seg:12});S.cil(0,z,-18,5,1.2,black,{seg:12});S.cil(0,z,-13,2,5.9,black,{seg:4});S.cil(0,z,-11,25,5.8,'vidro',{rTopo:8.1,seg:4,sombra:false});for(const dx of [-1,1])for(const dz of [-1,1]){const bar=S.cx(dx*4-.45,dx*4+.45,-11,14,z+dz*4-.45,z+dz*4+.45,black);if(bar)bar.rotation.z=-dx*.07;}S.cil(0,z,14,2,8.5,black,{seg:4});S.cil(0,z,16,7,8.5,black,{rTopo:2,seg:4});S.esfera(0,24,z,2,black);S.cil(0,z,-8,8,1.4,black,{seg:12});S.esfera(0,2,z,1.8,'portal-lampada',{escala:[.7,1.7,.7],sombra:false});}
 // Composição externa inspirada na referência: vasos de pedra, folhas e flores claras, capacho com borda.
 if(a.portal.decoracao){
   const lateral=a.id==='P2',dist=lateral?112:48,potX=lateral?34:35;
   for(const [i,x] of (a.portal.vasos===false?[]:[-potX,W+potX]).entries()){
     const S=M.sub(x,0,t+dist),pot='portal-vaso';let seed=(i+1)*1729+(lateral?17:0);
     const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
     // Silhueta de vaso bojudo em camadas, aro e terra.
     S.cil(0,0,0,3,10,pot,{rTopo:12,seg:24});S.cil(0,0,3,12,12,pot,{rTopo:16.5,seg:24});S.cil(0,0,15,13,16.5,pot,{rTopo:15,seg:24});S.cil(0,0,28,4,15,pot,{rTopo:13.5,seg:24});S.cil(0,0,32,3,14,pot,{rTopo:14.5,seg:24});S.cil(0,0,34.8,.5,12.5,'#534635',{seg:20});
     for(let n=0;n<19;n++){const phi=n*2.39996,rad=4+r()*9,y=37+r()*19,xx=Math.cos(phi)*rad,zz=Math.sin(phi)*rad;const leaf=S.esfera(xx,y,zz,4.8,n%3?'portal-folha-escura':'portal-folha-clara',{escala:[1.15,.36,.67]});leaf.rotation.y=phi;leaf.rotation.z=(r()-.5)*.7;}
     for(let n=0;n<7;n++){const phi=n*2.39996,rad=n===0?0:9+r()*2,y=55+r()*7,xx=Math.cos(phi)*rad,zz=Math.sin(phi)*rad;S.cil(xx*.5,zz*.5,35,y-35,0.38,'portal-folha-escura',{seg:6});for(let k=0;k<7;k++){const ph=k*2.39996,rr=k===0?0:3.1;S.esfera(xx+Math.cos(ph)*rr,y+(k%3)*.8,zz+Math.sin(ph)*rr,2.5,'portal-flor',{escala:[1,.82,1],sombra:false});}}
   }
   const mw=lateral?126:116,x0=(W-mw)/2,x1=(W+mw)/2,z0=t+11,z1=t+62;
   cx(x0,x1,.05,.65,z0,z1,'portal-capacho',{sombra:false});for(const [xa,xb,za,zb] of [[x0,x0+2,z0,z1],[x1-2,x1,z0,z1],[x0+2,x1-2,z0,z0+2],[x0+2,x1-2,z1-2,z1]])cx(xa,xb,.65,.88,za,zb,'metal-preto',{sombra:false});
 }
 return arcos;
}

// Constrói a esquadria. Devolve os pontos do arco de abertura (para o desenho no piso).
export function construirAbertura(M, a, w, t) {
  const h = num(a.altura, a.tipo === 'janela' ? 120 : 210), arcos = [];
  if (a.tipo === 'vao') return arcos;
  if (ehPortal(a)) return portalFarmhouse(M,a,w,t);

  if (a.tipo === 'janela') {
    const q = 4, mq = a.material || 'aluminio', modelo = a.modelo || 'correr', zc = t / 2;
    M.cx(0, w, 0, q, zc - 4, zc + 4, mq); M.cx(0, w, h - q, h, zc - 4, zc + 4, mq);
    M.cx(0, q, q, h - q, zc - 4, zc + 4, mq); M.cx(w - q, w, q, h - q, zc - 4, zc + 4, mq);
    M.cx(-2, w + 2, -2.5, 0, -1, t + 3.5, a.materialPeitoril || 'granito-cinza');                       // peitoril de pedra
    // Guarnição exclusiva da janela frontal; o granito permanece aparente.
    if(a.molduraExterna){
      const f=a.molduraExterna,b=f.largura,d=f.espessura,mv=f.materialVertical,mh=f.materialHorizontal;
      const z0=t,z1=t+d;
      M.cx(-b,0,-2.5,h,z0,z1,mv);
      M.cx(w,w+b,-2.5,h,z0,z1,mv);
      M.cx(-b,w+b,h,h+b,z0,z1,mh);
      M.cx(-b,w+b,-2.5-b,-2.5,z0,z1,mh);
    }
    if (modelo === 'correr') {
      const meio = w / 2;
      M.cx(q, meio + 2, q, h - q, zc - 2.2, zc - 1.6, 'vidro', { sombra: false });
      M.cx(meio - 1.5, meio + 1.5, q, h - q, zc - 2.8, zc - 1, mq);
      const s = M.sub(0, 0, 0);
      s.cx(meio - 2, w - q, q, h - q, zc + 1.6, zc + 2.2, 'vidro', { sombra: false });
      s.cx(meio - 2, meio + 1, q, h - q, zc + 1, zc + 2.8, mq);
      M.acao('Abrir janela', v => { s.g.position.x = -(meio - q - 2) * v; }, a.estado === 'aberta');
    } else if (modelo === 'basculante') {
      M.cx(q, w - q, q, h - q, zc - 0.3, zc + 0.3, 'vidro', { sombra: false });
      for (let i = 1; i < 3; i++) M.cx(q, w - q, q + ((h - 2 * q) * i) / 3 - 0.7, q + ((h - 2 * q) * i) / 3 + 0.7, zc - 1.5, zc + 1.5, mq);
    } else if (modelo === 'veneziana') {
      const n = Math.round((h - 2 * q) / 6);
      for (let i = 0; i < n; i++) { const y = q + i * ((h - 2 * q) / n); M.cx(q, w - q, y + 0.6, y + 4.2, zc - 0.8, zc + 0.8, a.material || 'madeira-mel'); }
      M.cx(w / 2 - 1.5, w / 2 + 1.5, q, h - q, zc - 1.6, zc + 1.6, a.material || 'madeira-mel');
    } else {
      M.cx(q, w - q, q, h - q, zc - 0.3, zc + 0.3, 'vidro', { sombra: false });
    }
    return arcos;
  }

  // PORTA: batente e guarnição
  const e = 3, mm = a.marco || a.material || 'madeira-mel';
  M.cx(0, e, 0, h, -0.8, t + 0.8, mm); M.cx(w - e, w, 0, h, -0.8, t + 0.8, mm); M.cx(e, w - e, h - e, h, -0.8, t + 0.8, mm);
  for (const [za, zb] of [[-1.6, -0.8], [t + 0.8, t + 1.6]]) { M.cx(-5, 0, 0, h + 5, za, zb, mm, { sombra: false }); M.cx(w, w + 5, 0, h + 5, za, zb, mm, { sombra: false }); M.cx(0, w, h, h + 5, za, zb, mm, { sombra: false }); }
  const aberta = a.estado !== 'fechada';

  if (a.modelo === 'correr') {
    const lado = a.lado === a.comodo || a.lado === 'dentro' ? -1 : 1, zc = lado < 0 ? -4.6 : t + 4.6;
    const dir = pontaFinal(a.correPara) ? 1 : -1, curso = num(a.cursoCorrer, w + 4), comp = w + 10;
    if(a.estiloCorrer==='lisa-sanefa-madeira'){
      const mi=a.material||'madeira-mel', ms=a.sanefa?.material||mi;
      const xa=dir>0?-5:-5-curso, xb=dir>0?w+5+curso:w+5, hh=num(a.sanefa?.altura,12);
      // Trilho e roldanas permanecem atrás da sanefa, não visíveis pela frente.
      M.cx(xa,xb,h+5,h+9,zc-2.2,zc+2.2,'metal-preto');
      const face=zc+lado*4.0,outer=face+lado*1.8;
      M.cx(xa,xb,h+1,h+1+hh,Math.min(face,outer),Math.max(face,outer),ms);
      const wall=lado<0?-.8:t+.8;
      M.cx(xa,xa+1.8,h+1,h+1+hh,Math.min(wall,outer),Math.max(wall,outer),ms);
      M.cx(xb-1.8,xb,h+1,h+1+hh,Math.min(wall,outer),Math.max(wall,outer),ms);
      M.cx(xa,xb,h+hh-0.8,h+1+hh,Math.min(wall,outer),Math.max(wall,outer),ms);
      const s=M.sub(-5,0,zc), px=dir>0?9:comp-9, pw=2.8, ph=10.5, py=101.5;
      // Folha de 3,5 cm com núcleo e duas reentrâncias reais para puxadores concha.
      s.cx(0,comp,1,h+4,-.55,.55,mi);
      for(const side of [-1,1]){
        const z0=side<0?-1.75:.55,z1=side<0?-.55:1.75;
        s.cx(0,px-pw/2,1,h+4,z0,z1,mi);
        s.cx(px+pw/2,comp,1,h+4,z0,z1,mi);
        s.cx(px-pw/2,px+pw/2,1,py-ph/2,z0,z1,mi);
        s.cx(px-pw/2,px+pw/2,py+ph/2,h+4,z0,z1,mi);
        // Fundo escuro recuado e aro acetinado nivelado com a folha.
        const recess=side*.60, rim=side*1.72;
        s.cx(px-pw/2,px+pw/2,py-ph/2,py+ph/2,Math.min(recess,recess+side*.12),Math.max(recess,recess+side*.12),'#343638',{sombra:false});
        const rz0=Math.min(rim,rim+side*.13),rz1=Math.max(rim,rim+side*.13),b=.32;
        s.cx(px-pw/2-b,px-pw/2+b,py-ph/2,py+ph/2,rz0,rz1,'inox',{sombra:false});
        s.cx(px+pw/2-b,px+pw/2+b,py-ph/2,py+ph/2,rz0,rz1,'inox',{sombra:false});
        s.cx(px-pw/2-b,px+pw/2+b,py-ph/2-b,py-ph/2+b,rz0,rz1,'inox',{sombra:false});
        s.cx(px-pw/2-b,px+pw/2+b,py+ph/2-b,py+ph/2+b,rz0,rz1,'inox',{sombra:false});
      }
      for(const x of [14,comp-14])s.cil(x,0,h+3,4,3,'metal-preto',{seg:16,sombra:false});
      // Guia baixa na extremidade da abertura, sem trilho contínuo no piso.
      const gx=dir>0?w+2:-2;M.cx(gx-1.4,gx+1.4,.1,1.1,zc-2.15,zc+2.15,'metal-preto',{sombra:false});
      M.acao('Abrir porta',v=>{s.g.position.x=-5+dir*curso*v;},aberta);
      return arcos;
    }
    M.cx(dir > 0 ? -5 : -5 - curso, dir > 0 ? w + 5 + curso : w + 5, h + 5, h + 9, zc - 2.4, zc + 2.4, 'metal-preto');   // trilho
    const s = M.sub(-5, 0, zc);
    s.cx(0, comp, 1, h + 4, -1.75, 1.75, a.material || 'madeira-mel');
    for (const k of [-1, 1]) s.cx(dir > 0 ? 6 : comp - 8, dir > 0 ? 8 : comp - 6, 92, 122, k > 0 ? 1.75 : -4, k > 0 ? 4 : -1.75, 'metal-preto', { sombra: false });
    for (const x of [14, comp - 14]) s.cil(x, 0, h + 3, 4, 3, 'metal-preto', { seg: 12, sombra: false });
    M.acao('Abrir porta', v => { s.g.position.x = -5 + dir * curso * v; }, aberta);
    return arcos;
  }

  const sz = ladoQueAbre(a), zf = sz < 0 ? 1.75 : t - 1.75, vao = w - 2 * e, alt = h - e - 0.4;
  const ang = (num(a.angulo, 90) * Math.PI) / 180, mov = [];
  const pivos = num(a.folhas, 1) >= 2 ? [[e, 1, vao / 2 - 0.2], [w - e, -1, vao / 2 - 0.2]] : [pontaFinal(a.dobradica) ? [w - e, -1, vao - 0.4] : [e, 1, vao - 0.4]];
  for (const [px, dir, comp] of pivos) {
    // Eixo deslocado opcional para estudo de abertura ampla. Folha mantém o plano fechado.
    const pivot=a.eixoGiroInterno&&sz<0?-a.eixoGiroInterno:zf,off=zf-pivot;
    const s = M.sub(px, 0, pivot), leaf=off? s.sub(0,0,off):s;
    folha(leaf, comp, dir, alt, a);
    if(off)for(const y of [22,105,184]){M.cil(px,pivot,y,5,.65,'inox',{seg:12});s.cx(-.6,.6,y+.8,y+3.8,0,off,'inox',{sombra:false});}
    mov.push(v => { s.g.rotation.y = -dir * sz * ang * v; });
    const pts = [[px, pivot]];
    for (let i = 28; i >= 0; i--) { const f = (i / 28) * ang; pts.push([px + dir * comp * Math.cos(f)-dir*sz*off*Math.sin(f), pivot + sz * comp * Math.sin(f)+off*Math.cos(f)]); }
    arcos.push(pts);
  }
  M.acao('Abrir porta', v => mov.forEach(f => f(v)), aberta);
  return arcos;
}
