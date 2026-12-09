import * as THREE from 'three';

export const SCALE=1/70;
export const EYE_HEIGHT=1.60;
export const SPEED=1.10;
export const TURN_SPEED=THREE.MathUtils.degToRad(45);
const axis=new THREE.Vector3(0,1,0);

export class Locomotion {
 constructor(rig) {
  this.rig=rig;
  this.forward=new THREE.Vector3();
  this.pivot=new THREE.Vector3();
  this.rotated=new THREE.Vector3();
  this.velocity=0;this.angular=0;
 }

 reset(start,viewerLocal=null){
  this.rig.position.set(start.x,0,start.z);
  this.rig.rotation.set(0,start.yaw,0);
  if(viewerLocal){
   this.pivot.set(viewerLocal.x,0,viewerLocal.z).applyAxisAngle(axis,start.yaw);
   this.rig.position.sub(this.pivot);
  }
  this.velocity=0;this.angular=0;
 }

 step(action,dt,viewerOrientation,viewerLocal,bounds){
  this.velocity=0;this.angular=0;
  if(!viewerOrientation || !Number.isFinite(dt) || dt<=0) return;
  const rig=this.rig;
  const step=Math.min(dt,.05);
  if(action==='left'||action==='right'){
   const rate=action==='left'?TURN_SPEED:-TURN_SPEED;
   const change=rate*step;
   this.pivot.set(viewerLocal.x,0,viewerLocal.z).applyAxisAngle(axis,rig.rotation.y);
   this.rotated.copy(this.pivot).applyAxisAngle(axis,change);
   rig.position.add(this.pivot).sub(this.rotated);
   rig.rotation.y+=change;
   this.angular=THREE.MathUtils.radToDeg(rate);
  }else if(action==='walk'){
   this.forward.set(0,0,-1).applyQuaternion(viewerOrientation).applyAxisAngle(axis,rig.rotation.y);
   this.forward.y=0;
   if(this.forward.lengthSq()<1e-5)return;
   this.forward.normalize();
   this.pivot.set(viewerLocal.x,0,viewerLocal.z).applyAxisAngle(axis,rig.rotation.y);
   const x=rig.position.x+this.pivot.x,z=rig.position.z+this.pivot.z;
   const dx=x+this.forward.x*SPEED*step,dz=z+this.forward.z*SPEED*step;
   // Block outward virtual travel at the scene perimeter while retaining physical tracking.
   const constrained=(value,next,min,max)=>value<min?Math.max(value,next):value>max?Math.min(value,next):THREE.MathUtils.clamp(next,min,max);
   const nx=constrained(x,dx,bounds.minX,bounds.maxX),nz=constrained(z,dz,bounds.minZ,bounds.maxZ);
   rig.position.x+=nx-x;rig.position.z+=nz-z;
   this.velocity=Math.hypot(nx-x,nz-z)/step;
  }
 }
}
