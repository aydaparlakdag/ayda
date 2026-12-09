import * as THREE from 'three';
import {GestureEngine} from './gestures.js';
import {xrHands} from './hand-tracking.js';
import {DesktopHands} from './desktop-hands.js';
import {XRManager} from './xr-manager.js';
import {EYE_HEIGHT,Locomotion,SCALE} from './locomotion.js';
import {createEnvironment,release} from './scenes.js';
import {loadArchitecture} from './model-loader.js';

const $=id=>document.getElementById(id), view=$('viewport');
const say=message=>{$('status').textContent=message;};
const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.setClearColor(0xb8cccf,1);
renderer.domElement.setAttribute('aria-label','First-person 3D scene');
view.prepend(renderer.domElement);
const scene=new THREE.Scene();
scene.background=new THREE.Color(0xb8cccf);
scene.fog=new THREE.FogExp2(0xb8cccf,.012);
const ambient=new THREE.HemisphereLight(0xe8f0ef,0xa59879,2.25);
const sun=new THREE.DirectionalLight(0xffe5be,2.1);
sun.position.set(-13,30,-19);scene.add(ambient,sun);
const rig=new THREE.Group();scene.add(rig);
const camera=new THREE.PerspectiveCamera(70,1,.028,160);rig.add(camera);
const modelSpace=new THREE.Group();
modelSpace.name='1:70 physical model coordinates → first-person metres';
modelSpace.scale.setScalar(1/SCALE);scene.add(modelSpace);
const builtIn=new THREE.Group(), imported=new THREE.Group();modelSpace.add(builtIn,imported);
const motion=new Locomotion(rig), gestures=new GestureEngine();
const desktop=new DesktopHands($('video'),$('landmarks'),say);
const keyMap={KeyW:'walk',ArrowUp:'walk',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
const keys=new Set();
const q=new THREE.Quaternion(), position=new THREE.Vector3();
const actionLabels={none:'None',walk:'Thumb + index',left:'Thumb + ring',right:'Thumb + pinky'};
let config, immersive=false, pendingReset=false, lastTime=0, fps=0, lastDebug=-Infinity, lastXRState='';
let drag=null;
const moduleParams=new URLSearchParams(location.search);

const hudCanvas=document.createElement('canvas');hudCanvas.width=512;hudCanvas.height=104;
const hudDraw=hudCanvas.getContext('2d'),hudTexture=new THREE.CanvasTexture(hudCanvas);
hudTexture.colorSpace=THREE.SRGBColorSpace;
const hudGeometry=new THREE.PlaneGeometry(.43,.087);
const hudMaterial=new THREE.MeshBasicMaterial({map:hudTexture,transparent:true,depthTest:false,depthWrite:false,toneMapped:false});
const hud=new THREE.Mesh(hudGeometry,hudMaterial);
hud.renderOrder=100;hud.visible=false;rig.add(hud);
let hudText='';
function statusHUD(message){
 if(message===hudText)return;
 hudText=message;hudDraw.clearRect(0,0,512,104);
 hudDraw.fillStyle='rgba(15,36,38,.86)';hudDraw.fillRect(0,10,512,84);
 hudDraw.fillStyle='#e7f5df';hudDraw.font='bold 29px system-ui';hudDraw.textAlign='center';
 hudDraw.fillText(message,256,64,482);hudTexture.needsUpdate=true;
}

function updateSize(){
 if(immersive||renderer.xr.isPresenting)return;
 const {clientWidth:w,clientHeight:h}=view;
 if(!w||!h)return;
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
const observer=new ResizeObserver(updateSize);observer.observe(view);

function resetInput(){
 gestures.reset();keys.clear();desktop.clear();lastTime=0;drag=null;
}
function resetPosition(){
 resetInput();
 if(immersive){pendingReset=true;return;}
 camera.position.set(0,EYE_HEIGHT,0);
 camera.rotation.set($('scene').value==='sediment'?-.20:0,0,0,'YXZ');
 motion.reset(config.start);
}
function updateButtons(){
 const locked=immersive||xr.busy||!!xr.session;
 $('startCamera').disabled=locked||desktop.pending||!!desktop.stream;
 $('stopCamera').disabled=locked||(!desktop.pending&&!desktop.stream);
 $('scene').disabled=locked;
 $('band').disabled=locked||$('scene').value==='test';
 $('reset').disabled=!config;
 $('cameraPreview').hidden=locked||!desktop.stream;
}
function showEnvironment({reset=true}={}){
 const selected=$('scene').value;
 config=createEnvironment(builtIn,selected,$('band').value);
 imported.visible=selected==='sediment';
 $('sceneTitle').textContent=config.title;
 if(reset)resetPosition();
 updateButtons();
}

const xr=new XRManager(renderer,{
 started:floor=>{
  desktop.stop();resetInput();
  immersive=true;pendingReset=true;lastXRState='';
  $('enterVR').textContent='Exit VR';$('enterVR').disabled=false;
  $('xrState').textContent=floor==='local'?'Immersive / local fallback':'Immersive / local-floor';
  say('Put down the controllers and raise a hand until it is visible.');
  updateButtons();
 },
 ended:()=>{
  immersive=false;hud.visible=false;pendingReset=false;lastXRState='';
  $('enterVR').textContent='Enter VR';$('enterVR').disabled=false;$('xrState').textContent='Ready';
  resetPosition();
  say('VR session ended. Desktop controls are available.');
  queueMicrotask(updateSize);updateButtons();
 },
 status:say,
});
showEnvironment();updateSize();say('Use the desktop controls or start hand tracking.');
$('reset').onclick=resetPosition;
$('scene').onchange=()=>showEnvironment();
$('band').onchange=()=>showEnvironment({reset:false});
$('enterVR').onclick=async()=>{
 if(xr.busy)return;
 if(xr.session){await xr.exit();return;}
 $('enterVR').disabled=true;
 desktop.stop();resetInput();
 const opening=xr.enter();updateButtons();
 await opening;
 $('enterVR').disabled=false;updateButtons();
};
$('startCamera').onclick=async()=>{
 if(xr.session||xr.busy)return;
 resetInput();say('Allow camera access to start desktop hand tracking.');
 const opening=desktop.start();updateButtons();
 try{await opening;}
 catch(error){
  say(error.name==='NotAllowedError'?'Camera permission was denied. Enable it in browser settings and try again.':`Desktop hand tracking could not start: ${error.message||error.name}.`);
 }finally{updateButtons();}
};
$('stopCamera').onclick=()=>{
 desktop.stop();resetInput();updateButtons();say('Camera stopped. Keyboard and drag controls are available.');
};
xr.supported().then(ok=>{
 $('enterVR').disabled=!ok;
 $('xrState').textContent=ok?'Ready':'Desktop only';
 if(!ok&&!window.isSecureContext)say('Use HTTPS or localhost for the camera and VR controls.');
});
if(moduleParams.has('model')){
 loadArchitecture(moduleParams.get('model'),imported,moduleParams.get('units')==='scale70'?'scale70':'full')
  .then(()=>say('Additional architectural model loaded.'))
  .catch(error=>say(`Additional model could not be loaded: ${error.message||error.name}.`));
}
function keyboardAction(){
 const turnLeft=keys.has('left'),turnRight=keys.has('right');
 if(turnLeft&&turnRight)return 'none';
 return turnLeft?'left':turnRight?'right':keys.has('walk')?'walk':'none';
}
window.addEventListener('keydown',event=>{
 if(immersive||/INPUT|SELECT|TEXTAREA|BUTTON/.test(event.target?.tagName||''))return;
 const key=keyMap[event.code];if(!key)return;event.preventDefault();keys.add(key);
});
window.addEventListener('keyup',event=>keys.delete(keyMap[event.code]));
window.addEventListener('blur',resetInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput();});
renderer.domElement.addEventListener('pointerdown',event=>{
 if(immersive||event.button!==0)return;
 drag={id:event.pointerId,x:event.clientX,y:event.clientY};renderer.domElement.setPointerCapture(event.pointerId);
});
renderer.domElement.addEventListener('pointermove',event=>{
 if(!drag||drag.id!==event.pointerId||immersive)return;
 camera.rotation.y-=(event.clientX-drag.x)*.004;
 camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x-(event.clientY-drag.y)*.003,-1.35,1.35);
 drag.x=event.clientX;drag.y=event.clientY;
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(name,()=>{drag=null;});

renderer.setAnimationLoop((now,frame)=>{
 const dt=lastTime?(now-lastTime)/1000:0;
 lastTime=now;
 if(dt>0&&dt<.25)fps=fps?fps*.90+.10/dt:1/dt;
 let pose=null,hands=[],tracking='Off',action='none',active=[];
 if(immersive&&frame){
  const ref=renderer.xr.getReferenceSpace();
  pose=ref?frame.getViewerPose(ref):null;
  hands=pose?xrHands(frame,ref):[];
  const handSources=[...frame.session.inputSources].some(source=>!!source.hand);
  const enabledFeatures=frame.session.enabledFeatures;
  const explicitlyDenied=enabledFeatures&&typeof enabledFeatures.includes==='function'&&!enabledFeatures.includes('hand-tracking');
  tracking=hands.length?`Native XR / ${hands.length}`:handSources?'Show both hands':explicitlyDenied?'Native hand tracking unavailable':'Show hands or enable hand tracking';
  if(lastXRState!==tracking){
   lastXRState=tracking;
   if(!hands.length)say(tracking+'. Put the controllers down and enable Quest hand tracking.');
  }
  if(pose){
   const t=pose.transform;
   q.set(t.orientation.x,t.orientation.y,t.orientation.z,t.orientation.w);
   position.set(t.position.x,t.position.y,t.position.z);
   if(pendingReset){motion.reset(config.start,position);pendingReset=false;}
   hud.position.set(.17,-.20,-1.12).applyQuaternion(q).add(position);
   hud.quaternion.copy(q);hud.visible=true;
  }else hud.visible=false;
 }else if(!immersive&&!renderer.xr.isPresenting){
  q.copy(camera.quaternion);position.copy(camera.position);pose=true;
  try{hands=desktop.update(now);}
  catch(error){desktop.stop();resetInput();updateButtons();say(`Camera tracking stopped: ${error.message}.`);}
  tracking=desktop.detector?(hands.length?`MediaPipe / ${hands.length}`:'Show hands'):desktop.pending?'Loading':'Off';
 }
 const result=gestures.update(hands);
 if(pose){
  action=result.action;active=result.hands;
  if(!immersive&&!desktop.detector&&!desktop.pending&&action==='none'){
   action=keyboardAction();
   if(action!=='none')active=['Keyboard'];
  }
 }
 const hidden=immersive?['hidden','visible-blurred'].includes(frame?.session?.visibilityState):document.hidden;
 if(dt>.25||hidden){action='none';active=[];gestures.reset();}
 motion.step(action,dt,pose?q:null,position,config.bounds);
 if(immersive&&pose){
  const message=!hands.length?(tracking==='Native hand tracking unavailable'?'Hand tracking unavailable':'Show hands / controllers down'):result.conflict?'Conflicting hands / stopped':action==='walk'?'WALK / '+motion.velocity.toFixed(1)+' m/s':action==='left'?'TURN LEFT':action==='right'?'TURN RIGHT':'HANDS READY / STILL';
  statusHUD(message);
 }
 if(now-lastDebug>100){
  lastDebug=now;
  $('tracking').textContent=tracking;$('activeHand').textContent=active.join(' + ')||'—';
  $('pinch').textContent=result.conflict?'Conflict / stopped':active[0]==='Keyboard'?action:actionLabels[action];
  $('speed').textContent=motion.velocity.toFixed(2)+' m/s';
  $('yaw').textContent=Math.round(motion.angular)+'°/s';$('fps').textContent=fps?Math.round(fps):'—';
  $('cameraPreview').hidden=immersive||!desktop.stream;
 }
 renderer.render(scene,camera);
});

window.addEventListener('pagehide',event=>{
 desktop.stop();resetInput();void xr.exit();
 if(!event.persisted){
  renderer.setAnimationLoop(null);observer.disconnect();
  release(builtIn);release(imported);
  hudTexture.dispose();hudGeometry.dispose();hudMaterial.dispose();renderer.dispose();
 }
});
window.addEventListener('pageshow',event=>{if(event.persisted){updateButtons();updateSize();}});
