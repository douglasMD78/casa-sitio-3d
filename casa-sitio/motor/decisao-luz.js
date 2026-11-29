// Estudo de iluminação direta (cm, lm, cd, lx), independente de WebGL.
// Não substitui cálculo profissional. Não estima luz natural, reflexões, UGR nem reprodução de cor.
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
export function direct(point,l,boxes){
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
export function evaluate(geo,lights,{body='nenhum',factor=.8,step=10}={}){
 const boxes=geo.furniture.map(f=>f.b).concat(geo.people[body]||[]),active=lights.filter(l=>l.on),values={};
 for(const zone of geo.zones){
  const cells=sampleZone(zone,step).map(p=>({...p,lux:active.reduce((n,l)=>n+direct(p,l,boxes),0)*factor}));
  const a=cells.reduce((n,c)=>n+c.area,0),mean=a?cells.reduce((n,c)=>n+c.lux*c.area,0)/a:0,min=cells.length?Math.min(...cells.map(c=>c.lux)):0,max=cells.length?Math.max(...cells.map(c=>c.lux)):0,coverage=a?100*cells.filter(c=>c.lux>=zone.target).reduce((n,c)=>n+c.area,0)/a:0;
  values[zone.id]={...zone,cells,mean,min,max,coverage,uniformity:mean?min/mean:0};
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
 geo.d=e.z+e.profundidade-k.z;geo.rooms=rooms.map(s=>({id:s.id,name:s.nome,z:s.z-k.z,d:s.profundidade}));return geo;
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
