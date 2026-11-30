// Executar: node --experimental-default-type=module casa-sitio/tests/luz-nucleo.mjs
import assert from 'node:assert/strict';
import {normalizeEmitter,recordEmitters,directOnNormal,beamCd,localToWorld} from '../motor/luz-nucleo.js';
const l=normalizeEmitter({tipo:'foco',x:0,y:200,z:0,lumens:1000,abertura:115});
const a=directOnNormal([0,100,0],[0,1,0],l),b=directOnNormal([0,0,0],[0,1,0],l);
assert.ok(Math.abs(a/b-4)<1e-9);
assert.equal(directOnNormal([0,100,0],[0,1,0],l,()=>0),0);
assert.equal(directOnNormal([0,100,0],[0,-1,0],l),0);
for(const angle of [30,60,90,115,140,170]){
 let flux=0;for(let i=0;i<10000;i++)flux+=beamCd(1000,angle,(i+.5)/10000)*2*Math.PI/10000;
 assert.ok(Math.abs(flux-1000)<1);
}
const env={frame:'direita',x0:0,x1:10,z0:20,z1:30,y0:100},s={id:'a',x:50,z:80};
assert.deepEqual(localToWorld([3,2,4],env,s),[56,102,103]);
const r={p:{id:'l',tipo:'perfil-embutido'},env,def:{camada:'iluminacao',construir(M){for(let i=0;i<3;i++)M.luz({tipo:'foco',x:i,y:0,z:0,lumens:100});}}};
const src=recordEmitters(r,s,false);assert.equal(src.length,3);assert.equal(src.reduce((n,q)=>n+q.lm,0),300);assert.ok(src.every(q=>!q.on));assert.equal(new Set(src.map(q=>q.key)).size,3);
console.log('V55: núcleo fotométrico aprovado');
