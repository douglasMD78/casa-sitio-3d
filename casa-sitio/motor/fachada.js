// Proposta visual em cm. A base permanece independente da camada de cobertura.
export function embasamento(THREE,grupo,vao,casa,tipo){
  const t=casa.espessuraParede, x=vao.sala.x0-t, z=vao.sala.z1+t;
  const w=vao.sala.x1+t-x, piso=casa.calcada.nivelAlaDormitorios;
  const mat=new THREE.MeshStandardMaterial({color:tipo==='alvenaria'?0xbfb5a5:0xffffff,roughness:.92});
  mat.userData.descartavel=true;
  if(tipo!=='alvenaria'){
    const canvas=document.createElement('canvas');
    canvas.width=1820;canvas.height=132;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#b7a38d';ctx.fillRect(0,0,1820,132);
    const pedra=tipo==='pedra';
    const cores=pedra?['#d5be99','#edd9bd','#c5ac8a','#d8c8ae','#e6cda6']:['#924e36','#a25e44','#894933','#ad694b','#91563e'];
    const h=pedra?44:26.4;
    for(let j=0;j<(pedra?3:5);j++){
      let a=-44*(j%2), y=j*h;
      for(let i=0;a<1820;i++){
        const b=a+(pedra?76+(i*43+j*71)%93:88), d=pedra?9:0;
        ctx.fillStyle=cores[(i*i+3*j+i*j)%5];
        ctx.beginPath();
        ctx.moveTo(a+2+d,y+2);ctx.lineTo(b-2,y+2+d);
        ctx.lineTo(b-2-d,y+h-2);ctx.lineTo(a+2,y+h-2-d);
        ctx.closePath();ctx.fill();a=b;
      }
    }
    mat.map=new THREE.CanvasTexture(canvas);
    mat.addEventListener('dispose',()=>mat.map.dispose());
    mat.map.colorSpace=THREE.SRGBColorSpace;
  }
  function bloco(altura,fundo,base,material){
    const geo=new THREE.BoxGeometry(w,altura,fundo);
    geo.userData.descartavel=true;
    const obj=new THREE.Mesh(geo,material);
    obj.position.set(x+w/2,piso+base+altura/2,z+fundo/2);
    obj.receiveShadow=obj.castShadow=true;
    obj.name='Embasamento J1 '+tipo;
    grupo.add(obj);
  }
  bloco(33,3,0,mat);
  const capa=new THREE.MeshStandardMaterial({color:0xd1c5b1,roughness:.85});
  capa.userData.descartavel=true;
  bloco(2,4,33,capa);
}
