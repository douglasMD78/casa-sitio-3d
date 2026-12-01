import {socialGeometry,socialLights,alternativaFuncional,evaluate,parseIES,clamp} from './decisao-luz.js?v=55';
const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg';
const el=(t,txt,parent)=>{const o=document.createElement(t);if(txt!=null)o.textContent=txt;parent?.append(o);return o;},svg=(t,a,p)=>{const o=document.createElementNS(ns,t);Object.entries(a).forEach(([k,v])=>o.setAttribute(k,v));p.append(o);return o;};
const clone=o=>JSON.parse(JSON.stringify(o)),fmt=v=>Math.round(v).toLocaleString('pt-BR');
const load=async p=>{const r=await fetch(p,{cache:'no-store'});if(!r.ok)throw Error(p);return r.json();};
try{
 const [plan,coz,casa,jan,est,social]=await Promise.all([load('dados/eletrica/cozinha-estudo.json'),load('dados/comodos/cozinha.json'),load('dados/casa.json'),load('dados/comodos/jantar.json'),load('dados/comodos/estar.json'),load('dados/eletrica/social-estudo.json')]),geo=socialGeometry(casa,coz,jan,est),initial=socialLights(plan,coz,social,geo);
 if(!plan.grupos.length&&!social.grupos.length){$('status').textContent='Estudo anterior arquivado. A iluminação será redefinida cômodo por cômodo.';}else{
 const optimized=alternativaFuncional(initial,social,geo);
 let baseline=clone(initial),current=clone(optimized),baseOptions={body:'nenhum',factor:.8},opts={...baseOptions},selected='ilha',pending=null;
 const groups=[...plan.grupos,...social.grupos,...social.alternativaB.grupos];const groupName=id=>groups.find(g=>g.id===id)?.nome||id;
 function button(parent,label,fn){const b=el('button',label,parent);b.type='button';b.onclick=fn;return b;}
 function input(parent,label,value,min,max,step,change){const l=el('label',label,parent);const i=el('input',null,l);i.type='number';i.min=min;i.max=max;i.step=step;i.value=value;i.onchange=()=>{if(!i.value||!Number.isFinite(+i.value)){i.value=value;return;}i.value=clamp(+i.value,min,max);change(+i.value);};return i;}
 function redrawLater(){clearTimeout(pending);pending=setTimeout(render,30);}
 function controls(){
  $('groups').replaceChildren();
  for(const g of groups){const ls=current.filter(l=>l.group===g.id);if(!ls.length)continue;const box=el('div',null,$('groups'));box.className='group';const title=el('label',null,box);title.className='gtitle';const check=el('input',null,title);check.type='checkbox';check.checked=ls.every(l=>l.on);check.indeterminate=ls.some(l=>l.on)&&!check.checked;check.onchange=()=>{ls.forEach(l=>l.on=check.checked);redrawLater();};el('strong',g.id+' · '+g.nome,title);el('small',ls.length+' pontos',box);
  const params=el('div',null,box);params.className='params';
  const hasIES=ls.some(l=>l.ies);const linear=ls.every(l=>l.type==='linear');input(params,linear?'lm por metro instalado':'lm por ponto',Math.round(linear?100*ls.reduce((n,l)=>n+l.lm,0)/ls.reduce((n,l)=>n+l.length,0):ls.reduce((n,l)=>n+l.lm,0)/ls.length),0,10000,10,v=>{ls.forEach(l=>{if(!l.ies){l.lm=linear?Math.round(v*l.length/100):v;l.source='fluxo informado pelo usuário';}});controls();details();redrawLater();});
  input(params,'Abertura (°)',ls[0].angle,5,170,5,v=>{ls.forEach(l=>{if(!l.ies)l.angle=v;});redrawLater();});
  if(['G3','G6'].includes(g.id))input(params,'Base pendente (cm)',ls[0].y+4,140,245,5,v=>{ls.forEach(l=>l.y=v-4);details();redrawLater();});
  el('small',hasIES?'IES ativo em parte ou todo o grupo; curva em cd prevalece.':ls.some(l=>l.source.includes('estimativa'))?'Fluxo provisório estimado por watts.':'Fluxo informado; feixe ainda aproximado.',box);
  }
 }
 function details(){
  const id=$('lamp').value||current[0].id,l=current.find(q=>q.id===id)||current[0];$('lamp').value=l.id;$('lampParams').replaceChildren();
  el('p',l.id+' · '+(l.group==='G8'?'Luz hipotética do depurador (não instalada)':l.type==='linear'?'Perfil linear '+l.length+' cm':l.type==='pendente'?'Pendente':'Embutido de teto')+' · '+l.source,$('lampParams'));
  const d=el('div',null,$('lampParams'));d.className='params';
  const toggle=el('label','Ligada ',d),cb=el('input',null,toggle);cb.type='checkbox';cb.checked=l.on;cb.onchange=()=>{l.on=cb.checked;controls();redrawLater();};
  input(d,'X (cm)',l.x,0,geo.w,1,v=>{l.x=v;redrawLater();});input(d,'Z global desde cozinha (cm)',l.z,0,geo.d,1,v=>{l.z=v;redrawLater();});input(d,'Altura emissora (cm)',l.y,100,geo.h-1,1,v=>{l.y=v;redrawLater();});
  const lm=input(d,'Fluxo (lm)',l.lm,0,10000,10,v=>{l.lm=v;l.source='fluxo informado pelo usuário';controls();redrawLater();});const ang=input(d,'Feixe (°)',l.angle,5,170,1,v=>{l.angle=v;controls();redrawLater();});lm.disabled=ang.disabled=!!l.ies;
  if(l.type!=='linear'){const lab=el('label','Importar fotometria IES axial (opcional)',$('lampParams')),f=el('input',null,lab);f.type='file';f.accept='.ies';f.onchange=async()=>{try{const file=f.files[0];if(!file)return;if(file.size>1000000)throw Error('Arquivo maior que 1 MB.');l.ies=parseIES(await file.text());l.source='IES axial: '+file.name;details();controls();redrawLater();}catch(e){$('message').textContent=e.message;}};if(l.ies)button($('lampParams'),'Remover IES',()=>{l.ies=null;l.source='fluxo informado / estimado';details();controls();redrawLater();});}
 }
 function color(v,t){const q=v/t;return q<.4?'#546a9d':q<.8?'#75a6bd':q<1?'#e6c771':q<1.5?'#75ad81':'#2c795c';}
 function draw(res){
  $('map').replaceChildren();const s=svg('svg',{viewBox:'-25 -30 '+(geo.w+50)+' '+(geo.d+65),role:'img','aria-label':'Mapa de luz direta da superfície selecionada'},$('map'));
  svg('rect',{width:geo.w,height:geo.d,fill:'#f0eee4',stroke:'#879388','stroke-width':2},s);
  for(const f of geo.furniture.filter(f=>!f.upper))svg('rect',{x:f.b[0],y:f.b[4],width:f.b[1]-f.b[0],height:f.b[5]-f.b[4],fill:'#d5c9b7',stroke:'#a79c8b'},s);
  const z=res[selected];for(const p of z.cells){const node=svg('rect',{x:p.x-p.dx/2,y:p.z-p.dz/2,width:p.dx,height:p.dz,fill:color(p.lux,z.target),stroke:'#ffffff','stroke-width':.4},s);const t=svg('title',{},node);t.textContent=fmt(p.lux)+' lx · X '+p.x.toFixed(1)+' / Z '+p.z.toFixed(1)+' cm';}
  for(const f of geo.furniture.filter(f=>f.upper))svg('rect',{x:f.b[0],y:f.b[4],width:f.b[1]-f.b[0],height:f.b[5]-f.b[4],fill:'none',stroke:'#5e5d5b','stroke-dasharray':'3 3'},s);
  for(const b of geo.people[opts.body]||[])svg('rect',{x:b[0],y:b[4],width:b[1]-b[0],height:b[5]-b[4],fill:'#68473d',opacity:.8},s);
  for(const l of current){const node=svg('g',{role:'button',tabindex:0,'aria-label':l.id},s),g=groups.find(g=>g.id===l.group);const fill=l.on?g?.cor||'#555':'#e3e2de';if(l.type==='linear'){svg('rect',{x:l.x-3,y:l.z-l.length/2,width:6,height:l.length,rx:1,fill,stroke:'#333','stroke-width':1,...(l.group==='G8'?{'stroke-dasharray':'4 2'}:{})},node);}else if(l.type==='pendente'){svg('circle',{cx:l.x,cy:l.z,r:14,fill:'none',stroke:'#555','stroke-dasharray':'3 2'},node);svg('rect',{x:l.x-6,y:l.z-6,width:12,height:12,fill,stroke:'#333'},node);}else svg('circle',{cx:l.x,cy:l.z,r:7,fill,stroke:'#333','stroke-width':1},node);const t=svg('text',{x:l.x+9,y:l.z-7,'font-size':9,fill:'#29352b'},node);t.textContent=l.id.replace('COZ-','').replace('JAN-EST-','J-').replace('EST-EST-','E-');node.onclick=()=>{$('lamp').value=l.id;details();$('edit').open=true;};node.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();node.onclick();}};}
  for(const room of geo.rooms){if(room.z)svg('path',{d:'M0 '+room.z+'H'+geo.w,stroke:'#656e68','stroke-dasharray':'6 4'},s);const t=svg('text',{x:geo.w-8,y:room.z+17,'font-size':12,'text-anchor':'end',fill:'#45594b'},s);t.textContent=room.name;}for(const [x,y,v] of [[geo.w/2,-12,'Fundos · '+geo.w+' cm'],[geo.w/2,geo.d+23,'Frente · estar']]){const t=svg('text',{x,y,'font-size':12,'text-anchor':'middle',fill:'#4d594f'},s);t.textContent=v;}
 }
 function render(){
  const A=evaluate(geo,baseline,baseOptions),B=evaluate(geo,current,opts);draw(B);$('depStatus').textContent=current.some(l=>l.group==='G8'&&l.on)?'ATENÇÃO: hipótese de luz do depurador ligada; não é luminária instalada.':'Depurador: luz não contabilizada. O cooktop ainda requer confirmação.';
  $('stats').replaceChildren();const r=B[selected];for(const [v,n] of [[fmt(r.mean)+' lx','Média direta'],[fmt(r.min)+' lx','Mínima'],[r.uniformity.toFixed(2),'Uniformidade mín./média'],[fmt(r.coverage)+'%','Área acima da meta']]){const e=el('div',null,$('stats'));el('strong',v,e);el('small',n,e);}
  $('results').replaceChildren();for(const z of geo.zones){const a=A[z.id],b=B[z.id],tr=el('tr',null,$('results'));if(z.id===selected)tr.className='selected';const td=el('td',null,tr);button(td,z.name,()=>{selected=z.id;$('zone').value=selected;render();});for(const v of [z.target,fmt(a.mean),fmt(b.mean),fmt(b.min),b.uniformity.toFixed(2),fmt(b.coverage)+'%'])el('td',v,tr);const c=el('td',b.coverage>=90?'≥90% da meta':b.mean<z.target?'Média abaixo':'Pontos abaixo',tr);c.className=b.coverage>=90?'good':'review';}
  $('assumptions').textContent='A: '+baseOptions.body+' · fator '+baseOptions.factor.toFixed(2)+' | B: '+opts.body+' · fator '+opts.factor.toFixed(2)+' · '+current.filter(l=>l.on).length+' pontos ligados · '+current.filter(l=>l.on&&l.ies).length+' com IES. Luz direta apenas; grade de 10 cm.';
  $('message').textContent='';
 }
 $('zone').replaceChildren(...geo.zones.map(z=>new Option(z.name,z.id)));$('zone').value=selected;$('zone').onchange=()=>{selected=$('zone').value;render();};
 function lamps(){const prev=$('lamp').value;$('lamp').replaceChildren(...current.map(l=>new Option(l.id+' · '+groupName(l.group),l.id)));if(current.some(l=>l.id===prev))$('lamp').value=prev;}lamps();$('lamp').onchange=details;
 $('body').onchange=()=>{opts.body=$('body').value;render();};$('factor').onchange=()=>{opts.factor=+$('factor').value;render();};
 for(const c of social.cenas)button($('presets'),c.nome,()=>{current.forEach(l=>l.on=c.grupos.includes(l.group));controls();details();render();});
 $('baseline').onclick=()=>{baseline=clone(current);baseOptions={...opts};render();};
 function resetTo(source){current=clone(source);opts={body:'nenhum',factor:.8};$('body').value=opts.body;$('factor').value=opts.factor;lamps();controls();details();render();}
 $('reset').onclick=()=>resetTo(optimized);$('original').onclick=()=>resetTo(initial);$('baseReset').onclick=()=>{baseline=clone(initial);baseOptions={body:'nenhum',factor:.8};render();};
 $('print').onclick=()=>window.print();$('export').onclick=()=>{const data={status:'estudo, não executar',referencia:'X desde a esquerda do vão; Z desde os fundos da cozinha; Y do piso acabado. Cotas em cm.',baseline,baseOptions,current,opts,result:evaluate(geo,current,opts)};const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='social-estudo-luz.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
 controls();details();render();$('status').textContent='Vão social integrado · '+geo.w+' × '+geo.d+' cm · forro '+geo.h+' cm. Nenhuma edição altera o projeto oficial.';
}}catch(e){$('status').textContent='Erro: '+e.message;console.error(e);}
