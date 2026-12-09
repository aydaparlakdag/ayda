const quay=12;
let sedimentState='seed', currentDirection=1;
export function setBedState(state){if(['seed','deposit','scour'].includes(state))sedimentState=state;}
const gain={seed:0,deposit:.42,scour:-.22};
const gridBed={nx:88,ny:24,x:0,y:quay,dx:.5,dy:.25};
const exp=(x,y,sx,sy)=>Math.exp(-((x/sx)**2+(y/sy)**2));
function originalBed(x,y){return -.55-.075*(y-quay);}
function installedBed(x,y){
 const d=y-quay;
 return .32*exp(x-22,d-3.2,3.7,.66)+.20*exp(x-34.9,d-2.7,1.55,.61)+.19*exp(x-37.7,d-3.7,1.30,.60);
}
function changeBed(x,y){
 const d=y-quay, dir=currentDirection;
 if(sedimentState==='seed')return 0;
 if(sedimentState==='deposit'){
  return gain.deposit*(.8*exp(x-(22+dir*2.2),d-2.0,3.2,1.05)+.68*exp(x-(36+dir*1.7),d-1.8,2.55,1.12));
 }
 return gain.scour*(1.15*exp(x-(22-dir*1.8),d-3.7,3.1,1.02)+1.02*exp(x-(36-dir*1.5),d-3.4,2.2,1.09))+
  .10*exp(x-(36+dir*2.1),d-1.6,2.4,.9);
}
export const bed=(x,y)=>originalBed(x,y)+installedBed(x,y)+changeBed(x,y);

