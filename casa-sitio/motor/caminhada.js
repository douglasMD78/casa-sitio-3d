import { criarAvatarLu } from './avatar.js?v=28';
// Caminhada: medidas em cm, corpo de 175 cm, colisões aproximadas.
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
 for(const ab of P.aberturas||[]){if(ab.a.tipo!=='porta')continue;const ac=ab.g.userData.acoes?.[0];if((!ac||ac.v<.96)&&toca(x,z,r,ab.r)&&y0<ab.r.y1)return false;}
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
export function criarCaminhada({THREE,P,raiz,camera,tela,U,pedir,acionar,onLocal,onAviso,onInteragir}){
 const g=new THREE.Group();g.name='Avatar 175 cm';raiz.add(g);g.visible=false;
 const mats=[0x536b65,0x303b44,0xb68b70,0x292b2b].map(color=>new THREE.MeshStandardMaterial({color,roughness:.82}));
 function mesh(geo,mat,x,y,z,parent=g){const m=new THREE.Mesh(geo,mats[mat]);m.position.set(x,y,z);parent.add(m);return m;}
 const torso=mesh(new THREE.CylinderGeometry(20,16,49,16),0,0,117,0);torso.scale.z=.62;
 mesh(new THREE.CylinderGeometry(5.5,6,8,12),2,0,145,0);
 mesh(new THREE.SphereGeometry(1,20,16),2,0,162,0).scale.set(10,13,10);
 const legs=[],arms=[];
 for(const s of [-1,1]){const leg=new THREE.Group();leg.position.set(s*9,92,0);g.add(leg);mesh(new THREE.CylinderGeometry(8,5.5,84,12),1,0,-42,0,leg);mesh(new THREE.BoxGeometry(13,8,23),3,0,-88,4,leg);legs.push(leg);
 const arm=new THREE.Group();arm.position.set(s*22,136,0);g.add(arm);mesh(new THREE.CylinderGeometry(5.5,4.2,48,12),0,0,-24,0,arm);mesh(new THREE.SphereGeometry(4.5,12,8),2,0,-51,0,arm);arms.push(arm);}
 const original=new THREE.Group();for(const o of [...g.children])original.add(o);g.add(original);const lu=criarAvatarLu(THREE,g);
 const keys=new Set(),hud=document.querySelector('#hudWalk'),local=document.querySelector('#walkLocal');let ativo=false,x=0,z=0,yaw=0,pitch=0,ultimo=0,passo=0,drag=null,olhos=false,salaAtual=null,avatar='luiza',altura=157;
 const map={w:'frente',arrowup:'frente',s:'tras',arrowdown:'tras',a:'esquerda',arrowleft:'esquerda',d:'direita',arrowright:'direita',q:'giraE',r:'giraD',e:'interagir',f:'porta',pageup:'cima',pagedown:'baixo',shift:'rapido'};
 function porta(){let melhor=null,dist=135;for(const ab of P.aberturas||[]){if(ab.a.tipo!=='porta'||!ab.g.userData.acoes?.length)continue;const r=ab.r,d=Math.hypot(x-(r.x0+r.x1)/2,z-(r.z0+r.z1)/2);if(d<dist){dist=d;melhor=ab;}}if(melhor){acionar(melhor.g.userData.acoes[0]);onAviso(melhor.a.nome||melhor.a.id);}else onAviso('Aproxime-se de uma porta.');}
 const campo=e=>/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName)||e.target?.isContentEditable;
 window.addEventListener('keydown',e=>{if(!ativo||campo(e)||e.ctrlKey||e.metaKey||e.altKey)return;const k=map[e.key.toLowerCase()];if(!k)return;e.preventDefault();if(k==='porta'||k==='interagir'){if(!e.repeat)(k==='porta'?porta():onInteragir());return;}keys.add(k);pedir();});
 window.addEventListener('keyup',e=>keys.delete(map[e.key.toLowerCase()]));
 window.addEventListener('blur',()=>{keys.clear();drag=null;});document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();drag=null;}});
 tela.addEventListener('pointerdown',e=>{if(!ativo||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{tela.setPointerCapture(e.pointerId);}catch{}});
 tela.addEventListener('pointermove',e=>{if(!ativo||drag?.id!==e.pointerId)return;yaw-=(e.clientX-drag.x)*.005;pitch=clamp(pitch-(e.clientY-drag.y)*.005,-1.22,1.22);drag.x=e.clientX;drag.y=e.clientY;pedir();});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])tela.addEventListener(n,()=>drag=null);
 for(const b of hud.querySelectorAll('[data-walk]')){const k=b.dataset.walk;if(k==='porta'||k==='olhos'||k==='interagir'||k==='avatar'){b.addEventListener('click',()=>{if(k==='porta')porta();else if(k==='interagir')onInteragir();else if(k==='avatar'){const novo=avatar==='luiza'?'douglas':'luiza',alt=novo==='luiza'?157:175;if(!livre(P,x,z,RAIO,0,alt)){onAviso('Sem espaço para trocar de avatar aqui.');return;}avatar=novo;altura=alt;b.textContent=avatar==='luiza'?'Luiza · 1,57 m':'Douglas · 1,75 m';pedir();}else{olhos=!olhos;b.textContent=olhos?'3ª pessoa':'Olhos';pedir();}});continue;}
 b.addEventListener('pointerdown',e=>{e.preventDefault();keys.add(k);b.setPointerCapture(e.pointerId);pedir();});for(const n of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(n,()=>keys.delete(k));}
 function cam(){
  const dx=Math.sin(yaw),dz=Math.cos(yaw);let rec=olhos?0:145;const ey=altura-12,camY=altura+9;
  for(let t=8;t<=rec;t+=8)if(!livre(P,x-dx*t,z-dz*t,8,camY-18,camY+9)){rec=t-8;break;}
  const first=olhos||rec<42;g.visible=ativo&&!first;original.visible=avatar==='douglas';lu.g.visible=avatar==='luiza';
  camera.position.set((x-dx*(first?0:rec))*U,(first?ey:camY)*U,(z-dz*(first?0:rec))*U);
  const cp=Math.cos(pitch),dir=new THREE.Vector3(dx*cp,Math.sin(pitch),dz*cp);
  camera.lookAt(camera.position.clone().add(dir));camera.updateMatrixWorld(true);g.position.set(x,0,z);g.rotation.y=yaw;
  const s=P.malha.salas.find(s=>x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1);
  if((s?.id||null)!==salaAtual){salaAtual=s?.id||null;local.textContent=s?.nome||'Área externa';onLocal(salaAtual);}
 }
 return {get ativo(){return ativo;},get pos(){return {x,z,altura};},start(id){const p=nascimento(P,id,altura);if(!p){onAviso('Sem espaço livre para iniciar neste cômodo.');return false;}x=p.x;z=p.z;yaw=0;pitch=0;ultimo=0;passo=0;olhos=false;salaAtual=null;hud.querySelector('[data-walk=olhos]').textContent='Olhos';keys.clear();ativo=true;hud.hidden=false;cam();pedir();return true;},stop(){ativo=false;keys.clear();drag=null;g.visible=false;hud.hidden=true;ultimo=0;},tick(t){if(!ativo)return;const dt=ultimo?Math.min(.05,(t-ultimo)/1000):.016;ultimo=t;
 const f=+keys.has('frente')-+keys.has('tras'),l=+keys.has('direita')-+keys.has('esquerda');
 yaw+=(+keys.has('giraE')-+keys.has('giraD'))*1.65*dt;pitch=clamp(pitch+(+keys.has('cima')-+keys.has('baixo'))*dt,-1.22,1.22);
 const n=Math.hypot(f,l)||1,speed=keys.has('rapido')?205:120,dx=(Math.sin(yaw)*f-Math.cos(yaw)*l)*speed*dt/n,dz=(Math.cos(yaw)*f+Math.sin(yaw)*l)*speed*dt/n;
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/4));let moved=0;
 for(let i=0;i<steps;i++){if(livre(P,x+dx/steps,z,RAIO,0,altura)){x+=dx/steps;moved+=Math.abs(dx/steps);}if(livre(P,x,z+dz/steps,RAIO,0,altura)){z+=dz/steps;moved+=Math.abs(dz/steps);}}
 if(moved)passo+=moved*.055;[legs,lu.legs].forEach(arr=>arr.forEach((p,i)=>p.rotation.x=moved?Math.sin(passo+i*Math.PI)*.36:0));[arms,lu.arms].forEach(arr=>arr.forEach((p,i)=>p.rotation.x=moved?-Math.sin(passo+i*Math.PI)*.28:0));cam();if(keys.size)pedir();else ultimo=0;
 }};
}
