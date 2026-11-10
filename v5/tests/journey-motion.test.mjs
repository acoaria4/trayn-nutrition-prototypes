import test from 'node:test';
import assert from 'node:assert/strict';
import {SEAM,transformPoint,sampleCurve,journeyState,readerState,closingState,buildStrip} from '../src/journey-motion.js';

const viewports=[[390,845],[666,635],[768,1024],[1024,768],[1440,900]];
function registered(state){
  const origin=transformPoint(SEAM,state.pack),root=sampleCurve(state.points,0),next=sampleCurve(state.points,.000001);
  assert.ok(Math.hypot(origin.x-root.x,origin.y-root.y)<1e-7,'Source remains on printed package sweep.');
  assert.ok(Math.abs(Math.atan2(next.y-root.y,next.x-root.x)-state.tangent)<.0001,'First tangent follows package rotation.');
}
test('the source and tangent stay attached across the complete journey and reading handoff',()=>{
  for(const [w,h] of viewports)for(let i=0;i<=100;i++){registered(journeyState(i/100,w,h));registered(readerState(i/100,w,h));}
});
test('reading starts at the exact journey endpoint and closing starts at the exact reader state',()=>{
  for(const [w,h] of viewports){
    assert.deepEqual(readerState(0,w,h),journeyState(1,w,h));
    const base=readerState(1,w,h),target={x:w*.73,y:h*.54,width:h*.4,height:h*.6,angle:4*Math.PI/180};
    assert.deepEqual(closingState(base,0,target,w,h),base);
    assert.deepEqual(closingState(base,1,target,w,h).pack,target);
    for(let i=0;i<=30;i++)registered(closingState(base,i/30,target,w,h));
  }
});
test('forward and reverse scrolling reconstruct identical geometry and reveals',()=>{
  for(const [w,h] of viewports){
    const states=Array.from({length:31},(_,i)=>journeyState(i/30,w,h));
    for(let i=30;i>=0;i--)assert.deepEqual(journeyState(i/30,w,h),states[i]);
    for(const p of [0,.2,.53,.83,1])assert.deepEqual(buildStrip(journeyState(p,w,h),40,6),buildStrip(journeyState(p,w,h),40,6));
  }
});
test('chapter pose boundaries have no spatial jumps in either scroll direction',()=>{
  for(const [w,h] of viewports)for(const boundary of [.25,.29,.32,.335,.385,.50,.60,.80,.90,.955]){
    const before=journeyState(boundary-.000001,w,h),after=journeyState(boundary+.000001,w,h);
    for(const key of ['x','y','width','height','angle'])assert.ok(Math.abs(before.pack[key]-after.pack[key])<.01);
    // The early fold is deliberately faster than the reading poses. Even its
    // two-sided limit must stay below a twentieth of a CSS pixel, with no jump.
    before.points.forEach((point,index)=>assert.ok(Math.hypot(point.x-after.points[index].x,point.y-after.points[index].y)<.05));
  }
});
test('scene masks grow monotonically from closed to full coverage amounts',()=>{
  let previous=[0,0,0];
  for(let i=0;i<=100;i++){const current=journeyState(i/100,1440,900).reveals;current.forEach((v,index)=>assert.ok(v>=previous[index]));previous=current;}
  assert.deepEqual(journeyState(0,1440,900).reveals,[0,0,0]);
  assert.deepEqual(journeyState(1,1440,900).reveals,[1,1,1]);
});
test('pouch exits below the viewport before travelling across toward the reader',()=>{
  const before=journeyState(.955,1440,900).pack,after=journeyState(1,1440,900).pack;
  assert.ok(before.y-before.height*.6>900);
  assert.ok(after.y-after.height*.6>900);
  assert.ok(after.x>1440);
});
test('the quiet reader route stays outside the factual reading column',()=>{
  for(const [w,h] of viewports)for(const progress of [0,.25,.5,.75,1]){
    const state=readerState(progress,w,h);
    for(let i=0;i<=500;i++)assert.ok(sampleCurve(state.points,i/500).x>=w-22,'Reader path enters its 22 px edge allowance only.');
  }
});
test('all meshes remain finite at stops, chapter boundaries and clamped progress',()=>{
  for(const [w,h] of viewports)for(const p of [-1,0,.01,.175,.25,.405,.53,.7,.83,.955,1,2,NaN]){
    const state=journeyState(p,w,h);assert.ok(buildStrip(state,40,6).every(Number.isFinite));
  }
});
