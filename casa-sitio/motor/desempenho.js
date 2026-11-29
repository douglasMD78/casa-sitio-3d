// Política adaptativa sem depender do modelo de aparelho. Amostras somente durante movimento.
export function criarDesempenho({mobile=false,dpr=1,modo='auto',onChange=()=>{}}={}){
 let mode=['auto','rapido','alta'].includes(modo)?modo:'auto',level=mobile?1:2,last=0,sum=0,count=0,cooldown=0,slow=0,fast=0;
 const levels=[.65,.85,1,1.25,1.5,2];
 function config(){const cap=mode==='rapido'? .8:mode==='alta'?(mobile?1.5:2):levels[level];return {modo:mode,pixelRatio:Math.min(dpr,cap),sombras:mode==='rapido'?1024:mode==='alta'?2048:level<=1?1024:2048};}
 function reset(){last=0;sum=0;count=0;slow=fast=0;}
 function setMode(m){if(!['auto','rapido','alta'].includes(m))return;mode=m;reset();onChange(config());}
 function sample(t,active){if(mode!=='auto'||!active){reset();return;}if(!last||t-last>1000){last=t;sum=count=0;return;}const dt=Math.min(250,t-last);last=t;sum+=dt;count++;if(count<18)return;const avg=sum/count;sum=count=0;if(t<cooldown)return;if(avg>34){slow++;fast=0;}else if(avg<19){fast++;slow=0;}else slow=fast=0;const max=mobile?4:5;let next=level;if(slow>=2)next=Math.max(0,level-1);if(fast>=5)next=Math.min(max,level+1);if(next!==level){level=next;reset();cooldown=t+2500;onChange(config());}}
 return {config,setMode,sample};
}
