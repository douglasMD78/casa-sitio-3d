// Fotometria artificial aproximada (cm, lm, cd, lx), independente de WebGL.
// Inclui reflexão difusa opcional. Não substitui IES, simulação validada, luz natural ou UGR.
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function segmentBox(p,d,b){
 let lo=.00001,hi=.99999;
 for(let k=0;k<3;k++){const a=b[k*2],z=b[k*2+1];if(Math.abs(d[k])<1e-9){if(p[k]<=a||p[k]>=z)return false;continue;}const t=(a-p[k])/d[k],u=(z-p[k])/d[k];lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));if(hi<=lo)return false;}
 return true;
}
const box=(x,z,w,d,y,h)=>[x,x+w,y,y+h,z,z+d];
export function geometry(room,coz){
 const get=id=>{const p=coz.pecas.find(q=>q.id===id);if(!p)throw Error('Peça não encontrada: '+id);return p;};
 const rear=get('COZ-BANCADA-FUNDOS'),left=get('COZ-BANCADA-ESQUERDA'),is=get('COZ-ILHA-APOIO'),fr=get('COZ-GELADEIRA-RM905'),cu=rear.cuba,ck=left.cooktop;
 const rearX=rear.daEsquerda||0,leftZ=left.dosFundos||0,ix=is.daEsquerda,iz=is.dosFundos,ckZ=leftZ+ck.dosFundos,ckX=(left.profundidade-ck.profundidade)/2;
 const furniture=[{name:'Bancada dos fundos',b:box(rearX,0,rear.largura,rear.profundidade,0,rear.altura)},{name:'Bancada lateral',b:box(0,leftZ,left.profundidade,left.largura,0,left.altura)},{name:'Ilha',b:box(ix,iz,is.largura,is.profundidade,0,is.altura)},{name:'Geladeira',b:box(fr.daEsquerda,fr.dosFundos||0,fr.largura,fr.profundidade,0,fr.altura)}];
 for(const p of coz.pecas.filter(p=>p.tipo==='armario'&&p.parede==='esquerda'))furniture.push({name:p.nome||p.id,b:box(p.afastamento||0,p.dosFundos,p.profundidade,p.largura,p.doPiso,p.altura),upper:true});
 const zones=[
 {id:'pia',name:'Pia',rect:[rearX+cu.daEsquerda,cu.dosFundos,cu.largura,cu.profundidade],y:rear.altura+1,target:500},
 {id:'fundos',name:'Bancada dos fundos',rect:[rearX+5,5,rear.largura-10,rear.profundidade-10],y:rear.altura+1,target:500,exclude:[[rearX+cu.daEsquerda,cu.dosFundos,cu.largura,cu.profundidade]]},
 {id:'lateral',name:'Preparo lateral',rect:[5,leftZ+5,left.profundidade-10,left.largura-10],y:left.altura+1,target:500,exclude:[[ckX,ckZ,ck.profundidade,ck.largura]]},
 {id:'cooktop',name:'Cooktop',rect:[ckX,ckZ,ck.profundidade,ck.largura],y:left.altura+ck.altura+1,target:500},
 {id:'ilha',name:'Ilha / gravação',rect:[ix+5,iz+5,is.largura-10,is.profundidade-10],y:is.altura+1,target:500},
 {id:'circulacao',name:'Circulação (piso)',rect:[5,5,room.largura-10,room.profundidade-10],y:1,target:200,exclude:furniture.filter(f=>!f.upper).map(f=>[f.b[0],f.b[4],f.b[1]-f.b[0],f.b[5]-f.b[4]])}
 ];
 const people={nenhum:[],pia:[box(rearX+cu.daEsquerda+cu.largura/2-20,rear.profundidade+10,40,28,0,157)],lateral:[box(left.profundidade+10,ckZ+ck.largura/2-20,28,40,0,157)],ilha:[box(ix+is.largura/2-20,iz-38,40,28,0,157)]};
 return {w:room.largura,d:room.profundidade,h:coz.forro.altura,furniture,zones,people};
}
export function initialLights(plan,coz){
 return plan.grupos.flatMap(g=>g.pontos.map(q=>{
  const p=coz.pecas.find(v=>v.id===q.id);if(!p)throw Error('Luminária ausente: '+q.id);
  const type=q.tipo==='perfil'?'linear':q.tipo==='pendente'?'pendente':'teto',y=type==='linear'?q.baseDoPiso-1:type==='pendente'?q.baseDoPiso-4:coz.forro.altura-3;
  return {id:q.id,group:g.id,x:q.x,z:q.z,y,type,length:q.comprimento||0,lm:p.lumens??p.fluxoLuminoso??Math.round(p.potencia*90),watts:p.potencia,angle:p.abertura??(type==='linear'?100:90),source:p.lumens!=null||p.fluxoLuminoso!=null?'fluxo informado':'estimativa 90 lm/W',on:true,ies:null};
 }));
}
const inside=(x,z,r)=>x>=r[0]&&x<=r[0]+r[2]&&z>=r[1]&&z<=r[1]+r[3];
export function sampleZone(z,step=10){
 const [x0,z0,w,d]=z.rect,nx=Math.ceil(w/step),nz=Math.ceil(d/step),dx=w/nx,dz=d/nz,out=[];
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(i+.5)*dx,v=z0+(j+.5)*dz;if((z.exclude||[]).some(r=>inside(x,v,r)))continue;out.push({x,z:v,y:z.y,dx,dz,area:dx*dz});}
 return out;
}
// LM-63 Type C, TILT=NONE, uma curva vertical axial. Demais tipos são rejeitados, não reinterpretados.
export function parseIES(text){
 const m=String(text).match(/(?:^|\r?\n)\s*TILT\s*=\s*([^\r\n]+)\r?\n/i);if(!m||m[1].trim().toUpperCase()!=='NONE')throw Error('Apenas IES com TILT=NONE.');
 const raw=text.slice(m.index+m[0].length).trim().split(/[\s,]+/).map(Number);
 if(raw.some(x=>!Number.isFinite(x))||raw.length<16)throw Error('Dados IES inválidos.');
 const [lamps,lumens,mult,nv,nh,type,units]=raw;
 if(type!==1||nh!==1||!Number.isInteger(nv)||nv<2||nv>1000||mult<=0)throw Error('Suportado apenas Type C axial (1 ângulo horizontal).');
 const vert=raw.slice(13,13+nv),horizontal=raw[13+nv],cd=raw.slice(14+nv,14+2*nv).map(v=>v*mult);
 if(cd.length!==nv||Math.abs(horizontal)>1e-6||vert[0]!==0||vert[nv-1]>180||vert[nv-1]<90||vert.some((v,i)=>i&&v<=vert[i-1])||cd.some(v=>v<0))throw Error('Curva axial incompleta ou inválida.');
 return {vert,cd,lamps,lumens,mult,units};
}
function iesCd(ies,theta){const a=ies.vert,c=ies.cd;if(theta<a[0]||theta>a[a.length-1])return 0;let i=1;while(i<a.length-1&&theta>a[i])i++;const k=(theta-a[i-1])/(a[i]-a[i-1]);return c[i-1]+k*(c[i]-c[i-1]);}
// Perfil angular compartilhado: meia intensidade no ângulo nominal e integral
// exata do smoothstep do SpotLight. Sem IES, continua sendo hipótese de distribuição.
export const VISUAL_LUX_SCALE=100;
export function spotProfile(angle=90){
 const h=Math.cos(clamp(angle,5,170)*Math.PI/360),outer=Math.max(Math.cos(Math.PI*.499),2*h-1),inner=Math.min(1,2*h-outer);
 const cutoff=Math.acos(outer),start=Math.acos(inner);
 return {outer,inner,cutoff,penumbra:1-start/cutoff,solid:2*Math.PI*(1-(outer+inner)/2)};
}
export function beamCd(lm,angle,cos){
 const s=spotProfile(angle),t=clamp((cos-s.outer)/(s.inner-s.outer),0,1);
 return lm/s.solid*t*t*(3-2*t);
}
export function directNormal(point,normal,l,boxes){
 const length=l.type==='linear'?Math.max(2,Math.ceil(l.length/12)):1;
 const radius=l.diameter>0?l.diameter/2:0;
 const offsets=radius>0?[[0,0],...Array.from({length:6},(_,i)=>[radius*.68*Math.cos(i*Math.PI/3),radius*.68*Math.sin(i*Math.PI/3)])]:Array.from({length},(_,i)=>{const off=((i+.5)/length-.5)*(l.length||0);return l.axis==='x'?[off,0]:[0,off];});
 let sum=0;
 for(const [ox,oz] of offsets){
  const pos=[l.x+ox,l.y,l.z+oz],p=[point.x,point.y,point.z],d=pos.map((v,j)=>v-p[j]);
  const dist=Math.hypot(...d),cos=d[1]/dist,recv=d.reduce((n,v,i)=>n+v*normal[i],0)/dist;
  if(!Number.isFinite(cos)||cos<=0||recv<=0||dist<2)continue;
  if(boxes.some(b=>segmentBox(p,d,b)))continue;
  const cd=l.ies?iesCd(l.ies,Math.acos(clamp(cos,0,1))*180/Math.PI):beamCd(l.lm,l.angle,cos);
  sum+=cd*recv/(dist/100)**2/offsets.length;
 }return sum;
}
export function direct(point,l,boxes){return directNormal(point,[0,1,0],l,boxes);}
/* Legacy axial approximation retained only for historical regression comparisons. */
export function directLegacy(point,l,boxes){
 const n=l.type==='linear'?Math.max(2,Math.ceil(l.length/12)):1;let sum=0;
 for(let i=0;i<n;i++){
  const pos=[l.x,l.y,l.z+(n===1?0:((i+.5)/n-.5)*l.length)],p=[point.x,point.y,point.z],d=pos.map((v,j)=>v-p[j]);
  const dist=Math.hypot(...d),cos=d[1]/dist;if(!Number.isFinite(cos)||cos<=0||dist<2)continue;
  if(boxes.some(b=>segmentBox(p,d,b)))continue;
  const exp=Math.log(.5)/Math.log(Math.cos(clamp(l.angle,5,170)*Math.PI/360));
  const cd=l.ies?iesCd(l.ies,Math.acos(clamp(cos,0,1))*180/Math.PI)/n:l.lm*(exp+1)/(2*Math.PI*n)*Math.pow(cos,exp);
  sum+=cd*cos/(dist/100)**2;
 }return sum;
}
// Discretização difusa de superfícies. Aproximação de radiosidade com até dois
// rebatimentos, visibilidade por caixas e refletâncias explícitas (não fotometria medida).
export function reflectionModel(geo,lights,{body='nenhum',rho={floor:.45,wall:.72,ceiling:.82,furniture:.55},step=120,bounces=2}={}){
 const boxes=geo.furniture.map(f=>f.b).concat(geo.people[body]||[]),active=lights.filter(l=>l.on),patches=[];
 const add=(a,b,u0,u1,v0,v1,axis,plane,n,kind)=>{
  const nu=Math.ceil((u1-u0)/step),nv=Math.ceil((v1-v0)/step),du=(u1-u0)/nu,dv=(v1-v0)/nv;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const p=[0,0,0];p[axis]=plane;p[a]=u0+(i+.5)*du;p[b]=v0+(j+.5)*dv;
   if(boxes.some(q=>p.every((x,k)=>x>q[k*2]+.01&&x<q[k*2+1]-.01)))continue;
   // Aberturas não são superfícies opacas refletoras. Aproximação pelo centro do patch.
   if(kind==='wall'&&(geo.openings||[]).some(o=>o.axis===axis&&Math.abs(o.plane-plane)<2&&p[o.along]>=o.u0&&p[o.along]<=o.u1&&p[1]>=o.y0&&p[1]<=o.y1))continue;
   patches.push({p,n,area:du*dv/10000,rho:clamp(rho[kind]??.5,0,.9),kind});
  }
 };
 const w=geo.w,d=geo.d,h=geo.h;
 add(0,2,0,w,0,d,1,.5,[0,1,0],'floor');add(0,2,0,w,0,d,1,h-.5,[0,-1,0],'ceiling');
 add(2,1,0,d,0,h,0,.5,[1,0,0],'wall');add(2,1,0,d,0,h,0,w-.5,[-1,0,0],'wall');
 add(0,1,0,w,0,h,2,.5,[0,0,1],'wall');add(0,1,0,w,0,h,2,d-.5,[0,0,-1],'wall');
 for(const f of geo.furniture){const q=f.b;if(q[3]>=h-2)continue;add(0,2,q[0],q[1],q[4],q[5],1,q[3]+.5,[0,1,0],'furniture');}
 const coupling=(p,n,s)=>{
  const v=s.p.map((x,i)=>x-p[i]),r=Math.hypot(...v);
  if(r<5)return 0;
  const a=v.reduce((t,x,i)=>t+x*n[i],0)/r,b=-v.reduce((t,x,i)=>t+x*s.n[i],0)/r;
  if(a<=0||b<=0||boxes.some(q=>segmentBox(p,v,q)))return 0;
  return Math.min(.8,a*b*s.area/(Math.PI*(r/100)**2));
 };
 const weights=(p,n)=>{const a=patches.map(s=>coupling(p,n,s)),total=a.reduce((x,y)=>x+y,0);if(total>1)for(let i=0;i<a.length;i++)a[i]/=total;return a;};
 const incoming=patches.map(s=>active.reduce((n,l)=>n+directNormal({x:s.p[0],y:s.p[1],z:s.p[2]},s.n,l,boxes),0));
 let exit=patches.map((s,i)=>incoming[i]*s.rho);
 const total=exit.slice(),matrix=bounces>1?patches.map(s=>weights(s.p,s.n)):null;
 for(let k=1;k<bounces;k++){exit=patches.map((s,i)=>s.rho*matrix[i].reduce((n,v,j)=>n+v*exit[j],0));for(let i=0;i<total.length;i++)total[i]+=exit[i];}
 return {patches:patches.length,at(point,normal=[0,1,0]){const p=[point.x,point.y,point.z];return weights(p,normal).reduce((n,v,i)=>n+v*total[i],0);},
 // Projeta a radiância difusa incidente em 9 coeficientes SH (ordem do Three.js).
 // Lux / pi -> luminância lambertiana, vezes ângulo sólido e função base.
 probe(point){
  const p=[point.x,point.y,point.z],sh=new Float64Array(9);let solid=0;
  for(let i=0;i<patches.length;i++){const s=patches[i],v=s.p.map((x,k)=>x-p[k]),r=Math.hypot(...v);if(r<5||total[i]<=0)continue;
   const [x,y,z]=v.map(x=>x/r),cos=-(x*s.n[0]+y*s.n[1]+z*s.n[2]);if(cos<=0||boxes.some(b=>segmentBox(p,v,b)))continue;
   const omega=Math.min(2*Math.PI,cos*s.area/(r/100)**2),l=total[i]*omega/Math.PI;solid+=omega;
   const basis=[.282095,.488603*y,.488603*z,.488603*x,1.092548*x*y,1.092548*y*z,.315392*(3*z*z-1),1.092548*x*z,.546274*(x*x-y*y)];
   for(let j=0;j<9;j++)sh[j]+=l*basis[j];
  }
  if(solid>4*Math.PI)for(let j=0;j<9;j++)sh[j]*=4*Math.PI/solid;
  return sh;
 }};
}
export function evaluate(geo,lights,{body='nenhum',factor=.8,step=10,reflection=false}={}){
 const boxes=geo.furniture.map(f=>f.b).concat(geo.people[body]||[]),active=lights.filter(l=>l.on),values={},bounce=reflection?reflectionModel(geo,active,{body,...(typeof reflection==='object'?reflection:{})}):null;
 for(const zone of geo.zones){
  const cells=sampleZone(zone,step).map(p=>{const d=active.reduce((n,l)=>n+direct(p,l,boxes),0)*factor,r=bounce?bounce.at(p)*factor:0;return {...p,direct:d,reflected:r,lux:d+r};});
  const a=cells.reduce((n,c)=>n+c.area,0),mean=a?cells.reduce((n,c)=>n+c.lux*c.area,0)/a:0,min=cells.length?Math.min(...cells.map(c=>c.lux)):0,max=cells.length?Math.max(...cells.map(c=>c.lux)):0,coverage=a?100*cells.filter(c=>c.lux>=zone.target).reduce((n,c)=>n+c.area,0)/a:0;
  values[zone.id]={...zone,cells,mean,min,max,coverage,uniformity:mean?min/mean:0,directMean:a?cells.reduce((n,c)=>n+c.direct*c.area,0)/a:0,reflectedMean:a?cells.reduce((n,c)=>n+c.reflected*c.area,0)/a:0};
 }return values;
}

export function socialGeometry(casa,coz,jan,est){
 const rooms=['cozinha','jantar','estar'].map(id=>casa.comodos.find(s=>s.id===id)),[k,j,e]=rooms;
 if(rooms.some(s=>!s)||rooms.some(s=>s.x!==k.x||s.largura!==k.largura)||j.z!==k.z+k.profundidade||e.z!==j.z+j.profundidade)throw Error('Vão social não retangular/contínuo: revisar geometria.');
 if([coz,jan,est].some(d=>d.forro.altura!==coz.forro.altura))throw Error('Alturas de forro divergentes.');
 const geo=geometry(k,coz),offJ=j.z-k.z,offE=e.z-k.z,mesa=jan.pecas.find(p=>p.id==='JAN-MESA-6-OPCOES'),sofa=est.pecas.find(p=>p.id==='EST-SOFA-BIBLIOTECA'),rack=est.pecas.find(p=>p.id==='EST-RACK'),tv=est.pecas.find(p=>p.id==='EST-PAINEL-TV');
 if(!mesa||!sofa||!rack||!tv)throw Error('Mobiliário social ausente.');
 const f=(p,off)=>p.parede==='direita'?box(k.largura-p.profundidade,off+p.dosFundos,p.profundidade,p.largura,p.doPiso||0,p.altura):box(p.daEsquerda,off+p.dosFundos,['direita','esquerda'].includes(p.frentePara)?p.profundidade:p.largura,['direita','esquerda'].includes(p.frentePara)?p.largura:p.profundidade,p.doPiso||0,p.altura);
 const mt=f(mesa,offJ),sf=f(sofa,offE),rk=f(rack,offE),tvb=f(tv,offE);
 geo.furniture.push({name:'Mesa de jantar (posição de referência)',b:mt},{name:'Sofá (envelope de estudo)',b:sf},{name:'Rack',b:rk},{name:'TV',b:tvb,upper:true});
 const rect=b=>[b[0],b[4],b[1]-b[0],b[5]-b[4]];
 geo.zones.push({id:'mesa',name:'Jantar · mesa',rect:rect(mt),y:mesa.altura+1,target:200},{id:'jantar-piso',name:'Jantar · circulação',rect:[5,offJ+5,k.largura-10,j.profundidade-10],exclude:[rect(mt)],y:1,target:150},{id:'estar-piso',name:'Estar · circulação',rect:[5,offE+5,k.largura-10,e.profundidade-10],exclude:[rect(sf),rect(rk)],y:1,target:100},{id:'estar-sofa',name:'Estar · plano de leitura (referência)',rect:[sf[0]+10,sf[4]+10,sf[1]-sf[0]-20,sf[5]-sf[4]-20],y:sofa.altura+1,target:150});
 // Rotas internas: somente áreas livres, excluindo os envelopes de mobiliário.
 const excl=geo.furniture.filter(f=>!f.upper).map(f=>rect(f.b));
 const route=(id,name,r)=>({id,name,rect:r,y:1,target:100,exclude:excl});
 geo.zones.push(route('rota-esq','Estar · atrás do sofá',[10,offE+10,85,e.profundidade-25]),route('rota-dir','Estar · frente do sofá',[305,offE+10,100,e.profundidade-25]));
 for(const [id,n] of [['P1','Entrada principal'],['P2','Acesso varanda'],['V4','Acesso corredor'],['P9','Acesso despensa']]){
 const a=casa.aberturas.find(a=>a.id===id),owner=casa.comodos.find(s=>s.id===a.comodo);if(!a||!owner)continue;const off=owner.z-k.z;
 let r;if(id==='P1')r=[a.daEsquerda,off+owner.profundidade-95,a.largura,90];else if(id==='P2')r=[k.largura-85,off+a.dosFundos,80,a.largura];else if(id==='V4')r=[5,off+a.dosFundos,80,a.largura];else r=[k.largura-80,off+a.dosFundos,75,a.largura];geo.zones.push(route(id,n,r));}
 geo.d=e.z+e.profundidade-k.z;geo.rooms=rooms.map(s=>({id:s.id,name:s.nome,z:s.z-k.z,d:s.profundidade}));geo.openings=[];for(const a of casa.aberturas||[]){const s=rooms.find(q=>q.id===a.comodo);if(!s)continue;const axis=['esquerda','direita'].includes(a.parede)?0:2,along=axis===0?2:0,plane=a.parede==='esquerda'?0:a.parede==='direita'?geo.w:a.parede==='fundos'?s.z-k.z:s.z-k.z+s.profundidade;if(axis===2&&plane!==0&&plane!==geo.d)continue;const start=axis===0?s.z-k.z+(a.dosFundos??0):(a.daEsquerda??0);geo.openings.push({axis,along,plane,u0:start,u1:start+a.largura,y0:a.peitoril||0,y1:(a.peitoril||0)+a.altura});}return geo;
}
export function socialLights(kitchen,coz,social,geo){
 if(social.baselineV40)return social.baselineV40.map(l=>({...l}));
 const lights=initialLights(kitchen,coz);
 for(const g of social.grupos){const off=geo.rooms.find(r=>r.id===g.ambiente).z;for(const q of g.pontos)lights.push({id:q.id,group:g.id,x:q.x,z:q.z+off,y:q.y,type:q.tipo,length:0,lm:q.lm,angle:q.angle,source:'fluxo hipotético de estudo',on:true,ies:null});}
 return lights;
}

export function alternativaFuncional(initial,social,geo){
 const b=social.alternativaB,changes=new Map(b.alteracoes.map(q=>[q.id,q]));
 const out=initial.map(l=>changes.has(l.id)?{...l,...changes.get(l.id),source:'fluxo de projeto em estudo'}:{...l});
 for(const g of b.grupos){const off=geo.rooms.find(r=>r.id===g.ambiente).z;for(const q of g.pontos)out.push({id:q.id,group:g.id,x:q.x,z:q.z+off,y:q.y,type:q.tipo,length:q.length||0,lm:q.lm,angle:q.angle,source:'hipótese: iluminação própria do depurador',on:false,ies:null});}
 return out;
}
