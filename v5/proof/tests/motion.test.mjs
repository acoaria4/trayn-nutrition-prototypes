import test from 'node:test';
import assert from 'node:assert/strict';
import { SEAM, transformPoint, motionState, sampleCurve, buildStrip } from '../src/motion.js';

const sizes=[[390,845],[666,635],[768,1024],[1024,768],[1440,900]];
test('fire source remains registered to the printed sweep while the pouch moves',()=>{
  for(const [w,h] of sizes)for(let step=0;step<=100;step++){
    const s=motionState(step/100,w,h),origin=transformPoint(SEAM,s.pack),root=sampleCurve(s.points,0);
    assert.ok(Math.hypot(origin.x-root.x,origin.y-root.y)<1e-8);
    const next=sampleCurve(s.points,.000001),angle=Math.atan2(next.y-root.y,next.x-root.x);
    assert.ok(Math.abs(angle-s.tangent)<.0001,'The outgoing tangent must follow the package rotation.');
  }
});
test('reverse scrolling reconstructs the same shape, seam and reveal',()=>{
  for(const [w,h] of sizes){
    const forward=Array.from({length:31},(_,i)=>motionState(i/30,w,h));
    for(let i=30;i>=0;i--)assert.deepEqual(motionState(i/30,w,h),forward[i]);
    for(const p of [.1,.4,.7,1])assert.deepEqual(buildStrip(motionState(p,w,h),60,8),buildStrip(motionState(p,w,h),60,8));
  }
});
test('reveal begins closed, grows monotonically and completely covers the final scene',()=>{
  for(const [w,h] of sizes){
    assert.equal(motionState(0,w,h).radius,0);let prior=0;
    for(let i=0;i<=100;i++){const s=motionState(i/100,w,h);assert.ok(s.radius>=prior);prior=s.radius;}
    const end=motionState(1,w,h);
    for(const [x,y] of [[0,0],[w,0],[w,h],[0,h]])assert.ok(Math.hypot(x-end.tip.x,y-end.tip.y)<end.radius);
  }
});
test('mesh stays finite at emergence, tip and all responsive breakpoints',()=>{
  for(const [w,h] of sizes)for(const p of [0,.015,.02,.1,.3,.5,.8,1]){
    const mesh=buildStrip(motionState(p,w,h),40,6);
    assert.ok(mesh.every(Number.isFinite));
  }
});
