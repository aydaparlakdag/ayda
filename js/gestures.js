export const PINCH = Object.freeze({walk:'index', right:'pinky', left:'ring'});
const actions = Object.keys(PINCH);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const valid = p => p && [p.x,p.y,p.z].every(Number.isFinite);

export function normalizedDistances(hand) {
  const {thumb,index,ring,pinky,wrist,middleBase,indexBase,pinkyBase} = hand;
  if (![thumb,index,ring,pinky,wrist,middleBase,indexBase,pinkyBase].every(valid)) return null;
  const size = (distance(wrist,middleBase) + distance(indexBase,pinkyBase)) * .5;
  if (size < .005 || size > .4) return null;
  return Object.fromEntries(actions.map(action=>[action,distance(thumb,hand[PINCH[action]])/size]));
}

export class GestureEngine {
  constructor({press=.22,release=.32,margin=.065}={}) {
    this.press=press;
    this.release=release;
    this.margin=margin;
    this.held=new Map();
  }

  reset(){ this.held.clear(); }

  update(hands) {
    const next = new Map();
    for (const hand of hands) {
      const d = normalizedDistances(hand);
      if (!d) continue;
      const prior = this.held.get(hand.id);
      if (prior && d[prior] <= this.release) {
        next.set(hand.id, prior);
        continue;
      }
      const ordered = actions.filter(a=>d[a]<=this.press).sort((a,b)=>d[a]-d[b]);
      if (ordered.length && (ordered.length===1 || d[ordered[1]]-d[ordered[0]]>=this.margin)) {
        next.set(hand.id,ordered[0]);
      }
    }
    this.held=next;
    const chosen=[...next.values()];
    if (chosen.includes('left')&&chosen.includes('right')) return {action:'none',hands:[],conflict:true};
    const action=chosen.includes('left')?'left':chosen.includes('right')?'right':chosen.includes('walk')?'walk':'none';
    return {action,hands:[...next].filter(([,a])=>a===action).map(([id])=>id),conflict:false};
  }
}
