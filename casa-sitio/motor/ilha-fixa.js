// Decisão do proprietário: profundidade fixa da ilha principal, em cm.
export const PROFUNDIDADE_ILHA=100;
export const ilhaProfundidadeFixa=p=>p?.id==='COZ-ILHA-APOIO';
export function normalizarIlhaFixa(d,{migrarBanquetas=false}={}){
 const i=d?.pecas?.find(ilhaProfundidadeFixa);if(!i)return false;
 const antiga=Number(i.profundidade)||90,delta=PROFUNDIDADE_ILHA-antiga;
 if(!delta)return false;
 const z=Number(i.dosFundos),x=Number(i.daEsquerda),w=Number(i.largura)||180;
 if(migrarBanquetas&&delta>0&&Number.isFinite(z)&&Number.isFinite(x)&&['frente',undefined].includes(i.frentePara)){
  for(const b of d.pecas.filter(p=>/^COZ-BANQUETA-\d+$/.test(p.id))){
   const bx=Number(b.daEsquerda),bz=Number(b.dosFundos);
   // Só acompanha banco que estava junto à borda original, sem desfazer afastamentos personalizados.
   if(Number.isFinite(bx)&&Number.isFinite(bz)&&bx<x+w&&bx+(Number(b.largura)||42)>x&&bz>=z+antiga-0.1&&bz<z+PROFUNDIDADE_ILHA+3)b.dosFundos=Math.round((bz+delta)*10)/10;
  }
 }
 i.profundidade=PROFUNDIDADE_ILHA;
 if(typeof i.nome==='string')i.nome=i.nome.replace(/(\d+)\s*[×x]\s*90\b/,'$1×100');
 if(typeof i.obs==='string')i.obs=i.obs.replace(/180×90×90 cm/g,'180×100×90 cm').replace(/ao longo de 90cm/g,'ao longo de 100cm');
 if(typeof i.marcenaria?.laterais==='string')i.marcenaria.laterais=i.marcenaria.laterais.replace(/90cm/g,'100cm');
 return true;
}
