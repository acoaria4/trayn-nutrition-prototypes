import test from 'node:test';
import assert from 'node:assert/strict';
import {ART,SEAM,advanceProgress,artPoint,closingState,journeyState,readerState,tailOffset,transformPoint} from '../src/a-journey-motion.js';
import {motionState as proofState} from '../a-proof/src/motion.js';

const sizes=[[390,845],[768,900],[1280,720],[1440,900]];
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const target=(w,h)=>({x:w*.24,y:h*.56,width:h*.42,height:h*.63,angle:4*Math.PI/180});
function states(w,h){return[...Array.from({length:101},(_,i)=>journeyState(i/100,w,h)),...Array.from({length:21},(_,i)=>readerState(i/10,w,h)),...Array.from({length:41},(_,i)=>closingState(readerState(2,w,h),i/40,target(w,h),w,h))];}

test('the approved opening geometry is unchanged through the complete first A reveal',()=>{
  for(const[w,h]of sizes)for(const p of[0,.018,.05,.1,.1365,.2,.25,.255]){
    const q=.04+.41*Math.min(1,p/.25),actual=journeyState(p,w,h),original=proofState(q,w,h);
    for(const key of['x','y','width','height','angle'])assert.ok(Math.abs(actual.pack[key]-original.pack[key])<1e-8,`${key} at ${p}`);
    assert.ok(Math.abs(actual.art.width-original.art.width)<1e-9);
    assert.ok(Math.abs(actual.art.height-original.art.height)<1e-9);
    assert.ok(Math.abs(actual.art.angle-original.art.angle)<1e-12);
    assert.equal(actual.energy,0);
  }
  assert.equal(journeyState(.018,1280,720).reach,0);
  assert.ok(Math.abs(journeyState(.1365,1280,720).reach-.5)<1e-12);
  assert.equal(journeyState(.255,1280,720).reach,1);
});

test('source attachment and outgoing tangent survive every section and the measured closing return',()=>{
  for(const[w,h]of sizes)for(const s of states(w,h)){
    assert.ok(distance(artPoint(ART.anchor,s),transformPoint(SEAM,s.pack))<1e-8);
    const epsilon=1e-6,v=epsilon*Math.tan(ART.baseTangent)*ART.ratio;
    const a=artPoint({x:ART.anchor.x-epsilon,y:ART.anchor.y-v},s),b=artPoint({x:ART.anchor.x+epsilon,y:ART.anchor.y+v},s);
    assert.ok(Math.abs(Math.atan2(b.y-a.y,b.x-a.x)-s.tangent)<1e-6);
  }
});

test('the base A image/world transform stays uniform before articulation throughout mix and close',()=>{
  for(const[w,h]of sizes)for(const s of states(w,h))for(const p of[{x:.28,y:.84},{x:.63,y:.8},{x:.90,y:.46},{x:.68,y:.12}]){
    assert.equal(tailOffset(p.x,s),0);
    const x=(p.x-ART.anchor.x)*1536,y=(p.y-ART.anchor.y)*1024,scale=s.art.width/1536;
    assert.ok(distance(artPoint(p,s),{x:s.origin.x+scale*(x*Math.cos(s.art.angle)-y*Math.sin(s.art.angle)),y:s.origin.y+scale*(x*Math.sin(s.art.angle)+y*Math.cos(s.art.angle))})<1e-8);
    assert.ok(Math.abs(s.art.width/s.art.height-ART.ratio)<1e-12);
  }
});

test('reader and closing handoffs are exact and restore visible A after quiet reading',()=>{
  for(const[w,h]of sizes){
    assert.deepEqual(readerState(0,w,h),journeyState(1,w,h));
    const reading=readerState(2,w,h),pack=target(w,h);
    assert.deepEqual(closingState(reading,0,pack,w,h),reading);
    assert.equal(reading.fireOpacity,0);
    const ending=closingState(reading,1,pack,w,h);
    assert.deepEqual(ending.pack,pack);assert.equal(ending.fireOpacity,1);
    assert.ok(reading.pack.x-reading.pack.width/2>w);
  }
});

test('visible phone artwork keeps its complete original canvas inside the side gutters',()=>{
  const w=390,h=845;
  for(let i=0;i<=90;i++){
    const s=journeyState(i/100,w,h);
    for(const x of[0,1])for(const y of[0,1]){
      const p=artPoint({x,y},s);assert.ok(p.x>=0&&p.x<=w,`phone canvas x=${p.x} at ${i/100}`);
    }
  }
  const s=closingState(readerState(2,w,h),1,target(w,h),w,h);
  for(const x of[0,1])for(const y of[0,1])assert.ok(artPoint({x,y},s).x>=0&&artPoint({x,y},s).x<=w);
});

test('the complete desktop mix arc stays before the preparation-copy gutter across tablet and desktop sizes',()=>{
  for(const[w,h]of[[768,900],[1024,768],[1280,720],[1440,900]])for(const p of[.81,.85,.90]){
    const state=journeyState(p,w,h),gutter=w*(w<1000?.61:.64);
    let rightmost=-Infinity;
    // Test the complete image canvas, including its forked edge and clear
    // margin, rather than just a centreline that could conceal an overlap.
    for(let x=0;x<=20;x++)for(let y=0;y<=20;y++)rightmost=Math.max(rightmost,artPoint({x:x/20,y:y/20},state).x);
    assert.ok(rightmost<gutter,`mix at ${w}×${h} reaches ${rightmost}, gutter ${gutter}`);
    assert.ok(Math.abs(state.art.width/state.art.height-ART.ratio)<1e-12);
    assert.ok(distance(artPoint(ART.anchor,state),transformPoint(SEAM,state.pack))<1e-8);
  }
});

test('pose boundaries are continuous and reverse evaluation restores the same geometry',()=>{
  for(const[w,h]of sizes){
    const forward=Array.from({length:201},(_,i)=>journeyState(i/200,w,h));
    for(let i=200;i>=0;i--)assert.deepEqual(journeyState(i/200,w,h),forward[i]);
    for(const p of[.25,.255,.37,.50,.71,.94]){
      const a=journeyState(p-1e-7,w,h),b=journeyState(p+1e-7,w,h);
      assert.ok(distance(a.origin,b.origin)<.002);assert.ok(Math.abs(a.art.width-b.art.width)<.002);
    }
  }
});

test('post-reveal choreography has shared cubic velocity and no pose-hold intervals',()=>{
  for(const[w,h]of sizes){
    for(let i=256;i<999;i++){
      const a=journeyState(i/1000,w,h),b=journeyState((i+1)/1000,w,h);
      const motion=distance(a.origin,b.origin)+Math.abs(a.pack.height-b.pack.height)+Math.abs(a.art.width-b.art.width)+Math.abs(a.art.angle-b.art.angle)*h;
      assert.ok(motion>1e-6,`held pose at ${w}×${h}, p=${i/1000}`);
    }
    for(const p of[.255,.37,.50,.71,.94]){
      const epsilon=1e-5,a=journeyState(p-epsilon,w,h),b=journeyState(p,w,h),c=journeyState(p+epsilon,w,h);
      for(const[group,key]of[['pack','x'],['pack','y'],['pack','height'],['pack','angle'],['art','width'],['art','angle']]){
        const left=(b[group][key]-a[group][key])/epsilon,right=(c[group][key]-b[group][key])/epsilon;
        assert.ok(Math.abs(left-right)<Math.max(.2,Math.max(Math.abs(left),Math.abs(right))*.002),`${group}.${key} has a velocity corner at ${p}: ${left} / ${right}`);
      }
    }
  }
});

test('camera and event channels coordinate five scenes, with A resolving toward its source at the close',()=>{
  for(const[w,h]of sizes){
    const flavour=journeyState(.29,w,h),scoop=journeyState(.5,w,h),mix=journeyState(.71,w,h),close=journeyState(.94,w,h),ending=journeyState(1,w,h);
    assert.ok(scoop.pack.height>flavour.pack.height);
    assert.ok(mix.pack.height<scoop.pack.height);
    assert.equal(scoop.cameraNear,1);assert.equal(mix.cameraNear,0);
    assert.deepEqual([flavour.chapter,scoop.chapter,mix.chapter,close.chapter],[0,1,2,3]);
    assert.equal(flavour.copyOpacities[0],1);assert.equal(scoop.copyOpacities[1],1);assert.equal(mix.copyOpacities[2],1);assert.equal(close.copyOpacities[3],1);
    assert.equal(journeyState(.93,w,h).reach,1);assert.ok(Math.abs(ending.reach-.18)<1e-12);
    assert.equal(ending.closingReturn,1);
    assert.equal(journeyState(.34,w,h).energy,1);assert.equal(journeyState(.96,w,h).energy,1);assert.equal(ending.energy,.75);
    let previous=[0,0,0,0];
    for(let i=255;i<=1000;i++){
      const s=journeyState(i/1000,w,h),events=[s.flavourDepth,s.scoopProgress,s.mixProgress,s.closingReturn];
      events.forEach((value,k)=>{assert.ok(value>=previous[k]&&value>=0&&value<=1);});previous=events;
      assert.equal(s.fireOpacity,1);assert.equal(s.packOpacity,1);
      assert.ok(s.energy>=0&&s.energy<=1);
    }
  }
});

test('the compact 665×577 review viewport uses continuous desktop motion and clears its copy gutter',()=>{
  const w=665,h=577,gutter=w*.61,positions=Array.from({length:1001},(_,i)=>i/1000),forward=positions.map(p=>journeyState(p,w,h));
  for(let i=0;i<forward.length;i++){
    const s=forward[i];assert.equal(s.phone,false);
    assert.ok(Number.isFinite(s.origin.x)&&Number.isFinite(s.origin.y));
    assert.ok(s.origin.x>0&&s.origin.x<w&&s.origin.y>78&&s.origin.y<h);
    assert.ok(distance(artPoint(ART.anchor,s),transformPoint(SEAM,s.pack))<1e-8);
    const epsilon=1e-6,dv=epsilon*Math.tan(ART.baseTangent)*ART.ratio;
    const a=artPoint({x:ART.anchor.x-epsilon,y:ART.anchor.y-dv},s),b=artPoint({x:ART.anchor.x+epsilon,y:ART.anchor.y+dv},s);
    assert.ok(Math.abs(Math.atan2(b.y-a.y,b.x-a.x)-s.tangent)<1e-6);
    if(s.p>=.40){
      let rightmost=-Infinity;
      for(let x=0;x<=12;x++)for(let y=0;y<=12;y++)rightmost=Math.max(rightmost,artPoint({x:x/12,y:y/12},s).x);
      assert.ok(rightmost<gutter,`compact full arc reaches ${rightmost} at p=${s.p}`);
    }
    if(i>255){
      const previous=forward[i-1],step=distance(s.origin,previous.origin)+Math.abs(s.pack.height-previous.pack.height)+Math.abs(s.art.width-previous.art.width);
      assert.ok(step>1e-6&&step<20,`compact source motion is held or discontinuous at p=${s.p}: ${step}`);
    }
  }
  for(let i=positions.length-1;i>=0;i--)assert.deepEqual(journeyState(positions[i],w,h),forward[i]);
  assert.equal(forward[930].reach,1);
  for(let i=931;i<forward.length;i++)assert.ok(forward[i].reach<=forward[i-1].reach);
  assert.ok(Math.abs(forward.at(-1).reach-.18)<1e-12);
  assert.equal(forward.at(-1).closingReturn,1);assert.equal(forward.at(-1).fireOpacity,1);
});

test('the pixel scroll smoother never overshoots and settles exactly at either target',()=>{
  for(const[from,to]of[[0,3200],[3200,0],[-200,100],[.01,0]]){
    let current=from;
    for(let i=0;i<180;i++){
      const next=advanceProgress(current,to,1000/60);assert.ok(next>=Math.min(from,to)&&next<=Math.max(from,to));
      assert.ok(Math.abs(next-to)<=Math.abs(current-to));current=next;
    }
    assert.equal(current,to);
  }
  assert.equal(advanceProgress(123,1000,0),123);
  let a=0,b=0;for(let i=0;i<60;i++)a=advanceProgress(a,10000,1000/60,{snap:0});for(let i=0;i<120;i++)b=advanceProgress(b,10000,1000/120,{snap:0});
  assert.ok(Math.abs(a-b)<1e-8);
});

test('all reveal amounts and poses stay finite for clamped progress and viewport edge cases',()=>{
  for(const[w,h]of[...sizes,[1,1],[0,0],[NaN,Infinity]]){
    for(const p of[-Infinity,-1,0,.29,.55,.85,1,2,Infinity,NaN]){
      const s=journeyState(p,w,h),numbers=[...Object.values(s.pack),...Object.values(s.art),...Object.values(s.origin),...Object.values(s.tip),...s.reveals,...s.copyOpacities,s.reach,s.fireOpacity];
      assert.ok(numbers.every(Number.isFinite));assert.ok(s.art.width>0&&s.art.height>0&&s.pack.width>0);
      assert.ok([...s.reveals,...s.copyOpacities,s.reach,s.fireOpacity].every(n=>n>=0&&n<=1));
    }
  }
});
