export class XRManager{
 constructor(renderer,{started,ended,status}){
  this.renderer=renderer;this.started=started;this.ended=ended;this.status=status;
  this.session=null;this.busy=false;this.floor='local-floor';
  renderer.xr.enabled=true;
 }

 async supported(){
  try{return !!(window.isSecureContext&&navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr'));}
  catch{return false;}
 }

 async enter(){
  if(this.busy||this.session)return;
  this.busy=true;
  let session;
  try{
   session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['hand-tracking','local-floor']});
   this.session=session;
   session.addEventListener('end',()=>this.finish(session),{once:true});
   try{await session.requestReferenceSpace('local-floor');this.floor='local-floor';}
   catch{this.floor='local';}
   if(this.session!==session)return;
   const manager=this.renderer.xr;
   manager.setReferenceSpaceType(this.floor);
   await manager.setSession(session);
   if(this.session!==session)return;
   if(this.floor==='local'){
    const native=manager.getReferenceSpace();
    manager.setReferenceSpace(native.getOffsetReferenceSpace(new XRRigidTransform({x:0,y:-1.60,z:0})));
   }
   this.started(this.floor);
  }catch(error){
   if(session&&this.session===session){
    try{await session.end();}catch{this.finish(session);}
   }
   this.status(`VR could not start: ${error.message||error.name}. Check your headset and HTTPS.`);
  }finally{this.busy=false;}
 }

 async exit(){
  if(!this.session)return;
  try{await this.session.end();}catch(error){this.status(`Unable to end VR: ${error.message}`);}
 }

 finish(session){
  if(this.session!==session)return;
  this.session=null;this.ended();
 }
}
