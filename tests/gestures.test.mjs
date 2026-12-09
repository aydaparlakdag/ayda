import assert from 'node:assert/strict';
import test from 'node:test';
import {GestureEngine,normalizedDistances} from '../js/gestures.js';
import {xrHands} from '../js/hand-tracking.js';

const p=(x=0,y=0,z=0)=>({x,y,z});
function hand(id, action='none', distance=.015, scale=1){
 const h={id,thumb:p(),index:p(.09,.02),ring:p(.10,.03),pinky:p(.11,.04),wrist:p(0,-.10),middleBase:p(),indexBase:p(-.05),pinkyBase:p(.05)};
 if(action!=='none')h[{walk:'index',left:'ring',right:'pinky'}[action]]=p(distance);
 for(const [key,point] of Object.entries(h))if(key!=='id')h[key]=p(point.x*scale,point.y*scale,point.z*scale);
 return h;
}
test('maps each finger to the requested action at multiple hand sizes',()=>{
 for(const action of ['walk','right','left']){
  for(const size of [.65,1,1.65])assert.equal(new GestureEngine().update([hand('left',action,.014,size)]).action,action);
 }
});
test('maintains pinch in hysteresis band and stops at release threshold',()=>{
 const engine=new GestureEngine();
 assert.equal(engine.update([hand('right','walk',.018)]).action,'walk');
 assert.equal(engine.update([hand('right','walk',.028)]).action,'walk');
 assert.equal(engine.update([hand('right','walk',.035)]).action,'none');
 assert.equal(engine.update([hand('right','walk',.028)]).action,'none');
});
test('lost, partial or invalid hand data clears motion immediately',()=>{
 const engine=new GestureEngine();
 assert.equal(engine.update([hand('left','walk')]).action,'walk');
 assert.equal(engine.update([]).action,'none');
 assert.equal(engine.update([hand('left','walk',.027)]).action,'none');
 const h=hand('left','left');h.thumb=null;
 assert.equal(normalizedDistances(h),null);
 assert.equal(engine.update([h]).action,'none');
});
test('unlatched ambiguities are rejected, earlier gesture stays latched',()=>{
 const engine=new GestureEngine(), h=hand('left','walk');
 engine.update([h]);
 h.ring=p(.015);
 assert.equal(engine.update([h]).action,'walk');
 engine.reset();
 assert.equal(engine.update([h]).action,'none');
});
test('turning takes priority across both hands and opposite turns cancel',()=>{
 const engine=new GestureEngine();
 assert.deepEqual(engine.update([hand('left','walk'),hand('right','right')]),{action:'right',hands:['right'],conflict:false});
 engine.reset();
 assert.deepEqual(engine.update([hand('left','left'),hand('right','right')]),{action:'none',hands:[],conflict:true});
});
test('two hands can activate the same action',()=>{
 assert.deepEqual(new GestureEngine().update([hand('left','walk'),hand('right','walk')]).hands,['left','right']);
});
test('native hand reader uses named joint poses and drops incomplete samples',()=>{
 const mapping={'thumb-tip':'thumb','index-finger-tip':'index','pinky-finger-tip':'pinky','ring-finger-tip':'ring',wrist:'wrist','middle-finger-phalanx-proximal':'middleBase','index-finger-phalanx-proximal':'indexBase','pinky-finger-phalanx-proximal':'pinkyBase'};
 const ref={}, h=hand('right','left');
 const frame={session:{inputSources:[{handedness:'right',hand:new Map(Object.keys(mapping).map(k=>[k,k]))},{handedness:'left'}]},
 getJointPose:(joint,space)=>{assert.equal(space,ref);return {transform:{position:h[mapping[joint]]}};}};
 assert.equal(new GestureEngine().update(xrHands(frame,ref)).action,'left');
 frame.getJointPose=()=>null;
 assert.deepEqual(xrHands(frame,ref),[]);
});
