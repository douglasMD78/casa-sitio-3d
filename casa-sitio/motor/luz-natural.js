// Luz natural: traçado reverso, céu empírico e reflexão média opcional (não radiosidade).
import * as THREE from 'three';
import { ehPortal,transmisPortal } from './portal-farmhouse.js?v=75';
import { astronomia,direcao } from './estudo-solar.js?v=1';
import { criarArtificial } from './luz-artificial.js?v=58';
function hitBox(p,d,b){let lo=.05,hi=1e8;for(let i=0;i<3;i++){let k=i*2;if(Math.abs(d[i])<1e-10){if(p[i]<b[k]||p[i]>b[k+1])return false;continue;}let a=(b[k]-p[i])/d[i],z=(b[k+1]-p[i])/d[i];lo=Math.max(lo,Math.min(a,z));hi=Math.min(hi,Math.max(a,z));if(hi<lo)return false;}return true;}
function hitPlane(p,d,s){const den=d[1]-s.ax*d[0]-s.az*d[2];if(Math.abs(den)<1e-10)return false;const t=(s.k+s.ax*p[0]+s.az*p[2]-p[1])/den;if(t<=.05)return false;const x=p[0]+d[0]*t,z=p[2]+d[2]*t;for(let i=0;i<s.poly.length;i++){const a=s.poly[i],b=s.poly[(i+1)%s.poly.length];if((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])<-.001)return false;}return true;}
function hitWall(p,d,w){const dx=w.b[0]-w.a[0],dz=w.b[1]-w.a[1],den=d[0]*dz-d[2]*dx;if(Math.abs(den)<1e-10)return false;const x=w.a[0]-p[0],z=w.a[1]-p[2],t=(x*dz-z*dx)/den,u=(x*d[2]-z*d[0])/den,y=p[1]+d[1]*t;return t>.05&&u>=0&&u<=1&&y>=w.bottom&&y<=w.h0+(w.h1-w.h0)*u;}
// Máscara da folha fechada: mesma geometria da esquadria 3D.
export function portalTransmission(a,u,y,open,glass){
  if(a.type==='porta'){
    if(a.portal)return transmisPortal(a.portal,u-a.u0,y-a.y0,open,glass);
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
function trace(p,d,w,open,glass){for(const b of w.boxes)if(hitBox(p,d,b))return [0,0];for(const s of w.planes)if(hitPlane(p,d,s))return [0,0];for(const s of w.walls)if(hitWall(p,d,s))return [0,0];let tr=1,dist=0,source='',nearest=Infinity;for(const a of w.portals){if(Math.abs(d[a.axis])<1e-10)continue;const t=(a.center-p[a.axis])/d[a.axis];if(t<=.05)continue;const u=p[a.along]+d[a.along]*t,y=p[1]+d[1]*t;if(u<a.u0||u>a.u1||y<a.y0||y>a.y1)continue;let tPortal=portalTransmission(a,u,y,open,glass);
  if(a.grid&&!open&&Number.isFinite(a.leafCenter)){
    // Travessas de madeira têm 3,5 cm de profundidade: testar as duas faces e o centro.
    tPortal=glass;
    for(const offset of [-1.75,0,1.75]){
      const k=(a.leafCenter+offset-p[a.axis])/d[a.axis];
      if(k<=.05||!portalTransmission(a,p[a.along]+d[a.along]*k,p[1]+d[1]*k,false,glass)){tPortal=0;break;}
    }
  }
  if(!tPortal)return [0,0];tr*=tPortal;if(a.ext){dist=Math.max(dist,t*Math.hypot(d[0],d[2]));if(t<nearest){nearest=t;source=a.id;}}}return [tr,dist,source];}

const box=(x0,x1,y0,y1,z0,z1)=>[x0,x1,y0,y1,z0,z1],rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
const skyDirs=Array.from({length:64},(_,i)=>{const u=(i+.5)/64,phi=i*2.399963229728653;return [Math.sqrt(u)*Math.cos(phi),Math.sqrt(1-u),Math.sqrt(u)*Math.sin(phi)];});
function world(P,cantos,moveis,{alpendre=true,janela=true}={}){
  const {X,Z,cel,salas,vaos}=P.malha,H=P.casa.peDireito,boxes=[],planes=[],walls=[],portals=[];
  for(let i=0;i<X.length-1;i++)for(let j=0;j<Z.length-1;j++){const c=cel[i][j];if(c.tipo!=='parede')continue;const v=c.vao,sp=v?[[0,Math.min(H,v.y0)],[Math.min(H,v.y1),H]]:[[0,H]];for(const [a,b] of sp)if(b-a>.01)boxes.push(box(X[i],X[i+1],a,b,Z[j],Z[j+1]));}
  for(const s of salas)if(!s.aberto){const f=P.forroDe(s.id);boxes.push(box(s.x0,s.x1,f,f+4,s.z0,s.z1));if(moveis)for(const r of P.res[s.id]||[]){if(!r.def?.colide||r.def.camada!=='moveis'||!r.env)continue;const e=r.env;boxes.push(box(s.x+e.x0,s.x+e.x1,e.y0,e.y1,s.z+e.z0,s.z+e.z1));}}
  for(const v of vaos){const a=v.a,r=v.r;if(!r||a.tipo==='vao')continue;const axis=['esquerda','direita'].includes(a.parede)?0:2,along=axis===0?2:0,center=axis===0?(r.x0+r.x1)/2:(r.z0+r.z1)/2,u0=axis===0?r.z0:r.x0,u1=axis===0?r.z1:r.x1,side=['esquerda','fundos'].includes(a.parede)?-1:1,outer=center+side*(P.casa.espessuraParede/2+1),mid=(u0+u1)/2,x=axis===0?outer:mid,z=axis===2?outer:mid,ext=!salas.some(s=>!s.aberto&&s.id!==a.comodo&&x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1);const half=P.casa.espessuraParede/2,inside=a.abrePara===a.comodo||a.abrePara==='dentro',leafCenter=center+side*(inside?1.75-half:half-1.75);portals.push({id:a.id,axis,along,center,leafCenter,u0,u1,y0:r.y0,y1:r.y1,type:a.tipo,portal:ehPortal(a)?a:null,glass:['vidro','vidro-quadriculado'].includes(a.modelo),grid:a.modelo==='vidro-quadriculado',opaque:a.modelo==='veneziana'||a.id==='J6'&&!janela,sliding:a.modelo==='correr',ext});}
  const cfg=P.casa.telhado;if(cfg?.social&&cfg?.dormitorios&&cfg?.varanda&&cfg?.servico){
    const D=cfg.dormitorios,S=cfg.social,A=cfg.servico,V=cfg.varanda,B=cfg.beiral;
    const qx=(D.planoCentral-D.planoExterno)/455,qk=D.planoExterno+15*qx,cx=(S.planoExterno-S.planoCentral)/465,ck=S.planoCentral-440*cx,sx=-A.inclinacaoPercentual/100,sk=A.alturaApoioInterno-905*sx,lx=(V.alturaPlanoCantoExterno-V.alturaApoioInterno)/(1205+B-905),lk=V.alturaApoioInterno-905*lx,fz=(V.alturaPlanoCantoExterno-V.alturaApoioInterno)/(1615+B-1415),fk=V.alturaApoioInterno-1415*fz;
    const roof=(poly,ax,az,k)=>planes.push({poly,ax,az,k});
    roof(rect(-15-B,440,-15-B,1565+B),qx,0,qk);roof(rect(440-B,905+B,355-B,1415+B),cx,0,ck);roof(rect(905,1205+B,355-B,A.limiteFrente),sx,0,sk);if(alpendre){roof([[905,A.limiteFrente+A.juntaVaranda],[1205+B,A.limiteFrente+A.juntaVaranda],[1205+B,1615+B],[905,1415]],lx,0,lk);roof([[440-B,1415],[905,1415],[1205+B,1615+B],[440-B,1615+B]],0,fz,fk);}
    const upper=(a,b,ax,k)=>walls.push({a,b,bottom:H,h0:k+ax*a[0],h1:k+ax*b[0]});
    for(const [a,b] of [[[-15,-15],[-15,1565]],[[-15,-15],[440,-15]],[[-15,1565],[440,1565]],[[440,-15],[440,355]],[[440,1415],[440,1565]]])upper(a,b,qx,qk);
    for(const [a,b] of [[[440,355],[905,355]],[[440,1415],[905,1415]],[[440,355],[440,1415]],[[905,355],[905,1415]]])upper(a,b,cx,ck);
    for(const [a,b] of [[[905,355],[1205,355]],[[1205,355],[1205,800]],[[905,800],[1205,800]]])upper(a,b,sx,sk);
    if(alpendre){for(const [x,z] of [[1195,810],[1195,1205],[1195,1605],[820,1605],[450,1605]])boxes.push(box(x-10,x+10,0,V.alturaTopoViga,z-10,z+10));boxes.push(box(1189,1201,V.alturaTopoViga-V.alturaViga,V.alturaTopoViga,800,1615),box(440,1205,V.alturaTopoViga-V.alturaViga,V.alturaTopoViga,1599,1611));}
  }
  const corners=cantos();if(corners&&P.casa.terreno){const h=P.casa.terreno.muro.altura;for(let i=0;i<corners.length;i++)walls.push({a:corners[i],b:corners[(i+1)%corners.length],bottom:-1.2,h0:h,h1:h});}return {boxes,planes,walls,portals};
}
const colors=['#182b6b','#2855a4','#239fb6','#57b879','#ead75d','#ff963e','#d93c29'].map(c=>new THREE.Color(c));
function cor(v){const n=Math.max(0,Math.min(1,v))*(colors.length-1),i=Math.min(colors.length-2,Math.floor(n));return colors[i].clone().lerp(colors[i+1],n-i);}
export function criarLuzNatural(ctx){
  const {P,raiz,cantos,pedir,onOpen,onClose,scene,onClock,ligada}=ctx,$=id=>document.getElementById(id),panel=$('pLuzNatural');
  const group=new THREE.Group();group.name='Mapa de luz natural';group.visible=false;raiz.add(group);
  const mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.83,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}));mesh.renderOrder=30;group.add(mesh);
  let active=false,job=null,cache=null,version=0;
  const shadowCanvas=$('luzSombraCanvas'),shadowTexture=new THREE.CanvasTexture(shadowCanvas);
  shadowTexture.colorSpace=THREE.SRGBColorSpace;shadowTexture.magFilter=THREE.NearestFilter;shadowTexture.minFilter=THREE.NearestFilter;shadowTexture.generateMipmaps=false;
  const shadowMesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowTexture,transparent:true,opacity:.9,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,toneMapped:false}));
  shadowMesh.rotation.x=-Math.PI/2;shadowMesh.renderOrder=31;shadowMesh.visible=false;group.add(shadowMesh);
  // Um pixel por célula: evita milhões de vértices. Pré-teste de passagem pelo vão
  // descarta raios impossíveis antes de testar as caixas e as coberturas.
  function shadowMap(c){
    const id=$('luzAmbiente').value,rooms=P.malha.salas.filter(s=>!s.aberto&&(id==='todos'||id==='social'&&s.conjunto==='social'||s.id===id)),y=+$('luzAltura').value;
    if(!rooms.length)return;
    const x0=Math.min(...rooms.map(s=>s.x0)),x1=Math.max(...rooms.map(s=>s.x1)),z0=Math.min(...rooms.map(s=>s.z0)),z1=Math.max(...rooms.map(s=>s.z1));
    let step=+$('luzSombraPasso').value||1;const cap=700000;step=Math.max(step,Math.ceil(Math.sqrt((x1-x0)*(z1-z0)/cap)));
    const nx=Math.ceil((x1-x0)/step),nz=Math.ceil((z1-z0)/step),dx=(x1-x0)/nx,dz=(z1-z0)/nz;
    const a=astronomia(Date.parse(day()+'T00:00:00Z')+(clock()-tz*60)*60000,lat,lon),d=direcao(a.sun.az,a.sun.alt,+$('solarNorte').value);
    const sun=a.sun.alt>0&&$('luzCeu').value!=='nublado'&&artificial.mode()!=='artificial',filter=$('luzSombraOrigem').value,originColors={P1:[255,205,102],P2:[121,218,251],J6:[159,227,141]},totals={};
    const ctx=shadowCanvas.getContext('2d');shadowCanvas.width=nx;shadowCanvas.height=nz;const img=ctx.createImageData(nx,nz),pix=img.data;
    const openings=c.w.portals.filter(p=>p.ext&&Math.abs(d[p.axis])>1e-10),candidate=(x,z)=>{for(const p of openings){const start=p.axis===0?x:z,along=p.along===0?x:z,t=(p.center-start)/d[p.axis];if(t<=.05)continue;const u=along+d[p.along]*t,h=y+d[1]*t;if(u>=p.u0&&u<=p.u1&&h>=p.y0&&h<=p.y1)return true;}return false;};
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const x=x0+(i+.5)*dx,z=z0+(j+.5)*dz,s=rooms.find(s=>x>=s.x0&&x<s.x1&&z>=s.z0&&z<s.z1);if(!s)continue;
      if($('luzMoveis').checked&&c.w.boxes.some(b=>x>b[0]&&x<b[1]&&y>b[2]&&y<b[3]&&z>b[4]&&z<b[5]))continue;
      const stat=totals[s.id]??(totals[s.id]={all:0,lit:0,P1:0,P2:0,J6:0});stat.all++;
      const hit=sun&&candidate(x,z)?trace([x,y,z],d,c.w,c.open,c.glass):[0,0,''],source=hit[2],lit=hit[0]>0&&!!source;
      if(lit){stat.lit++;if(source in stat)stat[source]++;}
      const shown=lit&&(filter==='todas'||filter==='origens'||filter===source),color=shown?(filter==='origens'?originColors[source]||[247,232,170]:[255,225,155]):[43,53,72],k=(j*nx+i)*4;
      pix[k]=color[0];pix[k+1]=color[1];pix[k+2]=color[2];pix[k+3]=255;
    }
    ctx.putImageData(img,0,0);shadowTexture.needsUpdate=true;shadowMesh.scale.set(x1-x0,z1-z0,1);shadowMesh.position.set((x0+x1)/2,y+1,(z0+z1)/2);shadowMesh.visible=true;
    $('luzSombraResumo').textContent=(sun?'Sol acima do horizonte · altitude '+a.sun.alt.toFixed(1)+'°':'Sem sol direto neste cenário')+' · amostra '+dx.toFixed(1)+' × '+dz.toFixed(1)+' cm. '+Object.entries(totals).map(([id,v])=>P.malha.porId[id].nome+': '+(100*v.lit/v.all).toFixed(1)+'% de sol direto').join(' | ');
    $('luzSombraDetalhe').hidden=false;
  }
  const artificial=criarArtificial({P,scene,pedir,ligada,fontesProjeto:ctx.fontesProjeto,comandar:ctx.comandar,onChange:()=>{clear();onClock();update();}});
  const cfg=P.casa.estudoSolar||{},lat=cfg.latitude??-12.14,lon=cfg.longitude??-38.42,tz=cfg.utcOffset??-3;
  const clock=()=>+$('solarHora').value,day=()=>$('solarData').value,fmt=n=>Math.round(n).toLocaleString('pt-BR');
  function prepare(){
    const key=[version,$('luzAmbiente').value,$('luzAltura').value,$('luzPasso').value,$('luzPortas').value,$('luzVidro').value,$('luzMoveis').checked,$('luzAlpendre').checked,$('luzJ6').checked].join('|');if(cache?.key===key)return cache;
    const moveis=$('luzMoveis').checked,w=world(P,cantos,moveis,{alpendre:$('luzAlpendre').checked,janela:$('luzJ6').checked}),height=+$('luzAltura').value,step=+$('luzPasso').value,glass=+$('luzVidro').value/100,open=$('luzPortas').value==='abertas',id=$('luzAmbiente').value,pts=[];
    for(const s of P.malha.salas.filter(s=>!s.aberto&&(id==='todos'||id==='social'&&s.conjunto==='social'||s.id===id))){const nx=Math.ceil(s.largura/step),nz=Math.ceil(s.profundidade/step),dx=s.largura/nx,dz=s.profundidade/nz;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=s.x0+(i+.5)*dx,z=s.z0+(j+.5)*dz,p=[x,height,z],blocked=moveis&&w.boxes.some(b=>x>b[0]&&x<b[1]&&height>b[2]&&height<b[3]&&z>b[4]&&z<b[5]);pts.push({id:s.id,p,dx,dz,area:dx*dz/10000,blocked});}}
    const c={key,w,pts,open,glass,df:null};c.df=diffuse(c,open);cache=c;return c;
  }
  function diffuse(c,open){return Float32Array.from(c.pts,p=>p.blocked?0:skyDirs.reduce((n,d)=>n+trace(p.p,d,c.w,open,c.glass)[0],0)/skyDirs.length);}
  // Aproximação de cavidade difusa: contribuição média uniforme por ambiente.
  // Usa área de superfícies e refletâncias informadas, não é radiosidade espacial.
  function refletir(s,media){
    if(!$('luzReflexo').checked)return 0;
    const a=s.largura*s.profundidade/10000,h=P.forroDe(s.id)/100,wall=2*(s.largura+s.profundidade)/100*h;
    const total=2*a+wall,r=id=>Math.max(0,Math.min(.95,(Number($(id).value)||0)/100)),rf=r('luzRefPiso'),rw=r('luzRefParede'),rc=r('luzRefTeto');
    const rho=(a*(rf+rc)+wall*rw)/total;
    return media*(a/total)*rho/Math.max(.1,1-rho);
  }
  function calc(c,m,open=c.open,df=c.df){
    const a=astronomia(Date.parse(day()+'T00:00:00Z')+(m-tz*60)*60000,lat,lon),up=Math.max(0,Math.sin(a.sun.alt*Math.PI/180)),cloud=$('luzCeu').value==='nublado',outside={direct:cloud?0:85000*up*Math.min(1,up*5),diffuse:(cloud?16000:12000)*Math.pow(up,.5)};
    const fonte=artificial.mode(),natural=fonte!=='artificial',eletrica=fonte!=='natural',lights=eletrica?artificial.sources().filter(l=>l.on):[];
    const bearing=+$('solarNorte').value,ds=direcao(a.sun.az,a.sun.alt,bearing),dm=direcao(a.moon.az,a.moon.alt,bearing),moon=a.sun.alt<0?.22*a.illum*Math.max(0,Math.sin(a.moon.alt*Math.PI/180)):0,o={},values=[],groups={};
    const lampKey=JSON.stringify([open,lights]);if(c.lampKey!==lampKey){c.lampKey=lampKey;c.lampLux=Float32Array.from(c.pts,p=>p.blocked?0:artificial.lux(p.p,lights,c.w,open,c.glass));}
    c.pts.forEach((p,i)=>{
      const hit=natural&&outside.direct>0&&!p.blocked?trace(p.p,ds,c.w,open,c.glass):[0,0];
      const nat=p.blocked||!natural?0:hit[0]*outside.direct+df[i]*outside.diffuse+(moon?trace(p.p,dm,c.w,open,c.glass)[0]*moon:0);
      const art=p.blocked||!eletrica?0:c.lampLux[i];values.push({lux:nat+art,nat,art,ref:0,hit:hit[0],dist:hit[1],sky:df[i]});
      if(p.blocked)return;const s=P.malha.porId[p.id],id=s.conjunto==='social'?'social':p.id,g=groups[id]??(groups[id]={area:0,nat:0,art:0});g.area+=p.area;g.nat+=nat*p.area;g.art+=art*p.area;
    });
    const social=P.malha.salas.filter(s=>s.conjunto==='social'),ss= social.length?{...social[0],largura:social[0].largura,profundidade:social.reduce((n,s)=>n+s.profundidade,0)}:null;
    const refs={};for(const [id,g] of Object.entries(groups)){const s=id==='social'?ss:P.malha.porId[id];if(s&&g.area){refs[id]={nat:refletir(s,g.nat/g.area),art:refletir(s,g.art/g.area)};}}
    c.pts.forEach((p,i)=>{if(p.blocked)return;const v=values[i],s=P.malha.porId[p.id],ref=refs[s.conjunto==='social'?'social':p.id]||{nat:0,art:0};v.ref=ref.nat+ref.art;v.lux+=v.ref;
      const z=o[p.id]??(o[p.id]={area:0,sum:0,min:Infinity,max:0,direct:0,meta:0,dist:0,nat:0,art:0,ref:0});z.area+=p.area;z.sum+=v.lux*p.area;z.nat+=v.nat*p.area;z.art+=v.art*p.area;z.ref+=v.ref*p.area;z.min=Math.min(z.min,v.lux);z.max=Math.max(z.max,v.lux);if(v.hit>0){z.direct+=p.area;z.dist=Math.max(z.dist,v.dist);}if(v.lux>=+$('luzMeta').value)z.meta+=p.area;
    });
    return {values,o,outside};
  }
  function draw(c,r){const pos=[],rgb=[],mode=$('luzModo').value;
  shadowMesh.visible=false;$('luzSombraDetalhe').hidden=true;mesh.visible=mode!=='sombras';
  if(mode==='sombras'){if($('luzMapa').checked)shadowMap(c);group.visible=active&&$('luzMapa').checked;return;}
  c.pts.forEach((p,i)=>{const v=r.values[i],[x,y,z]=p.p,dx=p.dx*.495,dz=p.dz*.495,col=p.blocked?new THREE.Color('#777'):cor(mode==='direto'?(v.hit>0?1:0):mode==='ceu'?v.sky:Math.log1p((mode==='artificial'?v.art:mode==='reflexo'?v.ref:v.lux)/30)/Math.log1p(3000/30));for(const [a,b] of [[-1,-1],[1,1],[1,-1],[-1,-1],[-1,1],[1,1]]){pos.push(x+a*dx,y+1,z+b*dz);rgb.push(col.r,col.g,col.b);}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));g.computeBoundingSphere();mesh.geometry.dispose();mesh.geometry=g;group.visible=active&&$('luzMapa').checked;}
  const row=(id,v)=>'<tr><td>'+P.malha.porId[id].nome+'</td><td>'+fmt(v.sum/v.area)+'</td><td>'+fmt(100*v.direct/v.area)+'%</td><td>'+fmt(100*v.meta/v.area)+'%</td><td>'+(v.dist/100).toFixed(1)+' m</td><td>'+fmt(v.min)+'</td><td>'+fmt(v.max)+'</td><td>'+(v.sum>0?(v.min/(v.sum/v.area)).toFixed(2):'—')+'</td></tr>';
  function sync(){$('luzHora').value=clock();$('luzData').value=day();$('luzNorte').value=$('solarNorte').value;$('luzRelogio').textContent=String(Math.floor(clock()/60)).padStart(2,'0')+':'+String(clock()%60).padStart(2,'0');$('luzAz').textContent=$('solarNorte').value+'°';}
  function render(){if(!active)return;try{sync();const c=prepare(),r=calc(c,clock());draw(c,r);$('luzTabela').innerHTML=Object.entries(r.o).map(([id,v])=>row(id,v)).join('');$('luzComponentes').innerHTML=Object.entries(r.o).map(([id,v])=>'<tr><td>'+P.malha.porId[id].nome+'</td><td>'+fmt(v.nat/v.area)+'</td><td>'+fmt(v.art/v.area)+'</td><td>'+fmt(v.ref/v.area)+'</td></tr>').join('');artificial.preview();$('luzFora').textContent='Exterior horizontal estimado: '+fmt(r.outside.direct+r.outside.diffuse)+' lx';$('luzLegenda').textContent=['lux','artificial','reflexo'].includes($('luzModo').value)?'Escala logarítmica: 0 · 30 · 100 · 300 · 1.000 · 3.000+ lx':$('luzModo').value==='sombras'?'Claro: sol direto · escuro: sem sol direto. Modo origens: amarelo P1, azul P2, verde J6.':$('luzModo').value==='direto'?'Azul: sem sol direto · vermelho: sol direto':'Azul: pouco acesso ao céu · vermelho: céu aberto';$('luzStatus').textContent=c.pts.length+' pontos · 64 direções de céu por ponto';pedir();}catch(e){console.error(e);$('luzStatus').textContent='Erro de cálculo: '+e.message;}}
  function update(){if(!active)return;sync();clearTimeout(job);job=setTimeout(render,100);}
  function invalidate(){version++;cache=null;update();}
  function toggle(){active=!active;panel.hidden=!active;$('btLuzNatural').classList.toggle('ativo',active);$('btLuzNatural').setAttribute('aria-pressed',String(active));if(active){artificial.setActive(true);onOpen();update();}else{clearTimeout(job);group.visible=false;artificial.setActive(false);onClose();pedir();}}
  function compare(){if(!active)return;const c=prepare(),a=calc(c,clock(),false,c.open?diffuse(c,false):c.df),b=calc(c,clock(),true,c.open?c.df:diffuse(c,true));$('luzComparacao').innerHTML='<strong>Média (lx): portas fechadas × abertas</strong><table><thead><tr><th>Ambiente</th><th>Fechadas</th><th>Abertas</th></tr></thead><tbody>'+Object.keys(a.o).map(id=>'<tr><td>'+P.malha.porId[id].nome+'</td><td>'+fmt(a.o[id].sum/a.o[id].area)+'</td><td>'+fmt(b.o[id].sum/b.o[id].area)+'</td></tr>').join('')+'</tbody></table>';}
  function compareModels(){
    if(!active)return;
    const c=prepare(),ids=['P1','P2'];
    const scenario=(kind)=>{
      const w=kind==='semAlpendre'?world(P,cantos,$('luzMoveis').checked,{alpendre:false,janela:$('luzJ6').checked}):kind==='semJ6'?world(P,cantos,$('luzMoveis').checked,{alpendre:$('luzAlpendre').checked,janela:false}):c.w;
      const portals=w.portals.map(p=>ids.includes(p.id)?{...p,glass:kind!=='A',grid:kind!=='A'}:p);
      const cc={...c,w:{...w,portals},lampKey:null,lampLux:null};cc.df=diffuse(cc,false);return calc(cc,clock(),false,cc.df);
    };
    const rows=['A','B','semAlpendre','semJ6'].map(scenario);
    $('luzComparacao').innerHTML='<strong>Comparação no horário selecionado · portas fechadas</strong><small>Média estimada da fonte selecionada. A/B com alpendre e J6 conforme seleção; duas últimas colunas isolam a obstrução.</small><table><thead><tr><th>Ambiente</th><th>A opaca</th><th>B vidro</th><th>B sem alpendre</th><th>B sem J6</th></tr></thead><tbody>'+Object.keys(rows[0].o).map(id=>'<tr><td>'+P.malha.porId[id].nome+'</td>'+rows.map(r=>'<td>'+fmt(r.o[id].sum/r.o[id].area)+' lx</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }
  function profile(){if(!active)return;const c=prepare(),samples=[];for(let m=0;m<=1440;m+=60){const v=Object.values(calc(c,m).o),a=v.reduce((n,x)=>n+x.area,0);samples.push({m,lux:a?v.reduce((n,x)=>n+x.sum,0)/a:0,direct:a?100*v.reduce((n,x)=>n+x.direct,0)/a:0});}const max=Math.max(1,...samples.map(s=>s.lux)),pts=samples.map((s,i)=>(12+i*11.5)+','+(90-70*s.lux/max)).join(' ');$('luzPerfil').innerHTML='<strong>Perfil diário da seleção</strong><svg viewBox="0 0 300 110" width="100%"><path d="M12 15V90H288" fill="none" stroke="#888"/><polyline points="'+pts+'" fill="none" stroke="#2f6f5e" stroke-width="2.5"/><g font-size="9" fill="currentColor"><text x="12" y="10">'+fmt(max)+' lx</text><text x="12" y="105">00h</text><text x="137" y="105">12h</text><text x="270" y="105">24h</text></g></svg><table><thead><tr><th>Hora</th><th>Média lx</th><th>Sol direto</th></tr></thead><tbody>'+samples.map(s=>'<tr><td>'+String(s.m/60).padStart(2,'0')+'h</td><td>'+fmt(s.lux)+'</td><td>'+fmt(s.direct)+'%</td></tr>').join('')+'</tbody></table>';}
  const clear=()=>{$('luzComparacao').innerHTML='';$('luzPerfil').innerHTML='';};
  for(const id of ['luzAmbiente','luzAltura','luzPasso','luzPortas','luzVidro','luzMoveis','luzCeu','luzModo','luzMeta','luzMapa','luzReflexo','luzRefParede','luzRefPiso','luzRefTeto','luzAlpendre','luzJ6','luzSombraPasso','luzSombraOrigem'])$(id).addEventListener('change',()=>{clear();update();});
  for(const [id,other] of [['luzHora','solarHora'],['luzData','solarData'],['luzNorte','solarNorte']])$(id).addEventListener('input',()=>{$(other).value=$(id).value;$(other).dispatchEvent(new Event('input'));clear();update();});
  for(const id of ['luzP1','luzP2','luzPortas'])$(id).addEventListener('change',()=>{ctx.onDoors?.();invalidate();clear();});
  let playback=null;
  $('luzReproduzir').onclick=()=>{if(playback!==null){clearInterval(playback);playback=null;$('luzReproduzir').textContent='Reproduzir 24h';return;} $('luzReproduzir').textContent='Pausar';playback=setInterval(()=>{if(!active){clearInterval(playback);playback=null;$('luzReproduzir').textContent='Reproduzir 24h';return;} $('luzHora').value=(clock()+15)%1440;$('luzHora').dispatchEvent(new Event('input'));},400);};
  for(const b of panel.querySelectorAll('[data-luz-hora]'))b.onclick=()=>{$('luzHora').value=b.dataset.luzHora;$('luzHora').dispatchEvent(new Event('input'));};
  $('luzFechar').addEventListener('click',toggle);$('luzComparar').addEventListener('click',()=>setTimeout(compare,20));$('luzDia').addEventListener('click',()=>setTimeout(profile,20));$('luzCompararModelos').addEventListener('click',()=>setTimeout(compareModels,20));
  return {toggle,update,invalidate,get ativo(){return active;},get fonte(){return artificial.mode();}};
}
