const VERSION='0.10.21';
const CDN=`https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSION}`;
const MODEL='https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const points={thumb:4,index:8,ring:16,pinky:20,wrist:0,middleBase:9,indexBase:5,pinkyBase:17};
const chains=[[0,1,2,3,4],[0,5,6,7,8],[0,9,10,11,12],[0,13,14,15,16],[0,17,18,19,20],[5,9,13,17]];
const stopTracks=stream=>stream?.getTracks().forEach(track=>track.stop());

export class DesktopHands {
 constructor(video,canvas,notice){
  this.video=video;this.canvas=canvas;this.context=canvas.getContext('2d');
  this.notice=notice;this.stream=null;this.detector=null;this.result=[];this.generation=0;
  this.pending=false;this.lastVideoTime=-1;this.lastInference=-Infinity;
 }

 async start(){
  if(this.stream||this.pending)return;
  if(!navigator.mediaDevices?.getUserMedia)throw new Error('Webcam access requires HTTPS or localhost and a supported browser.');
  const generation=++this.generation;
  this.pending=true;
  let stream,detector;
  try{
   stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}}});
   if(generation!==this.generation)return;
   this.stream=stream;
   this.video.srcObject=stream;
   await this.video.play();
   const {HandLandmarker,FilesetResolver}=await import(`${CDN}/vision_bundle.mjs`);
   if(generation!==this.generation)return;
   const files=await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
   if(generation!==this.generation)return;
   detector=await HandLandmarker.createFromOptions(files,{baseOptions:{modelAssetPath:MODEL,delegate:'CPU'},runningMode:'VIDEO',numHands:2,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55});
   if(generation!==this.generation)return;
   this.detector=detector;
   this.notice('Desktop hand tracking is ready.');
  }catch(error){
   if(generation===this.generation){this.stop();throw error;}
  }finally{
   if(generation!==this.generation){stopTracks(stream);detector?.close();}
   else this.pending=false;
  }
 }

 clear(){
  this.result=[];this.lastVideoTime=-1;this.lastInference=-Infinity;
  this.context.clearRect(0,0,this.canvas.width,this.canvas.height);
 }

 stop(){
  this.generation++;this.pending=false;
  stopTracks(this.stream);this.stream=null;
  this.video.pause();this.video.srcObject=null;
  this.detector?.close();this.detector=null;
  this.clear();
 }

 update(now){
  const {video,canvas,context,detector}=this;
  if(!detector||!this.stream?.active||video.readyState<2)return [];
  if(now-this.lastInference>=40 && video.currentTime!==this.lastVideoTime){
   this.lastVideoTime=video.currentTime;this.lastInference=now;
   const input=detector.detectForVideo(video,now);
   const used=new Set();
   this.result=input.worldLandmarks.map((hand,i)=>{
    const label=input.handedness?.[i]?.[0]?.categoryName?.toLowerCase()||`hand ${i+1}`;
    const id=used.has(label)?`${label} ${i+1}`:label;used.add(id);
    return {id,...Object.fromEntries(Object.entries(points).map(([k,n])=>[k,hand[n]]))};
   });
   const w=video.videoWidth,h=video.videoHeight;
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
   context.clearRect(0,0,w,h);context.lineWidth=2;context.strokeStyle='#81f4dc';context.fillStyle='#fff1a4';
   for(const hand of input.landmarks){
    for(const chain of chains){
     context.beginPath();
     for(const [i,n] of chain.entries()){const p=hand[n];if(i)context.lineTo(w*p.x,h*p.y);else context.moveTo(w*p.x,h*p.y);}
     context.stroke();
    }
    for(const p of hand){context.beginPath();context.arc(w*p.x,h*p.y,3,0,Math.PI*2);context.fill();}
   }
  }
  if(now-this.lastInference>140){this.clear();return [];}
  return this.result;
 }
}
