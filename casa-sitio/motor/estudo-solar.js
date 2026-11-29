// Estudo solar e lunar aproximado; coordenadas e orientação configuradas em dados/casa.json.
import * as THREE from 'three';
function astronomia(ms,lat,lon){
  const r=Math.PI/180, d=ms/86400000-10957.5; // dias desde J2000
  const sin=x=>Math.sin(x*r),cos=x=>Math.cos(x*r),norm=x=>((x%360)+360)%360;
  const g=357.529+0.98560028*d, L=280.459+0.98564736*d;
  const sl=norm(L+1.915*sin(g)+0.020*sin(2*g));
  const ob=23.439-0.00000036*d;
  const moonL=218.316+13.176396*d, M=134.963+13.064993*d, F=93.272+13.229350*d, D=297.850+12.190749*d;
  const ml=norm(moonL+6.289*sin(M)+1.274*sin(2*D-M)+0.658*sin(2*D)+0.214*sin(2*M)-0.186*sin(g)-0.114*sin(2*F));
  const mb=5.128*sin(F)+0.280*sin(M+F)+0.277*sin(M-F)+0.173*sin(2*D-F);
  const sid=norm(280.46061837+360.98564736629*d+lon);
  function horizontal(l,b){
    const x=cos(b)*cos(l),y=cos(b)*sin(l)*cos(ob)-sin(b)*sin(ob),z=cos(b)*sin(l)*sin(ob)+sin(b)*cos(ob);
    const ra=Math.atan2(y,x)/r,dec=Math.asin(z)/r,H=sid-ra;
    const east=-cos(dec)*sin(H),north=sin(dec)*cos(lat)-cos(dec)*cos(H)*sin(lat),up=sin(dec)*sin(lat)+cos(dec)*cos(H)*cos(lat);
    return {az:norm(Math.atan2(east,north)/r),alt:Math.asin(Math.max(-1,Math.min(1,up)))/r};
  }
  const sun=horizontal(sl,0),moon=horizontal(ml,mb);
  // Paralaxe lunar aproximada, suficiente para visualização não astrométrica.
  moon.alt-=0.95*cos(moon.alt);
  const fase=norm(ml-sl);
  return {sun,moon,phase:fase,illum:(1-cos(fase))/2};
}
function eventos(data,lat,lon,tz,body,threshold){
  const origin=Date.parse(data+"T00:00:00Z")-tz*3600000;
  const alt=m=>astronomia(origin+m*60000,lat,lon)[body].alt-threshold;
  let previous=alt(0),rise=null,set=null;
  for(let m=5;m<=1440;m+=5){
    const next=alt(m);
    if((previous<0&&next>=0)||(previous>=0&&next<0)){
      let lo=m-5,hi=m;for(let i=0;i<14;i++){const mid=(lo+hi)/2;if((alt(mid)>=0)===(previous>=0))lo=mid;else hi=mid;}
      const hit=(lo+hi)/2;if(previous<0){if(rise===null)rise=hit;}else if(set===null)set=hit;
    }
    previous=next;
  }
  return {rise,set};
}
function direcao(az,alt,frente){
  const r=Math.PI/180, a=(frente-az)*r, h=alt*r;
  return [Math.sin(a)*Math.cos(h),Math.sin(h),Math.cos(a)*Math.cos(h)];
}
export { astronomia, eventos, direcao };
export function criarEstudoSolar(ctx){
  const {cena,sol,hemi,renderer,config,limites,pedir,invalidar,atualizar}=ctx;
  const $=id=>document.getElementById(id);
  const panel=$('pSolar'),bt=$('btSolar'),date=$('solarData'),time=$('solarHora'),bearing=$('solarNorte');
  let active=false, timer=null, cache=null, last=null;
  const cfg=config||{},lat=cfg.latitude??-12.14,lon=cfg.longitude??-38.42,tz=cfg.utcOffset??-3;
  const norm=x=>((x%360)+360)%360;
  const fmt=m=>m==null?'—':String(Math.floor(Math.round(m)%1440/60)).padStart(2,'0')+':'+String(Math.round(m)%60).padStart(2,'0');
  const today=()=>new Date(Date.now()+tz*3600000).toISOString().slice(0,10);
  let saved=null;try{saved=localStorage.getItem('casa-sitio/solar/frente');}catch{}
  date.value=today();time.value=720;bearing.value=saved!==null&&Number.isFinite(+saved)?norm(+saved):(cfg.azimuteFrente??45);
  const initialShadowSize=sol.shadow.mapSize.x;
  const markerGroup=new THREE.Group();markerGroup.name='Indicadores celestes';markerGroup.visible=false;cena.add(markerGroup);
  const sunMark=new THREE.Mesh(new THREE.SphereGeometry(.75,20,12),new THREE.MeshBasicMaterial({color:0xffcf63}));
  const moonMark=new THREE.Mesh(new THREE.SphereGeometry(.48,20,12),new THREE.MeshBasicMaterial({color:0xc4d7f5}));
  markerGroup.add(sunMark,moonMark);
  const pathGeo=new THREE.BufferGeometry(),pathLine=new THREE.Line(pathGeo,new THREE.LineBasicMaterial({color:0xe9a640,transparent:true,opacity:.75}));markerGroup.add(pathLine);
  const clock=()=>Date.parse(date.value+'T00:00:00Z')+(+time.value-tz*60)*60000;
  const target=()=>{const b=limites();return new THREE.Vector3((b.x0+b.x1)*.005,1.5,(b.z0+b.z1)*.005);};
  function getEvents(){
    const key=date.value;
    if(!cache||cache.key!==key)cache={key,sun:eventos(key,lat,lon,tz,'sun',-.833),moon:eventos(key,lat,lon,tz,'moon',-.3)};
    return cache;
  }
  function updatePath(center){
    const key=date.value+'|'+bearing.value+'|'+center.x+'|'+center.z;
    if(last===key)return;last=key;const pts=[];
    for(let i=0;i<=1440;i+=10){const a=astronomia(Date.parse(date.value+'T00:00:00Z')+(i-tz*60)*60000,lat,lon).sun;if(a.alt>=0)pts.push(center.clone().addScaledVector(new THREE.Vector3(...direcao(a.az,a.alt,+bearing.value)),30));}
    pathGeo.setAttribute('position',new THREE.Float32BufferAttribute(pts.flatMap(p=>[p.x,p.y,p.z]),3));pathGeo.computeBoundingSphere();
  }
  const smooth=(a,b,x)=>{let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  function aplicar(){
    if(!active)return;
    if(!date.value||!Number.isFinite(clock()))date.value=today();
    const a=astronomia(clock(),lat,lon),ev=getEvents(),c=target(),b=limites(),v=+bearing.value;
    const day=smooth(-6,8,a.sun.alt),direct=smooth(0,12,a.sun.alt),gold=1-smooth(4,24,a.sun.alt);
    const moonStrength=(1-day)*smooth(0,15,a.moon.alt)*a.illum;
    const source=a.sun.alt>0?a.sun:a.moon;
    const vec=new THREE.Vector3(...direcao(source.az,source.alt,v));
    sol.target.position.copy(c);sol.position.copy(c).addScaledVector(vec,90);
    const span=Math.hypot((b.x1-b.x0)*.01,(b.z1-b.z0)*.01)/2+8;
    Object.assign(sol.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:180});sol.shadow.camera.updateProjectionMatrix();
    sol.intensity=a.sun.alt>0?2.4*direct:0.085*moonStrength;
    sol.color.set(a.sun.alt>0?new THREE.Color(0xfff6e6).lerp(new THREE.Color(0xffa461),gold):0xb1caff);
    hemi.intensity=.055+.48*day+.045*moonStrength;
    hemi.color.set(new THREE.Color(0x647ca2).lerp(new THREE.Color(0xf4f8ff),day));
    hemi.groundColor.set(new THREE.Color(0x393a4a).lerp(new THREE.Color(0xbdb9ae),day));
    cena.environmentIntensity=.015+.18*day;
    cena.background.set(new THREE.Color(0x101a30).lerp(new THREE.Color(0xe4edf4),day).lerp(new THREE.Color(0xf4b47d),.5*gold*smooth(-9,-1,a.sun.alt)*(1-smooth(3,20,a.sun.alt))));
    document.body.classList.toggle('noite',a.sun.alt<0);
    markerGroup.visible=$('solarAstros').checked;
    sunMark.visible=a.sun.alt>=0;moonMark.visible=a.moon.alt>=0;
    sunMark.position.copy(c).addScaledVector(new THREE.Vector3(...direcao(a.sun.az,a.sun.alt,v)),30);
    moonMark.position.copy(c).addScaledVector(new THREE.Vector3(...direcao(a.moon.az,a.moon.alt,v)),30);
    if(markerGroup.visible)updatePath(c);
    $('solarRelogio').textContent=fmt(+time.value);
    $('solarPeriodo').textContent=a.sun.alt>=0?(a.sun.alt<8?'Sol baixo':'Dia'):a.sun.alt>=-6?'Crepúsculo':'Noite';
    $('solarEventos').textContent='Sol '+fmt(ev.sun.rise)+' / '+fmt(ev.sun.set)+' · Lua '+fmt(ev.moon.rise)+' / '+fmt(ev.moon.set);
    $('solarPos').textContent='Sol '+a.sun.alt.toFixed(1)+'° alt. / '+a.sun.az.toFixed(0)+'° az. · Lua '+a.moon.alt.toFixed(1)+'° alt. / '+a.moon.az.toFixed(0)+'° az.';
    const fase=['Nova','Crescente','Quarto crescente','Gibosa crescente','Cheia','Gibosa minguante','Quarto minguante','Minguante'][Math.round(a.phase/45)%8];
    $('solarFase').textContent=fase+' · '+Math.round(a.illum*100)+'% iluminada';
    $('solarAz').textContent=v+'°';
    // No diagrama, frente aponta para baixo; direita da casa é a direita da tela.
    const pin=(id,az,alt)=>{const angle=(v-az)*Math.PI/180;const radius=36*(1-Math.max(0,alt)/90);$(id).setAttribute('cx',50+Math.sin(angle)*radius);$(id).setAttribute('cy',50+Math.cos(angle)*radius);$(id).style.opacity=alt>=0?'1':'.25';};
    pin('solarPinSol',a.sun.az,a.sun.alt);pin('solarPinLua',a.moon.az,a.moon.alt);pin('solarPinNorte',0,0);
    const end=ev.sun.set===null?null:astronomia(Date.parse(date.value+'T00:00:00Z')+(ev.sun.set-tz*60)*60000,lat,lon).sun;
    if(end)pin('solarPinPoente',end.az,0);
    invalidar();pedir();
  }
  function stop(){if(timer!==null){clearInterval(timer);timer=null;}$('solarPlay').textContent='Reproduzir dia';}
  function toggle(){
    active=!active;panel.hidden=!active;bt.classList.toggle('ativo',active);bt.setAttribute('aria-pressed',String(active));
    if(active){if(sol.shadow.mapSize.x!==2048){sol.shadow.map?.dispose();sol.shadow.map=null;sol.shadow.mapSize.set(2048,2048);}atualizar(true);}
    else{stop();markerGroup.visible=false;sol.color.set(0xfffaf1);hemi.color.set(0xfbfcff);hemi.groundColor.set(0xbdb9ae);if(sol.shadow.mapSize.x!==initialShadowSize){sol.shadow.map?.dispose();sol.shadow.map=null;sol.shadow.mapSize.set(initialShadowSize,initialShadowSize);}atualizar(false);}
  }
  for(const el of [date,time,bearing,$('solarAstros'),$('solarNatural')])el.addEventListener('input',()=>{if(el===bearing){try{localStorage.setItem('casa-sitio/solar/frente',bearing.value);}catch{}}atualizar();});
  $('solarDiag').addEventListener('change',e=>{if(e.target.value!==''){bearing.value=e.target.value;bearing.dispatchEvent(new Event('input'));}});
  panel.querySelectorAll('[data-solar]').forEach(el=>el.addEventListener('click',()=>{
    const action=el.dataset.solar;
    if(action==='fechar'){toggle();return;}
    if(action==='hoje'){date.value=today();atualizar();return;}
    if(action==='play'){if(timer!==null){stop();return;} $('solarPlay').textContent='Pausar';timer=setInterval(()=>{time.value=(+time.value+10)%1440;atualizar();},150);return;}
    stop();const e=getEvents();const m=action==='nascer'?e.sun.rise:action==='por'?e.sun.set:action==='meiodia'?((e.sun.rise??360)+(e.sun.set??1080))/2:action==='luanascer'?e.moon.rise:action==='luapor'?e.moon.set:0;
    if(m!==null)time.value=Math.max(0,Math.min(1439,Math.round(m)));atualizar();
  }));
  return {toggle,aplicar,get ativo(){return active;},get noite(){return active&&astronomia(clock(),lat,lon).sun.alt<0;},get natural(){return $('solarNatural').checked;}};
}
