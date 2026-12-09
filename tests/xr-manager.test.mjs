import test from 'node:test';
import assert from 'node:assert/strict';
import {XRManager} from '../js/xr-manager.js';

function harness(fallback){
 const callbacks=new Map(), calls=[], native={getOffsetReferenceSpace:(t)=>({offset:t})};
 const session={
  requestReferenceSpace:async name=>{calls.push(name);if(fallback&&name==='local-floor')throw Error('unsupported');return native;},
  addEventListener:(name,f)=>callbacks.set(name,f),
  end:async()=>callbacks.get('end')?.()
 };
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{xr:{requestSession:async(name,opts)=>{
  assert.equal(name,'immersive-vr');assert.deepEqual(opts.optionalFeatures,['hand-tracking','local-floor']);return session;
 }}}});
 globalThis.XRRigidTransform=class{constructor(position){this.position=position;}};
 const renderer={xr:{setReferenceSpaceType:v=>calls.push(v),setSession:async s=>assert.equal(s,session),
  getReferenceSpace:()=>native,setReferenceSpace:r=>calls.push(r)}};
 const manager=new XRManager(renderer,{started:floor=>calls.push('start:'+floor),ended:()=>calls.push('end'),status:m=>calls.push(m)});
 return {manager,calls};
}

test('starts and exits local-floor without overriding physical head data',async()=>{
 const {manager,calls}=harness(false);
 await manager.enter();assert.ok(manager.session);
 await manager.exit();assert.equal(manager.session,null);
 assert.deepEqual(calls,['local-floor','local-floor','start:local-floor','end']);
});
test('local fallback uses an offset space and returns to desktop cleanly',async()=>{
 const {manager,calls}=harness(true);
 await manager.enter();
 assert.equal(calls[1],'local');
 assert.deepEqual(calls[2].offset.position,{x:0,y:-1.60,z:0});
 await manager.exit();assert.equal(calls.at(-1),'end');
});
