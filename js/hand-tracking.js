const joints={
 thumb:'thumb-tip', index:'index-finger-tip', pinky:'pinky-finger-tip', ring:'ring-finger-tip',
 wrist:'wrist', middleBase:'middle-finger-phalanx-proximal', indexBase:'index-finger-phalanx-proximal',
 pinkyBase:'pinky-finger-phalanx-proximal'
};

export function xrHands(frame, referenceSpace) {
  const hands=[];
  if (!referenceSpace || typeof frame?.getJointPose !== 'function') return hands;
  for (const [slot,source] of [...frame.session.inputSources].entries()) {
    if (!source.hand) continue;
    const sample={id:source.handedness==='none'? `hand ${slot+1}`:source.handedness};
    for (const [key,name] of Object.entries(joints)) {
      const space=source.hand.get(name);
      sample[key]=space ? frame.getJointPose(space,referenceSpace)?.transform.position : null;
    }
    if (Object.values(sample).every(Boolean)) hands.push(sample);
  }
  return hands;
}
