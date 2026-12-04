// Caminhada: medidas em cm, corpo de 175 cm, colisões aproximadas.
import {ehPortal,layoutPortal,pivoPortal} from './portal-farmhouse.js?v=76';
export const ALTURA=175,RAIO=18;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const toca=(x,z,r,b)=>Math.hypot(x-clamp(x,b.x0,b.x1),z-clamp(z,b.z0,b.z1))<r;
export function livre(P,x,z,r=RAIO,y0=0,y1=ALTURA){
 const m=P.malha,X=m.X,Z=m.Z;
 if(x<X[0]-100||x>X.at(-1)+100||z<Z[0]-100||z>Z.at(-1)+100)return false;
 for(let i=0;i<X.length-1;i++){if(X[i+1]<x-r||X[i]>x+r)continue;for(let j=0;j<Z.length-1;j++){
  if(Z[j+1]<z-r||Z[j]>z+r)continue;const c=m.cel[i][j];if(c.tipo!=='parede'||!toca(x,z,r,{x0:X[i],x1:X[i+1],z0:Z[j],z1:Z[j+1]}))continue;
  if(!c.vao||(c.vao.y0>0&&y0<c.vao.y0)||y1>c.vao.y1)return false;
 }}
 for(const ab of P.aberturas||[]){if(ab.a.tipo!=='porta')continue;const ac=ab.g.userData.acoes?.[0],p=pivoPortal(ab.a);if(p){const q=layoutPortal(ab.a),b=ab.r;if(y0<q.top){for(const [i,j] of [[0,q.lo],[q.hi,q.W]])if(toca(x,z,r,{...b,x0:b.x0+i,x1:b.x0+j}))return false;const a=p.angulo*(ac?.v||0),c=Math.cos(a),s=Math.sin(a),dx=x-b.x0-p.x,dz=z-b.z0-p.z,lx=c*dx+s*dz,lz=-s*dx+c*dz;if(toca(lx,lz,r,{x0:-p.longo,x1:p.recuo,z0:-p.esp,z1:p.esp}))return false;}if(y1>q.top-.5&&toca(x,z,r,b))return false;continue;}if((!ac||ac.v<.96)&&toca(x,z,r,ab.r)&&y0<ab.r.y1)return false;if(ehPortal(ab.a)&&ac?.v>=.96){const q=layoutPortal(ab.a),b=ab.r,vertical=['direita','esquerda'].includes(ab.a.parede);for(const [i,j] of [[0,q.lo],[q.hi,q.W]]){const k=vertical?{...b,z0:b.z0+i,z1:b.z0+j}:{...b,x0:b.x0+i,x1:b.x0+j};if(toca(x,z,r,k)&&y0<b.y1)return false;}if(y1>q.top-.5&&toca(x,z,r,b))return false;}}
 for(const s of m.salas){if(x<s.x0-r||x>s.x1+r||z<s.z0-r||z>s.z1+r)continue;
  for(const q of P.res[s.id]||[]){const e=q.env;if(!e||!q.def?.colide||q.def.camada!=='moveis'||e.y1<=y0+1||e.y0>=y1-1)continue;
   if(toca(x,z,r,{x0:s.x+e.x0,x1:s.x+e.x1,z0:s.z+e.z0,z1:s.z+e.z1}))return false;
  }
 }return true;
}
export function nascimento(P,id,altura=ALTURA){
 const s=P.malha.porId[id];if(!s)return null;const cx=(s.x0+s.x1)/2,cz=(s.z0+s.z1)/2,pts=[{x:cx,z:cz}];
 for(let x=s.x0+20;x<=s.x1-20;x+=15)for(let z=s.z0+20;z<=s.z1-20;z+=15)pts.push({x,z});
 pts.sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz));
 return pts.find(p=>livre(P,p.x,p.z,RAIO,0,altura))||null;
}
// Primeira pessoa: nenhum avatar ou textura corporal é criado.
export function eixoJoystick(dx,dy,r=42){
 const len=Math.hypot(dx,dy),f=Math.min(1,len/r),mag=f<.12?0:(f-.12)/.88;
 return {x:len?dx/len*mag:0,y:len?dy/len*mag:0,px:len?dx/len*Math.min(len,r):0,py:len?dy/len*Math.min(len,r):0};
}
export function deslocamento(yaw,f,l,speed,dt){
 const n=Math.max(1,Math.hypot(f,l));return {dx:(Math.sin(yaw)*f-Math.cos(yaw)*l)*speed*dt/n,dz:(Math.cos(yaw)*f+Math.sin(yaw)*l)*speed*dt/n};
}
export function criarCaminhada({THREE,P,camera,tela,U,pedir,acionar,onLocal,onAviso,onInteragir,onNivelar}){
 const keys=new Set(),hud=document.querySelector('#hudWalk'),local=document.querySelector('#walkLocal'),joy=document.querySelector('#walkJoy'),knob=document.querySelector('#walkKnob'),altBtn=hud.querySelector('[data-walk=altura]'),locSel=document.querySelector('#walkDestino');
 let ativo=false,x=0,z=0,yaw=0,pitch=0,ultimo=0,drag=null,jid=null,jx=0,jy=0,altura=157,salaAtual=null,olharMudou=false;
 const map={w:'frente',arrowup:'frente',s:'tras',arrowdown:'tras',a:'esquerda',arrowleft:'esquerda',d:'direita',arrowright:'direita',q:'giraE',r:'giraD',e:'interagir',f:'porta',pageup:'cima',pagedown:'baixo',shift:'rapido'};
 function porta(){
  let melhor=null,dist=135;for(const ab of P.aberturas||[]){if(ab.a.tipo!=='porta'||!ab.g.userData.acoes?.length)continue;
   const r=ab.r,d=Math.hypot(x-(r.x0+r.x1)/2,z-(r.z0+r.z1)/2);if(d<dist){dist=d;melhor=ab;}}
  if(melhor){acionar(melhor.g.userData.acoes[0]);onAviso(melhor.a.nome||melhor.a.id);}else onAviso('Aproxime-se de uma porta.');
 }
 const campo=e=>/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)||e.target?.isContentEditable;
 function zerar(){const did=drag?.id,joystickId=jid;keys.clear();drag=null;jid=null;jx=jy=0;olharMudou=false;knob.style.transform='translate(-50%,-50%)';ultimo=0;for(const [el,id] of [[tela,did],[joy,joystickId]])if(id!=null){try{if(el.hasPointerCapture(id))el.releasePointerCapture(id);}catch{}}}
 window.addEventListener('keydown',e=>{if(!ativo||campo(e)||e.ctrlKey||e.metaKey||e.altKey)return;const k=map[e.key.toLowerCase()];if(!k)return;e.preventDefault();if(k==='porta'||k==='interagir'){if(!e.repeat)(k==='porta'?porta():onInteragir());return;}keys.add(k);pedir();});
 window.addEventListener('keyup',e=>{if(keys.delete(map[e.key.toLowerCase()])&&ativo)pedir();});
 window.addEventListener('blur',zerar);document.addEventListener('visibilitychange',()=>{if(document.hidden)zerar();});
 function joyMove(e){const r=joy.getBoundingClientRect(),j=eixoJoystick(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2,r.width*.33);jx=j.x;jy=j.y;knob.style.transform='translate(calc(-50% + '+j.px+'px),calc(-50% + '+j.py+'px))';pedir();}
 joy.addEventListener('pointerdown',e=>{if(!ativo||jid!==null)return;e.preventDefault();jid=e.pointerId;joy.setPointerCapture(jid);joyMove(e);});
 joy.addEventListener('pointermove',e=>{if(e.pointerId===jid)joyMove(e);});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])joy.addEventListener(n,e=>{if(e.pointerId!==jid)return;jid=null;jx=jy=0;knob.style.transform='translate(-50%,-50%)';pedir();});
 // Um dedo no joystick e outro na cena: controles independentes.
 tela.addEventListener('pointerdown',e=>{if(!ativo||drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{tela.setPointerCapture(e.pointerId);}catch{}});
 tela.addEventListener('pointermove',e=>{if(!ativo||drag?.id!==e.pointerId)return;
  const sens=e.pointerType==='touch'?.006:.0045;yaw-=(e.clientX-drag.x)*sens;pitch=clamp(pitch-(e.clientY-drag.y)*sens,-1.50,1.50);drag.x=e.clientX;drag.y=e.clientY;olharMudou=true;pedir();});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])tela.addEventListener(n,e=>{if(drag?.id===e.pointerId)drag=null;});
 for(const b of hud.querySelectorAll('[data-walk]')){
  b.addEventListener('click',()=>{if(!ativo)return;const k=b.dataset.walk;
   if(k==='porta')porta();else if(k==='interagir')onInteragir();else if(k==='nivel'){zerar();pitch=0;onNivelar?.();cam();pedir();}
   else if(k==='altura'){const alt=altura===157?175:157;if(!livre(P,x,z,RAIO,0,alt)){onAviso('Sem espaço livre para essa altura.');return;}altura=alt;atualizaAltura();pedir();}
  });
 }
 function atualizaAltura(){altBtn.textContent=altura===157?'Luiza · 1,57 m':'Douglas · 1,75 m';}
 function cam(){
  camera.position.set(x*U,(altura-12)*U,z*U);
  const cp=Math.cos(pitch),dir=new THREE.Vector3(Math.sin(yaw)*cp,Math.sin(pitch),Math.cos(yaw)*cp);
  camera.lookAt(camera.position.clone().add(dir));camera.updateMatrixWorld(true);
  const s=P.malha.salas.find(s=>x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1);
  if((s?.id||null)!==salaAtual){salaAtual=s?.id||null;local.textContent=s?.nome||'Área externa';if(s)locSel.value=s.id;onLocal(salaAtual);}
 }
 function ir(id){const p=nascimento(P,id,altura);if(!p){onAviso('Sem espaço livre para iniciar neste cômodo.');return false;}zerar();x=p.x;z=p.z;pitch=0;yaw=0;salaAtual=null;cam();pedir();return true;}
 locSel.addEventListener('change',()=>{if(ativo&&!ir(locSel.value)&&salaAtual)locSel.value=salaAtual;});
 return {get ativo(){return ativo;},get emMovimento(){return ativo&&(keys.size>0||Math.abs(jx)+Math.abs(jy)>.001);},get pos(){return {x,z,altura};},
  start(id){locSel.replaceChildren(...P.malha.salas.map(s=>{const o=document.createElement('option');o.value=s.id;o.textContent=s.nome;return o;}));
   if(!ir(id))return false;ativo=true;hud.hidden=false;document.body.classList.add('primeira-pessoa');atualizaAltura();pedir();return true;},
  stop(){ativo=false;zerar();hud.hidden=true;document.body.classList.remove('primeira-pessoa');},
  tick(t){if(!ativo)return false;const moving=keys.size>0||Math.abs(jx)+Math.abs(jy)>.001||olharMudou;olharMudou=false;const dt=ultimo?Math.min(.1,(t-ultimo)/1000):.016;ultimo=t;
   const f=clamp(+keys.has('frente')-+keys.has('tras')-jy,-1,1),l=clamp(+keys.has('direita')-+keys.has('esquerda')+jx,-1,1);
   yaw+=(+keys.has('giraE')-+keys.has('giraD'))*1.65*dt;pitch=clamp(pitch+(+keys.has('cima')-+keys.has('baixo'))*dt,-1.50,1.50);
   const {dx,dz}=deslocamento(yaw,f,l,keys.has('rapido')?205:120,dt),steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/3));
   if(Math.abs(dx)+Math.abs(dz)>.00001)for(let i=0;i<steps;i++){if(livre(P,x+dx/steps,z,RAIO,0,altura))x+=dx/steps;if(livre(P,x,z+dz/steps,RAIO,0,altura))z+=dz/steps;}
   cam();if(keys.size||Math.abs(jx)+Math.abs(jy)>.001)pedir();else ultimo=0;return moving;
  }};
}
