import * as THREE from 'three';
import {SCALE} from './locomotion.js';
import {bed,setBedState} from './sediment-bed.js';

export function release(group){
 const geometry=new Set(),materials=new Set(),textures=new Set();
 group.traverse(object=>{
  if(object.geometry)geometry.add(object.geometry);
  for(const m of [].concat(object.material||[])){
   materials.add(m);
   for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
  }
  if(object.isInstancedMesh)object.dispose();
 });
 for(const item of [...geometry,...materials,...textures])item.dispose();
 group.clear();
}

function builder(root){
 const batch=new Map();
 const color=(hex)=>new THREE.Color(hex);
 function box(x,y,z,a,b,c,tone){
  const list=batch.get(tone)||[];
  list.push([x*SCALE,y*SCALE,z*SCALE,a*SCALE,b*SCALE,c*SCALE]);
  batch.set(tone,list);
 }
 function label(message,x,y,z,angle=0,width=2.8){
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=128;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#f7f0de';ctx.fillRect(0,0,640,128);
  ctx.fillStyle='#253a38';ctx.textAlign='center';ctx.font='bold 40px system-ui';ctx.fillText(message,320,78,602);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width*SCALE,width*.2*SCALE),material);
  mesh.position.set(x*SCALE,y*SCALE,z*SCALE);mesh.rotation.y=angle;root.add(mesh);
 }
 function flush(){
  const dummy=new THREE.Object3D();
  for(const [tone,list] of batch){
   const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:color(tone)}),list.length);
   for(const [i,[x,y,z,w,h,d]] of list.entries()){
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
   }
   mesh.computeBoundingSphere();root.add(mesh);
  }
 }
 return {box,label,flush};
}

function sediment(root,state){
 const {box,label,flush}=builder(root);
 box(22,-.45,-5.4,52,.90,10.8,0xcfc6ac);
 box(22,-.06,-2.2,52,.16,4.4,0xd9b28a);
 box(22,-1.52,.05,52,3.03,.19,0x7d8071);
 box(22,-3.39,7,54,.14,14,0x9abfc0);
 box(22,.55,-.17,52,.07,.075,0x4b5d54);
 for(let x=-2;x<=47;x+=2)box(x,.28,-.17,.05,.58,.05,0x57695e);
 for(let x=0;x<=44;x+=2)box(x,.025,-4.25,.045,.008,2,0xaba895);
 for(const [x,name] of [[8,'01 / OPEN CONTROL'],[22,'02 / LOW RIDGE'],[36,'03 / BROKEN RIDGE']]){
  box(x,.38,-.62,.12,.76,.12,0x667169);
  label(name,x,.8,-.62,Math.PI,3);
 }
 label('EAST RIVER / TRANSPARENT WATER STUDY',20,1.3,-8.3,0,5.1);
 for(const [x,w,h] of [[-2,5,11],[5,5.5,16],[12,6,19],[20,6,12],[30,9,17],[42,8,14]]){
  box(x,h/2,-15.8,w,h,8.3,0xc2c4b3);
  box(x,h,-15.8,w+.20,.12,8.48,0xa7ada0);
 }
 const nx=88,nz=24,coords=[],rgb=[],triangles=[];
 const tone=new THREE.Color();
 setBedState(state);
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const x=i*.5,z=j*.25,y=bed(x,z+12);
  coords.push(x*SCALE,(y-2.25)*SCALE,z*SCALE);
  const heat=THREE.MathUtils.clamp((y+1.05)/.85,0,1);
  tone.setRGB(.38+.30*heat,.55-.07*heat,.52-.24*heat);
  rgb.push(tone.r,tone.g,tone.b);
  if(i<nx&&j<nz){
   const a=i*(nz+1)+j,b=a+nz+1;
   triangles.push(a,a+1,b,b,a+1,b+1);
  }
 }
 const surface=new THREE.BufferGeometry();
 surface.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
 surface.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
 surface.setIndex(triangles);surface.computeVertexNormals();
 root.add(new THREE.Mesh(surface,new THREE.MeshLambertMaterial({vertexColors:true})));
 const water=new THREE.Mesh(new THREE.PlaneGeometry(56*SCALE,23*SCALE),new THREE.MeshBasicMaterial({color:0x74a9a9,transparent:true,opacity:.15,depthWrite:false,side:THREE.DoubleSide}));
 water.rotation.x=-Math.PI/2;water.position.set(22*SCALE,(1.70-2.25)*SCALE,11.5*SCALE);root.add(water);
 flush();
 return {title:'Sediment Architecture / Seaport',start:{x:17,z:-2.35,yaw:-2.49},bounds:{minX:-2,maxX:47,minZ:-10.3,maxZ:-.65}};
}

function testing(root){
 const {box,label,flush}=builder(root);
 box(0,-.13,0,18,.26,22,0xe2d9bd);
 for(let i=-8;i<=8;i++)box(i,.002,0,.013,.004,22,0x9ea897);
 for(let i=-10;i<=10;i++)box(0,.002,i,18,.004,.013,0x9ea897);
 for(const x of [-5.5,5.5])box(x,1.35,-6,8.3,2.7,.22,0xb8c3b0);
 box(0,2.45,-6,2.9,.50,.22,0xb8c3b0);
 label('DOOR / 2.20 m CLEAR HEIGHT',0,2.44,-5.86,0,2.85);
 for(const [x,h,tone] of [[-4,.70,0xae6547],[4,1.1,0x809c8f],[6,1.70,0xc8956e]])box(x,h/2,-3,1.15,h,1.15,tone);
 box(-5.5,.85,1,.060,1.70,.065,0x3d6155);label('1.70 m',-5.5,1.82,1,0,1.15);
 label('← LEFT',-4.2,1.8,-8,0,2);label('↑ FORWARD',0,1.8,-8,0,2);label('RIGHT →',4.2,1.8,-8,0,2);
 flush();
 return {title:'Locomotion test / grid room',start:{x:0,z:6,yaw:0},bounds:{minX:-8.4,maxX:8.4,minZ:-10.3,maxZ:10.3}};
}

export function createEnvironment(root,name,state){
 release(root);
 return name==='test'?testing(root):sediment(root,state);
}
