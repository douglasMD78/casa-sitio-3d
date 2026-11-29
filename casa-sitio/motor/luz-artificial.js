// Fotometria simplificada, em centímetros e lúmens. Facho cosseno-potência, não IES.
import * as THREE from 'three';
function intensidade(l,cos){if(cos<=0&&l.tipo!=="omni")return 0;if(l.tipo==="omni")return l.lm/(4*Math.PI);const half=Math.max(2.5,Math.min(85,l.ang/2))*Math.PI/180,n=Math.log(.5)/Math.log(Math.cos(half));return l.lm*(n+1)/(2*Math.PI)*Math.pow(Math.max(0,cos),n);}
function segmentBox(p,d,b){let lo=.0001,hi=.9999;for(let i=0;i<3;i++){let k=i*2;if(Math.abs(d[i])<1e-10){if(p[i]<=b[k]||p[i]>=b[k+1])return false;continue;}let a=(b[k]-p[i])/d[i],z=(b[k+1]-p[i])/d[i];lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));if(hi<=lo)return false;}return true;}
function portalTransmission(a,u,y,open,glass){
  if(a.type==='porta'){
    if(open)return 1;
    if(!a.glass)return 0;
    if(!a.grid)return glass;
    const x=u-a.u0,h=y-a.y0,w=a.u1-a.u0,H=a.y1-a.y0,comp=(w-6)/2-.2;
    const local=x<w/2?x-3:w-3-x,ya=15.2,yb=H-3-.4-9;
    if(local<9||local>comp-9||h<ya||h>yb)return 0;
    if(Math.abs(local-comp/2)<=1.75)return 0;
    for(let i=1;i<4;i++)if(Math.abs(h-(ya+(yb-ya)*i/4))<=1.75)return 0;
    return glass;
  }
  if(a.type==='janela'){
    if(a.opaque||u<a.u0+4||u>a.u1-4||y<a.y0+4||y>a.y1-4||a.sliding&&Math.abs(u-(a.u0+a.u1)/2)<2)return 0;
    return glass;
  }
  return 1;
}
function transmission(p,l,w,open,glass){const d=l.pos.map((v,i)=>v-p[i]);for(const b of w.boxes)if(segmentBox(p,d,b))return 0;let tr=1;for(const a of w.portals){if(Math.abs(d[a.axis])<1e-10)continue;const t=(a.center-p[a.axis])/d[a.axis];if(t<=.0001||t>=.9999)continue;const u=p[a.along]+d[a.along]*t,y=p[1]+d[1]*t;if(u<a.u0||u>a.u1||y<a.y0||y>a.y1)continue;const transmission=portalTransmission(a,u,y,open,glass);if(!transmission)return 0;tr*=transmission;}return tr;}
function directLux(p,l,w,open,glass){const dx=l.pos[0]-p[0],dy=l.pos[1]-p[1],dz=l.pos[2]-p[2],dist=Math.hypot(dx,dy,dz);if(dy<=0||dist<2)return 0;const cos=dy/dist,cd=intensidade(l,cos);if(cd<.01)return 0;return cd*cos/(dist/100)**2*transmission(p,l,w,open,glass);}

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),num=(v,d)=>v!==''&&Number.isFinite(+v)?+v:d;
const defaults={spot:[7,40],plafon:[18,110],pendente:[12,90],arandela:[7,180],'fita-led':[10,180],'perfil-embutido':[4,100]};
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function criarArtificial({P,scene,pedir,onChange,ligada,comandar}){
  const $=id=>document.getElementById(id),group=new THREE.Group();group.name='Prévia luminotécnica';scene.add(group);
  let tests=[],overrides={},serial=0,signature='',active=false,editing=null;
  try{const data=JSON.parse(localStorage.getItem('casa-sitio/testes-luz')||'[]');if(Array.isArray(data))tests=data.filter(l=>P.malha.porId[l.room]&&Array.isArray(l.pos)&&l.pos.every(Number.isFinite)&&l.lm>0).slice(0,100);serial=tests.length+Date.now();}catch{}
  const save=()=>{try{localStorage.setItem('casa-sitio/testes-luz',JSON.stringify(tests));}catch{}};
  const mode=()=>$('luzFonte').value;
  function sources(){
    const out=[];
    if($('luzUsarProjeto').checked)for(const s of P.malha.salas)for(const r of P.res[s.id]||[]){
      const p=r.p,e=r.env;if(!e||r.def?.camada!=='iluminacao'||!defaults[p.tipo])continue;
      const [w,a]=defaults[p.tipo],lm=clamp(num(p.lumens??p.fluxoLuminoso,num(p.potencia,w)*90),0,50000),wall=r.def.fixacao==='parede'&&p.tipo!=='perfil-embutido';
      let pos=[s.x+(e.x0+e.x1)/2,wall?(e.y0+e.y1)/2:e.y0-2,s.z+(e.z0+e.z1)/2];
      if(wall){if(p.parede==='esquerda')pos[0]=s.x+e.x1+6;if(p.parede==='direita')pos[0]=s.x+e.x0-6;if(p.parede==='fundos')pos[2]=s.z+e.z1+6;if(p.parede==='frente')pos[2]=s.z+e.z0-6;}
      out.push({id:p.id,room:s.id,pos,lm,ang:clamp(num(p.abertura,a),5,170),kelvin:clamp(num(p.temperatura,3000),1800,7500),tipo:wall?'omni':'cone',on:ligada(p),circuit:p.circuito||'Projeto',name:p.nome||p.id,estimated:p.lumens==null&&p.fluxoLuminoso==null});
    }
    if($('luzUsarTestes').checked)for(const l of tests)out.push({...l,on:overrides[l.id]??l.on!==false});
    return out;
  }
  function add(grid){
    const s=P.malha.porId[$('luzLampRoom').value];if(!s)return;
    const n=grid?clamp(Math.round(num($('luzLampN').value,4)),1,24):1;
    if(tests.length+n>100){$('luzLampInfo').textContent='Limite de 100 luminárias de teste.';return;}
    const lm=clamp(num($('luzLampLm').value,800),1,30000),ang=clamp(num($('luzLampAng').value,60),5,170),kelvin=clamp(num($('luzLampK').value,3000),1800,7500),top=P.forroDe(s.id),y=clamp(num($('luzLampY').value,top-3),5,top-2),cols=Math.ceil(Math.sqrt(n*s.largura/s.profundidade)),rows=Math.ceil(n/cols),type=$('luzLampTipo').value;
    for(let i=0;i<n;i++){let x=grid?(i%cols+.5)*s.largura/cols:clamp(num($('luzLampX').value,s.largura/2),2,s.largura-2),z=grid?(Math.floor(i/cols)+.5)*s.profundidade/rows:clamp(num($('luzLampZ').value,s.profundidade/2),2,s.profundidade-2);tests.push({id:'teste-'+(++serial),room:s.id,pos:[s.x+x,y,s.z+z],lm,ang,kelvin,tipo:type,on:true,circuit:$('luzLampCircuit').value.trim()||'Teste',name:'Teste '+(tests.length+1)});}
    save();$('luzUsarTestes').checked=true;changed();
  }
  function edit(id){const l=tests.find(x=>x.id===id);if(!l)return;const s=P.malha.porId[l.room];editing=id;$('luzLampRoom').value=l.room;$('luzLampX').value=Math.round(l.pos[0]-s.x);$('luzLampY').value=Math.round(l.pos[1]);$('luzLampZ').value=Math.round(l.pos[2]-s.z);$('luzLampLm').value=l.lm;$('luzLampAng').value=l.ang;$('luzLampK').value=l.kelvin;$('luzLampTipo').value=l.tipo;$('luzLampCircuit').value=l.circuit;$('luzLampUpdate').disabled=false;$('luzLampUpdate').textContent='Salvar '+l.name;}
  function updateTest(){const l=tests.find(x=>x.id===editing),s=P.malha.porId[$('luzLampRoom').value];if(!l||!s)return;l.room=s.id;l.pos=[s.x+clamp(num($('luzLampX').value,s.largura/2),2,s.largura-2),clamp(num($('luzLampY').value,P.forroDe(s.id)-3),5,P.forroDe(s.id)-2),s.z+clamp(num($('luzLampZ').value,s.profundidade/2),2,s.profundidade-2)];l.lm=clamp(num($('luzLampLm').value,800),1,30000);l.ang=clamp(num($('luzLampAng').value,60),5,170);l.kelvin=clamp(num($('luzLampK').value,3000),1800,7500);l.tipo=$('luzLampTipo').value;l.circuit=$('luzLampCircuit').value.trim()||'Teste';editing=null;$('luzLampUpdate').disabled=true;$('luzLampUpdate').textContent='Salvar edição';save();changed();}
  function list(){
    const all=sources();$('luzLampInfo').textContent=all.filter(l=>l.on).length+' ligadas · '+Math.round(all.filter(l=>l.on).reduce((n,l)=>n+l.lm,0)).toLocaleString('pt-BR')+' lm totais · '+all.filter(l=>l.estimated).length+' com fluxo estimado por watts';
    $('luzLampList').innerHTML=all.length?all.map(l=>'<div class="luz-lamp-row"><label><input type="checkbox" data-lamp-on="'+escape(l.id)+'" '+(l.on?'checked':'')+'><span>'+escape(l.name)+' · '+escape(P.malha.porId[l.room].nome)+'<small>'+l.lm+' lm · '+l.ang+'° · '+l.kelvin+' K · '+escape(l.circuit)+'</small></span></label>'+(l.id.startsWith('teste-')?'<div><button data-lamp-edit="'+escape(l.id)+'">Editar</button> <button data-lamp-del="'+escape(l.id)+'" title="Remover teste">×</button></div>':'')+'</div>').join(''):'<small>Nenhuma luminária nesta seleção de fontes. Adicione um teste abaixo.</small>';
    const select=$('luzCircuito'),old=select.value;select.replaceChildren(new Option('Todos os circuitos',''));for(const c of new Set(all.map(l=>l.circuit)))select.add(new Option(c,c));select.value=[...select.options].some(o=>o.value===old)?old:'';
  }
  function preview(){
    const all=sources().filter(l=>l.on),show=active&&mode()!=='natural'&&$('luzPrevia').checked;
    const sig=JSON.stringify([show,all]);if(sig===signature)return;signature=sig;
    while(group.children.length){const o=group.children[0];group.remove(o);if(o.isMesh){o.geometry.dispose();o.material.dispose();}if(o.isLight)o.dispose?.();}
    if(!show)return;
    for(const l of all){const col=new THREE.Color();const k=l.kelvin/100;const red=k<=66?255:329.698727446*(k-60)**-.1332047592,green=k<=66?99.4708025861*Math.log(k)-161.1195681661:288.1221695283*(k-60)**-.0755148492,blue=k>=66?255:k<=19?0:138.5177312231*Math.log(k-10)-305.0447927307;col.setRGB(clamp(red,0,255)/255,clamp(green,0,255)/255,clamp(blue,0,255)/255,THREE.SRGBColorSpace);
      const marker=new THREE.Mesh(new THREE.SphereGeometry(.055,10,8),new THREE.MeshBasicMaterial({color:col}));marker.position.set(...l.pos.map(x=>x/100));group.add(marker);
      if(group.children.filter(o=>o.isLight).length>=24)continue;
      const light=l.tipo==='omni'?new THREE.PointLight(col,intensidade(l,1),0,2):new THREE.SpotLight(col,intensidade(l,1),0,l.ang*Math.PI/360,.45,2);
      light.position.copy(marker.position);if(light.isSpotLight){light.target.position.copy(light.position);light.target.position.y-=1;group.add(light.target);}if(['DES-L1','LAV-ILUM-TETO'].includes(l.id)&&light.isSpotLight){light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.camera.near=.04;light.shadow.camera.far=7;light.shadow.bias=-.0005;light.shadow.normalBias=.025;light.shadow.needsUpdate=true;}group.add(light);
    }
  }
  function changed(){list();preview();onChange();pedir();}
  $('luzLampRoom').replaceChildren(...P.malha.salas.filter(s=>!s.aberto).map(s=>new Option(s.nome,s.id)));$('luzLampRoom').value='cozinha';
  $('luzLampRoom').addEventListener('change',()=>{const s=P.malha.porId[$('luzLampRoom').value];$('luzLampX').value=Math.round(s.largura/2);$('luzLampZ').value=Math.round(s.profundidade/2);$('luzLampY').value=P.forroDe(s.id)-3;});$('luzLampRoom').dispatchEvent(new Event('change'));
  $('luzLampAdd').addEventListener('click',()=>add(false));$('luzLampGrid').addEventListener('click',()=>add(true));$('luzLampClear').addEventListener('click',()=>{tests=[];editing=null;$('luzLampUpdate').disabled=true;$('luzLampUpdate').textContent='Salvar edição';save();changed();});$('luzLampUpdate').addEventListener('click',updateTest);
  $('luzLampList').addEventListener('change',e=>{if(e.target.dataset.lampOn){const id=e.target.dataset.lampOn;if(id.startsWith('teste-'))overrides[id]=e.target.checked;else comandar?.(id,e.target.checked);changed();}});
  $('luzLampList').addEventListener('click',e=>{const editId=e.target.dataset.lampEdit;if(editId){edit(editId);return;}const id=e.target.dataset.lampDel;if(id){if(editing===id){editing=null;$('luzLampUpdate').disabled=true;$('luzLampUpdate').textContent='Salvar edição';}tests=tests.filter(l=>l.id!==id);delete overrides[id];save();changed();}});
  for(const [id,on] of [['luzCircuitOn',true],['luzCircuitOff',false]])$(id).addEventListener('click',()=>{const c=$('luzCircuito').value;for(const l of sources())if(!c||c===l.circuit){if(l.id.startsWith('teste-'))overrides[l.id]=on;else comandar?.(l.id,on);}changed();});
  for(const id of ['luzFonte','luzUsarProjeto','luzUsarTestes','luzPrevia'])$(id).addEventListener('change',changed);
  return {sources,mode,preview,refresh:list,setActive(v){active=v;list();preview();},lux(p,lights,w,open,glass){return lights.reduce((n,l)=>n+(l.on?directLux(p,l,w,open,glass):0),0);}};
}
