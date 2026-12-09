import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SCALE} from './locomotion.js';

export function modelURL(path){
 if(!/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.(gltf|glb)$/i.test(path))throw new Error('Choose a .glb or .gltf path inside assets/models.');
 return new URL('../assets/models/'+path,import.meta.url);
}

export async function loadArchitecture(path,modelGroup,units='full'){
 const loader=new GLTFLoader();
 const {scene}=await loader.loadAsync(modelURL(path).href);
 if(units==='full')scene.scale.multiplyScalar(SCALE);
 modelGroup.add(scene);
 return scene;
}
