// Raio-X local: cena independente, sem alterar materiais, câmera ou visibilidade da casa.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const TELAS={55:[122,69],65:[145,82],75:[167,94],85:[189,107],98:[218,123]};
const CORES={energia:0xc46a17,dados:0x2479bc,hdmi:0xf3f3e8};
export function dadosRaioX({casa,pecas,tv,pol,elevada}){
  if(tv?.id!=='SUI-TV-COMPARADOR'||!tv.raioxTV)throw Error('TV sem estudo cadastrado');
  const cfg=tv.raioxTV,room=casa.comodos.find(q=>q.id==='suite'),bath=casa.comodos.find(q=>q.id===cfg.vizinho);
  if(!room||!bath)throw Error('Parede não encontrada');
  const W=Math.min(room.x+room.largura,bath.x+bath.largura)-Math.max(room.x,bath.x),H=casa.peDireito,T=bath.z-room.z-room.profundidade;
  const get=id=>{const q=pecas.find(p=>p.id===id);if(!q||q.parede!=='frente'||!Number.isFinite(q.daEsquerda)||!Number.isFinite(q.doPiso))throw Error('Ponto ausente: '+id);return q;};
  const e=cfg.energia.map(get),c=cfg.comunicacao.map(get),z=-cfg.profundidadeEixoCm,x=c[0].daEsquerda,xe=e[0].daEsquerda,y=c[0].doPiso,Y=c[1].doPiso,xd=x-cfg.desvioDadosCm;
  if(T<=0||z>=0||-z+cfg.diametrosMm.hdmi/20>=T||e[1].daEsquerda!==xe||c[1].daEsquerda!==x||e[0].doPiso!==y||e[1].doPiso!==Y||xd<5||xe+6>W||x+6>W||Math.abs(xe-x)<12||Y<=y+25||y<15||Y>H-10)throw Error('Geometria alterada; revisar estudo');
  const paths=[
    {tipo:'energia',d:cfg.diametrosMm.energia,pts:[[xe,0,z],[xe,Y,z]]},
    {tipo:'hdmi',d:cfg.diametrosMm.hdmi,pts:[[x,y,z],[x,Y,z]]},
    {tipo:'dados',d:cfg.diametrosMm.dados,pts:[[xd,0,z],[xd,y-12,z],[xd+3,y-5,z],[x-6,y,z]],curva:true},
    {tipo:'dados',d:cfg.diametrosMm.dados,pts:[[x-6,y,z],[xd+3,y+5,z],[xd,y+15,z],[xd,Y-15,z],[xd+3,Y-5,z],[x-6,Y,z]],curva:true}
  ];
  const n=TELAS[pol]?pol:tv.tv98?98:tv.tvBit1?(tv.tvBit2?85:65):tv.tvBit2?75:55,[w,h]=TELAS[n];
  return {W,H,T,e,c,paths,tv:{x:tv.daEsquerda+tv.largura/2,y:tv.doPiso+((elevada??tv.tvElevada)?10:0)+h/2,w,h,n},cfg};
}
let ativo=null;
export function abrirRaioXTV(args){
  if(ativo)return;
  const d=dadosRaioX(args),dlg=document.createElement('dialog');
  dlg.setAttribute('aria-label','Raio-X da TV da suíte');
  dlg.style.cssText='width:min(960px,94vw);max-width:94vw;max-height:92dvh;padding:0;border:1px solid #64748b;border-radius:12px;background:#f6f8fa;color:#17212b;overflow:auto;box-shadow:0 20px 80px #0008';
  dlg.innerHTML='<div style="padding:12px 16px;display:flex;align-items:center;justify-content:space-between;gap:10px"><div><strong style="font-size:17px">Raio-X · TV da suíte</strong><div style="font-size:12px">Parede de vedação compartilhada com o banheiro · estudo 3D</div></div><button type="button" data-rx="close">Fechar ×</button></div><div data-rx="view" style="height:clamp(260px,50dvh,540px);width:100%;background:#e5ebef;touch-action:none"></div><div style="padding:10px 16px;display:flex;flex-wrap:wrap;gap:12px;align-items:center"><button type="button" data-rx="front">Frente</button><button type="button" data-rx="angle">Perspectiva</button><label><input type="checkbox" data-rx="wall" checked> Parede translúcida</label><label><input type="checkbox" data-rx="screen" checked> Contorno TV</label><label><input type="checkbox" data-rx="energia" checked> <span style="color:#9a4c08">Energia</span></label><label><input type="checkbox" data-rx="dados" checked> <span style="color:#17649e">Dados</span></label><label><input type="checkbox" data-rx="hdmi" checked> PVC HDMI</label></div><div data-rx="info" style="padding:0 16px 14px;font-size:13px;line-height:1.45"></div>';
  const $=s=>dlg.querySelector('[data-rx="'+s+'"]');
  $('info').textContent='Energia Ø '+d.cfg.diametrosMm.energia+' mm (laranja) · Dados Ø '+d.cfg.diametrosMm.dados+' mm (azul) · HDMI PVC Ø '+d.cfg.diametrosMm.hdmi+' mm (branco). Caixas 4×4: x='+d.c[0].daEsquerda+' cm; tomadas: x='+d.e[0].daEsquerda+' cm; alturas '+d.c[0].doPiso+' e '+d.c[1].doPiso+' cm. Parede nominal '+d.T+' cm. TV '+d.tv.n+'″. Arraste para girar e use zoom. '+d.cfg.obs;
  let renderer,controls,observer,scene,closed=false;
  const dispose=()=>{if(closed)return;closed=true;observer?.disconnect();controls?.dispose();const mats=new Set(),geos=new Set(),tex=new Set();scene?.traverse(o=>{if(o.geometry)geos.add(o.geometry);for(const m of (Array.isArray(o.material)?o.material:o.material?[o.material]:[])){mats.add(m);if(m.map)tex.add(m.map);}});geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());tex.forEach(t=>t.dispose());renderer?.dispose();renderer?.forceContextLoss();dlg.remove();ativo=null;};
  try{
    document.body.append(dlg);dlg.showModal();ativo=dlg;
    renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));$('view').append(renderer.domElement);
    renderer.domElement.style.cssText='display:block;width:100%;height:100%;touch-action:none';
    scene=new THREE.Scene();scene.background=new THREE.Color(0xe5ebef);
    const camera=new THREE.PerspectiveCamera(39,1,1,1800);
    controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=false;controls.minDistance=45;controls.maxDistance=1000;
    scene.add(new THREE.HemisphereLight(0xffffff,0x78808a,2));
    const sun=new THREE.DirectionalLight(0xffffff,2.5);sun.position.set(140,320,350);scene.add(sun);
    const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.65,...extra});
    const box=(w,h,t,x,y,z,m,g=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,t),m);o.position.set(x,y,z);g.add(o);return o;};
    const outline=(w,h,t,x,y,z,color,g=scene)=>{const bg=new THREE.BoxGeometry(w,h,t),geo=new THREE.EdgesGeometry(bg);bg.dispose();const o=new THREE.LineSegments(geo,new THREE.LineBasicMaterial({color,transparent:true,opacity:.8}));o.position.set(x,y,z);g.add(o);return o;};
    const wall=new THREE.Group();scene.add(wall);box(d.W,d.H,d.T,d.W/2,d.H/2,-d.T/2,mat(0xb88763,{transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide}),wall).renderOrder=2;outline(d.W,d.H,d.T,d.W/2,d.H/2,-d.T/2,0x9e806b,wall);
    box(d.W,1,55,d.W/2,-.5,12,mat(0xc2c9cb));
    const groups={};for(const k of ['energia','dados','hdmi']){groups[k]=new THREE.Group();scene.add(groups[k]);}
    for(const p of d.paths){const v=p.pts.map(q=>new THREE.Vector3(...q));const curve=p.curva?new THREE.CatmullRomCurve3(v,false,'centripetal'):new THREE.LineCurve3(v[0],v[v.length-1]);const tube=new THREE.Mesh(new THREE.TubeGeometry(curve,p.curva?72:1,p.d/20,20,false),mat(CORES[p.tipo]));groups[p.tipo].add(tube);}
    for(const q of d.e){const x=q.daEsquerda,y=q.doPiso,w=q.orientacao==='horizontal'?11.5:7.5,h=q.orientacao==='horizontal'?7.5:11.5;
      box(w,h,4.5,x,y,-2.25,mat(0xd5a94b,{transparent:true,opacity:.5}),groups.energia);outline(w,h,4.5,x,y,-2.25,0x976012,groups.energia);box(w,h,.8,x,y,.4,mat(0xffffff),groups.energia);
      for(let i=0;i<2;i++){const xx=x+(q.orientacao==='horizontal'?(i-.5)*4.6:0),yy=y+(q.orientacao==='horizontal'?0:(i-.5)*4.1);for(const [dx,dy] of [[-.95,0],[.95,0],[0,-.75]]){const o=new THREE.Mesh(new THREE.SphereGeometry(.24,10,8),mat(0x222222));o.scale.z=.25;o.position.set(xx+dx,yy+dy,.91);groups.energia.add(o);}}}
    const comm=new THREE.Group();scene.add(comm);
    for(const q of d.c){const x=q.daEsquerda,y=q.doPiso;box(12,12,4.5,x,y,-2.25,mat(0x728c96,{transparent:true,opacity:.35}),comm);outline(12,12,4.5,x,y,-2.25,0x344c59,comm);box(12,12,.8,x,y,.4,mat(0xffffff,{transparent:true,opacity:.52}),comm);box(5,1.8,.15,x,y-2,1,mat(0x34434a),comm);box(3,1.4,.15,x,y+2,1,mat(0x34434a),comm);}
    const screen=new THREE.Group();scene.add(screen);outline(d.tv.w,d.tv.h,4.8,d.tv.x,d.tv.y,2.4,0x42566b,screen);box(d.tv.w*.26,d.tv.h*.4,1.3,d.tv.x,d.tv.y,.65,mat(0x34495e,{transparent:true,opacity:.18,depthWrite:false}),screen);
    const label=(t,x,y,z)=>{const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#aab6be';ctx.strokeRect(1,1,510,126);ctx.fillStyle='#17212b';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(t,256,64);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));sp.position.set(x,y,z);sp.scale.set(36,9,1);scene.add(sp);return sp;};
    label(d.c[1].doPiso+' cm',d.c[1].daEsquerda-38,d.c[1].doPiso,3);label(d.c[0].doPiso+' cm',d.c[0].daEsquerda-38,d.c[0].doPiso,3);
    const labHdmi=label('PVC '+d.cfg.diametrosMm.hdmi+' mm',d.c[0].daEsquerda-38,(d.c[0].doPiso+d.c[1].doPiso)/2,4);
    const draw=()=>{if(!closed)renderer.render(scene,camera);};
    const front=()=>{controls.target.set((d.e[0].daEsquerda+d.c[0].daEsquerda)/2,85,-d.T/2);camera.position.copy(controls.target).add(new THREE.Vector3(0,0,Math.max(265,210/camera.aspect)));controls.update();draw();};
    const angle=()=>{controls.target.set(d.W/2,100,-d.T/2);camera.position.copy(controls.target).add(new THREE.Vector3(180,100,Math.max(390,260/camera.aspect)));controls.update();draw();};
    const resize=()=>{const v=$('view');renderer.setSize(Math.max(1,v.clientWidth),Math.max(1,v.clientHeight),false);camera.aspect=Math.max(1,v.clientWidth)/Math.max(1,v.clientHeight);camera.updateProjectionMatrix();draw();};
    controls.addEventListener('change',draw);observer=new ResizeObserver(resize);observer.observe($('view'));resize();front();
    $('front').onclick=front;$('angle').onclick=angle;$('close').onclick=()=>dlg.close();
    for(const k of ['energia','dados','hdmi'])$(k).onchange=()=>{groups[k].visible=$(k).checked;comm.visible=$('dados').checked||$('hdmi').checked;labHdmi.visible=$('hdmi').checked;draw();};
    $('wall').onchange=()=>{wall.visible=$('wall').checked;draw();};$('screen').onchange=()=>{screen.visible=$('screen').checked;draw();};
    dlg.addEventListener('close',dispose,{once:true});
  }catch(e){dispose();throw e;}
}
