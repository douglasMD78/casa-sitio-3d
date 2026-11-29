const $=s=>document.querySelector(s),ns='http://www.w3.org/2000/svg';
const el=(tag,t,parent)=>{const o=document.createElement(tag);if(t!=null)o.textContent=t;parent?.append(o);return o;};
const svg=(tag,attrs,parent)=>{const o=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))o.setAttribute(k,v);parent?.append(o);return o;};
const load=async path=>{const r=await fetch(path,{cache:'no-store'});if(!r.ok)throw Error(path);return r.json();};
$('#print').onclick=()=>window.print();
try{
 const [p,casa,coz]=await Promise.all([load('dados/eletrica/cozinha-estudo.json'),load('dados/casa.json'),load('dados/comodos/cozinha.json')]);
 const room=casa.comodos.find(c=>c.id==='cozinha');if(!room)throw Error('cozinha');
 $('#status').textContent=p.revisao+' · '+p.status+' · '+room.largura+' × '+room.profundidade+' cm. '+p.forro.observacao;
 const W=room.largura,D=room.profundidade,active=new Set(p.grupos.map(g=>g.id));
 const s=svg('svg',{viewBox:'-38 -38 '+(W+76)+' '+(D+85),role:'img','aria-label':'Planta técnica da cozinha'},$('#plan'));
 const txt=(x,z,t,o={})=>{const q=svg('text',{x,y:z,'font-size':11,fill:'#26352d','text-anchor':'middle',...o},s);q.textContent=t;return q;};
 svg('rect',{x:0,y:0,width:W,height:D,fill:'#f4f2e9',stroke:'#8e9a8e','stroke-width':2},s);
 for(let x=50;x<W;x+=50)svg('path',{d:'M'+x+' 0V'+D,stroke:'#dce1d6','stroke-width':.7},s);
 for(let z=50;z<D;z+=50)svg('path',{d:'M0 '+z+'H'+W,stroke:'#dce1d6','stroke-width':.7},s);
 for(const f of coz.pecas.filter(q=>['COZ-BANCADA-FUNDOS','COZ-BANCADA-ESQUERDA','COZ-GELADEIRA-RM905','COZ-ILHA-APOIO'].includes(q.id))){
  const left=f.id==='COZ-BANCADA-ESQUERDA',x=f.daEsquerda??0,z=f.dosFundos??0,w=left?f.profundidade:f.largura,d=left?f.largura:f.profundidade;
  svg('rect',{x,y:z,width:w,height:d,fill:f.id.includes('GELADEIRA')?'#c2c9cb':'#e0d2bd',stroke:'#918b7d','stroke-width':1},s);
  txt(x+w/2,z+d/2,f.id.includes('GELADEIRA')?'Geladeira':f.id.includes('ILHA')?'Ilha':left?'Bancada':'Bancada');
 }
 const bancada=coz.pecas.find(q=>q.id==='COZ-BANCADA-FUNDOS'),cu=bancada?.cuba;if(cu)svg('rect',{x:cu.daEsquerda,y:cu.dosFundos,width:cu.largura,height:cu.profundidade,rx:3,fill:'#b9c2c4',stroke:'#7c8b8d'},s);
 const ab=casa.aberturas.find(a=>a.id==='J6');if(ab)svg('path',{d:'M'+ab.daEsquerda+' 0h'+ab.largura,stroke:'#7297a9','stroke-width':5},s);
 txt(W/2,-23,'FUNDOS · '+W+' cm',{'font-weight':700});txt(W/2,D+27,'SALA DE JANTAR · frente');txt(-23,D/2,D+' cm',{transform:'rotate(-90 -23 '+D/2+')'});
 const groupNodes=new Map(),groupButtons=new Map();
 for(const g of p.grupos){
  const grp=svg('g',{},s);groupNodes.set(g.id,grp);
  const b=el('button',g.id+' · '+g.nome,$('#groups'));groupButtons.set(g.id,b);b.classList.add('on');b.setAttribute('aria-pressed','true');b.onclick=()=>{active.has(g.id)?active.delete(g.id):active.add(g.id);grp.style.display=active.has(g.id)?'':'none';b.classList.toggle('on',active.has(g.id));b.setAttribute('aria-pressed',String(active.has(g.id)));};
  const info=el('div',null,$('#groupDetails'));info.className='group';el('strong',g.id+' · '+g.nome,info);el('p',g.objetivo+' '+g.tipo,info);
  for(const q of g.pontos){
   const node=svg('g',{'data-id':q.id,tabindex:0,role:'button','aria-label':q.id+' '+g.nome},grp);
   if(q.tipo==='perfil'){svg('rect',{x:q.x-3,y:q.z-q.comprimento/2,width:6,height:q.comprimento,rx:1,fill:g.cor,stroke:'#fff','stroke-width':1.5},node);}else if(q.tipo==='pendente'){svg('circle',{cx:q.x,cy:q.z,r:q.diametro/2,fill:'none',stroke:g.cor,'stroke-width':1.5,'stroke-dasharray':'3 2'},node);svg('rect',{x:q.x-8,y:q.z-8,width:16,height:16,rx:2,fill:g.cor,stroke:'#fff','stroke-width':2},node);}else svg('circle',{cx:q.x,cy:q.z,r:10,fill:g.cor,stroke:'#fff','stroke-width':2},node);svg('path',{d:'M'+(q.x-5)+' '+q.z+'h10 M'+q.x+' '+(q.z-5)+'v10',stroke:'white','stroke-width':1.5},node);
   const lab=svg('text',{x:q.x,y:q.z+24,fill:g.cor,'font-size':11,'text-anchor':'middle','font-weight':700},node);lab.textContent=q.id.replace('COZ-','');
   const show=()=>{$('#point').replaceChildren();el('strong',q.id+' · '+g.nome,$('#point'));el('p','Eixo: '+q.x+' cm da esquerda, '+q.z+' cm dos fundos. '+(q.tipo==='perfil'?'Sob aéreo; base a '+q.baseDoPiso+' cm. ':'Teto; forro a '+p.forro.altura+' cm do piso acabado. ')+g.tipo+'. Proposta não aprovada.',$('#point'));};
   node.onclick=show;node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}};
   const tr=el('tr',null,$('#points'));[q.id,g.id,q.x,q.z,q.tipo==='perfil'?'Perfil linear · '+q.comprimento+' cm / base '+q.baseDoPiso+' cm':q.tipo==='pendente'?'Pendente · base '+q.baseDoPiso+' cm':'Teto · embutido difuso',q.lumens+' lm · estudo'].forEach(v=>el('td',v,tr));
  }
 }
 for(const c of p.cenas||[]){const b=el('button',c.nome,$('#cenas'));b.onclick=()=>{for(const g of p.grupos){const on=c.grupos.includes(g.id);on?active.add(g.id):active.delete(g.id);groupNodes.get(g.id).style.display=on?'':'none';groupButtons.get(g.id).classList.toggle('on',on);groupButtons.get(g.id).setAttribute('aria-pressed',String(on));}};}
 for(const q of p.cargas){const tr=el('tr',null,$('#loads'));[q.id,q.uso,q.local,q.pendencia].forEach(v=>el('td',v,tr));}
 for(const q of p.pendencias)el('li',q,$('#pending'));
}catch(e){$('#status').textContent='Não foi possível carregar o estudo: '+e.message;}
