import test from 'node:test';
import assert from 'node:assert/strict';
import {ART,SEAM,artPoint,motionState,tailOffset,transformPoint} from '../src/motion.js';

const sizes=[[390,845],[768,900],[1280,720],[1440,900],[2560,1440]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

test('the original image anchor stays registered to the actual printed seam throughout travel',()=>{
  for(const[w,h]of sizes)for(let i=0;i<=250;i++){
    const state=motionState(i/250,w,h),source=artPoint(ART.anchor,state),seam=transformPoint(SEAM,state.pack);
    assert.ok(distance(source,seam)<1e-9);
    assert.equal(tailOffset(ART.anchor.x,state),0);
  }
});

test('the narrow original tail leaves the source along the pouch sweep in screen space',()=>{
  for(const[w,h]of sizes)for(const p of[0,.12,.3,.49,.65,.81,1]){
    const state=motionState(p,w,h),epsilon=1e-6;
    const before=artPoint({x:ART.anchor.x-epsilon,y:ART.anchor.y-epsilon*Math.tan(ART.baseTangent)*ART.ratio},state);
    const after=artPoint({x:ART.anchor.x+epsilon,y:ART.anchor.y+epsilon*Math.tan(ART.baseTangent)*ART.ratio},state);
    const measured=Math.atan2(after.y-before.y,after.x-before.x);
    assert.ok(Math.abs(measured-state.tangent)<1e-7);
  }
});

test('the substantial core and forked arc remain an undeformed uniformly scaled image',()=>{
  for(const[w,h]of sizes)for(const p of[0,.2,.5,.75,1]){
    const s=motionState(p,w,h);
    for(const point of[{x:.28,y:.84},{x:.63,y:.80},{x:.9,y:.46},{x:.68,y:.12}]){
      assert.equal(tailOffset(point.x,s),0);
      const dx=(point.x-ART.anchor.x)*1536,dy=(point.y-ART.anchor.y)*1024;
      const scale=s.art.width/1536;
      const expected={x:s.origin.x+scale*(dx*Math.cos(s.art.angle)-dy*Math.sin(s.art.angle)),y:s.origin.y+scale*(dx*Math.sin(s.art.angle)+dy*Math.cos(s.art.angle))};
      assert.ok(distance(artPoint(point,s),expected)<1e-9);
    }
    assert.ok(Math.abs(s.art.width/s.art.height-1.5)<1e-12);
  }
});

test('native forward and reverse evaluation reconstruct exactly the same poses and reveal states',()=>{
  for(const[w,h]of sizes){
    const positions=Array.from({length:151},(_,i)=>i/150),forward=positions.map(p=>motionState(p,w,h));
    for(const p of positions.toReversed())assert.deepEqual(motionState(p,w,h),forward[Math.round(p*150)]);
  }
});

test('pose handoffs and the tail-to-core join have no spatial discontinuity',()=>{
  for(const[w,h]of sizes){
    for(const p of[.04,.45,.57,.88]){
      const a=motionState(p-1e-7,w,h),b=motionState(p+1e-7,w,h);
      assert.ok(distance(a.origin,b.origin)<.001);
      assert.ok(Math.abs(a.art.width-b.art.width)<.001);
    }
    const s=motionState(.5,w,h),a=artPoint({x:.28-1e-6,y:.8},s),b=artPoint({x:.28+1e-6,y:.8},s);
    assert.ok(distance(a,b)<s.art.width*.00001);
  }
});

test('all canvas poses remain finite and reveal amounts are bounded and monotonic',()=>{
  for(const[w,h]of[...sizes,[1,1],[0,0],[NaN,Infinity]]){
    let previous=[0,0,0];
    for(let i=-2;i<=202;i++){
      const s=motionState(i/200,w,h),numbers=[...Object.values(s.pack),...Object.values(s.art),...Object.values(s.origin),...Object.values(s.tip),s.tangent,s.reach,...s.reveals];
      assert.ok(numbers.every(Number.isFinite));
      assert.ok(s.pack.width>0&&s.pack.height>0&&s.art.width>0&&s.art.height>0);
      const current=[s.reach,...s.reveals];
      current.forEach((n,k)=>{assert.ok(n>=previous[k]&&n>=0&&n<=1);});previous=current;
    }
  }
  assert.equal(motionState(NaN,1280,720).p,0);
});

test('phone compositions retain the complete original arc inside the viewport width',()=>{
  for(const[w,h]of[[360,740],[390,845],[430,932]])for(let i=0;i<=100;i++){
    const s=motionState(i/100,w,h);
    for(const point of[{x:.945,y:.075},{x:.945,y:.926},{x:.075,y:.91}]){
      const p=artPoint(point,s);assert.ok(p.x>=0&&p.x<=w-2,`${w}×${h} at ${i/100}: ${p.x}`);
    }
  }
});
