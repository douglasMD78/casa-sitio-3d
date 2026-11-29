// Avatar procedural estilizado a partir da referência; não é escaneamento facial.
export function criarAvatarLu(THREE,parent){
 const g=new THREE.Group();parent.add(g);g.name='Luiza · avatar estilizado';g.visible=false;
 const skin=new THREE.MeshStandardMaterial({color:0xb87e61,roughness:.85}),hair=new THREE.MeshStandardMaterial({color:0x30221e,roughness:.8}),lace=new THREE.MeshStandardMaterial({color:0xfff7ed,roughness:.95}),shoe=new THREE.MeshStandardMaterial({color:0xe9d9c8});
 const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff2ed';ctx.fillRect(0,0,128,128);ctx.fillStyle='#c85d71';ctx.globalAlpha=.6;for(let i=0;i<128;i+=32){ctx.fillRect(i,0,16,128);ctx.fillRect(0,i,128,16);}ctx.globalAlpha=1;
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(7,5);const dress=new THREE.MeshStandardMaterial({map:tex,roughness:.92,side:THREE.DoubleSide});
 function mesh(geo,mat,x,y,z,p=g){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);p.add(m);return m;}
 function oval(mat,x,y,z,sx,sy,sz,p=g){const m=mesh(new THREE.SphereGeometry(1,18,12),mat,x,y,z,p);m.scale.set(sx,sy,sz);return m;}
 const torso=mesh(new THREE.CylinderGeometry(18,13,32,28),dress,0,111,0);torso.scale.z=.65;
 const skirt=mesh(new THREE.CylinderGeometry(13,24,48,32,1,true),dress,0,72,0);skirt.scale.z=.73;
 mesh(new THREE.CylinderGeometry(5,5.5,7,12),skin,0,132,0);
 oval(skin,0,144,0,9.6,12.5,9.3);
 oval(hair,0,150,-2,10.9,7,9.5);
 oval(hair,0,124,-7,12,23,5);
 for(const s of [-1,1])oval(hair,s*9,132,-2,3.7,15,4);
 // Decote quadrado branco; face estilizada com olhos e sorriso.
 mesh(new THREE.BoxGeometry(26,2.5,1.3),lace,0,125,11);
 for(const s of [-1,1])mesh(new THREE.BoxGeometry(2.5,7,1.3),lace,s*12,129,10);
 const eye=new THREE.MeshStandardMaterial({color:0x372521});for(const s of [-1,1])oval(eye,s*3.5,146,8.7,1,.65,.4);
 oval(new THREE.MeshStandardMaterial({color:0x9c4f51}),0,139.5,8.8,2.8,.85,.5);
 const legs=[],arms=[];
 for(const s of [-1,1]){
  const l=new THREE.Group();l.position.set(s*8,61,0);g.add(l);mesh(new THREE.CylinderGeometry(6.6,4,55,14),skin,0,-27.5,0,l);oval(shoe,0,-57,3,5,4,9,l);legs.push(l);
  const a=new THREE.Group();a.position.set(s*18,123,0);g.add(a);mesh(new THREE.CylinderGeometry(7.2,6.5,16,18),dress,0,-7,0,a);mesh(new THREE.CylinderGeometry(6.7,6.7,3,18),lace,0,-16,0,a);mesh(new THREE.CylinderGeometry(4.6,3.4,28,12),skin,0,-30,0,a);oval(skin,0,-46,0,4,5,3,a);a.rotation.z=s*.1;arms.push(a);
 }
 return {g,legs,arms};
}
