import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutStream, sampleStream, buildStrip, journeyState } from '../src/journey-motion.js';

const state={
  pack:{x:0,y:0,width:120,height:180,angle:0},
  points:[{x:-30,y:100},{x:20,y:112},{x:90,y:136},{x:170,y:164},{x:240,y:189},{x:330,y:215},{x:450,y:250}],
  reach:1,fireWidth:35,fireOpacity:1,phase:17,phone:false,
};
const note=[180,160,386,198],nav=245;

function overlapsTriangle(triangle,rect){
  const corners=[[rect[0],rect[1]],[rect[2],rect[1]],[rect[2],rect[3]],[rect[0],rect[3]]];
  const axes=[[1,0],[0,1]];
  for(let i=0;i<3;i++){const a=triangle[i],b=triangle[(i+1)%3];axes.push([a[1]-b[1],b[0]-a[0]]);}
  for(const [x,y] of axes){
    const a=triangle.map(p=>p[0]*x+p[1]*y),b=corners.map(p=>p[0]*x+p[1]*y);
    if(Math.max(...a)<=Math.min(...b)||Math.max(...b)<=Math.min(...a))return false;
  }
  return true;
}

test('continuous mesh clears the screenshot-sized note and navigation corridor',()=>{
  const adjusted=layoutStream(state,[{rect:note,weight:1}],nav),mesh=buildStrip(adjusted,380,14);
  let intersecting=0;
  for(let i=0;i<mesh.length;i+=12){
    const triangle=[[mesh[i],mesh[i+1]],[mesh[i+4],mesh[i+5]],[mesh[i+8],mesh[i+9]]];
    if(overlapsTriangle(triangle,note))intersecting++;
    for(const [,y] of triangle)assert.ok(y<nav,'The mesh must remain above the navigation, not be cut by it.');
  }
  assert.equal(intersecting,0,'No triangle may cross the factual note.');
  assert.ok(adjusted.streamSamples.some(p=>p.x>note[0]&&p.x<note[2]&&p.y<note[1]),'The route must use open space around the note instead of becoming a lower shelf.');
});

test('source and outgoing tangent survive route clearance unchanged',()=>{
  const adjusted=layoutStream(state,[{rect:note,weight:1}],nav);
  for(const t of [0,.00001,.001])assert.deepEqual(sampleStream(adjusted,t),sampleStream(state,t));
  for(const sample of adjusted.streamSamples.filter(p=>p.u<=.04))assert.deepEqual(sample,sampleStream(state,sample.u));
  assert.equal(adjusted.points,state.points);
});

test('a narrow lower corridor selects a clear route without cutting or losing the core',()=>{
  const boundary=214,adjusted=layoutStream(state,[{rect:note,weight:1}],boundary),mesh=buildStrip(adjusted,380,14);
  for(let i=0;i<mesh.length;i+=12){
    const triangle=[[mesh[i],mesh[i+1]],[mesh[i+4],mesh[i+5]],[mesh[i+8],mesh[i+9]]];
    assert.equal(overlapsTriangle(triangle,note),false);
    for(const [,y] of triangle)assert.ok(y<boundary);
  }
  assert.ok(adjusted.streamSamples.filter(p=>p.x>note[0]&&p.x<note[2]).every(p=>p.halfWidth>=3));
});

test('SVG samples, mesh geometry and reveal tip share one unbroken route',()=>{
  const adjusted=layoutStream(state,[{rect:note,weight:1}],nav);
  const tip=sampleStream(adjusted,1);
  assert.deepEqual(adjusted.tip,{x:tip.x,y:tip.y});
  let previous=sampleStream(adjusted,0);
  for(let i=1;i<=2000;i++){
    const next=sampleStream(adjusted,i/2000);
    assert.ok(Number.isFinite(next.x)&&Number.isFinite(next.y)&&Number.isFinite(next.halfWidth));
    assert.ok(Math.hypot(next.x-previous.x,next.y-previous.y)<3,'Dense route samples must not jump or contain holes.');
    previous=next;
  }
  assert.ok(buildStrip(adjusted,190,14).every(Number.isFinite));
});

test('scene-weight transitions and reverse evaluation are deterministic',()=>{
  const forward=[];
  for(let i=0;i<=100;i++)forward.push(layoutStream(state,[{rect:note,weight:i/100}],nav));
  for(let i=100;i>=0;i--)assert.deepEqual(layoutStream(state,[{rect:note,weight:i/100}],nav),forward[i]);
  for(let i=1;i<=100;i++)for(let j=0;j<forward[i].streamSamples.length;j++){
    const a=forward[i-1].streamSamples[j],b=forward[i].streamSamples[j];
    assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<3);
  }
});

test('existing geometry stays unchanged when no layout samples are provided',()=>{
  const original=journeyState(.55,1440,900),mesh=buildStrip(original,190,14);
  assert.ok(!original.streamSamples);
  assert.ok(mesh.every(Number.isFinite));
  const adjusted=layoutStream(original,[],Infinity);
  assert.deepEqual(adjusted.pack,original.pack);
  assert.deepEqual(adjusted.points,original.points);
});

test('the authored scoop loop uses the pouch space and clears its reading columns',()=>{
  const original=journeyState(.55,1280,720);
  const boxes=[{rect:[691,129,1008,552],weight:1},{rect:[1036,194,1230,504],weight:1}];
  const adjusted=layoutStream(original,boxes,647);
  assert.ok(adjusted.streamSamples.every(p=>p.x<1280*.54),'The loop belongs to the pouch composition, not the footer or right-hand facts.');
  assert.ok(Math.max(...adjusted.streamSamples.map(p=>p.y))-Math.min(...adjusted.streamSamples.map(p=>p.y))>720*.45,'The authored loop must have substantial vertical travel.');
  const mesh=buildStrip(adjusted,380,14);
  for(let i=0;i<mesh.length;i+=12){
    const triangle=[[mesh[i],mesh[i+1]],[mesh[i+4],mesh[i+5]],[mesh[i+8],mesh[i+9]]];
    for(const box of boxes)assert.equal(overlapsTriangle(triangle,box.rect),false);
    for(const [,y] of triangle)assert.ok(y<647);
  }
});

test('scene routes keep substantial curvature rather than a long navigation shelf',()=>{
  for(const [w,h] of [[1280,720],[1440,900],[390,845]])for(const p of [.29,.55,.85]){
    const route=layoutStream(journeyState(p,w,h),[],h-(w<700?59:73));
    let length=0,horizontal=0,longest=0;
    for(let i=1;i<route.streamSamples.length;i++){
      const a=route.streamSamples[i-1],b=route.streamSamples[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      length+=d;
      horizontal=Math.abs(dy)<d*.025?horizontal+d:0;
      longest=Math.max(longest,horizontal);
    }
    assert.ok(longest/length<.20,`No fifth of the route may flatten horizontally (${w}×${h}, ${p}).`);
  }
});

test('the early fold clears both visible reading compositions during flavour-to-scoop morph',()=>{
  const flavour=[[663.88,100.8,1194.99,115.2],[663.88,133.2,1194.99,280.13],[663.88,307.12,1194.99,354.73],[663.88,366.72,785.31,402.63]];
  const scoop=[[682.84,129.59,998.98,143.99],[682.84,161.99,998.98,343.61],[682.84,366.61,998.98,480.58],[682.84,501.58,998.98,518.57],[1024.28,201.59,1213.95,297.09],[1024.28,297.09,1213.95,392.59],[1024.28,411.58,1213.95,447.57],[1024.28,465.57,1142.64,501.48]];
  for(const p of [.351,.355,.36,.3707,.38,.395,.405,.44]){
    const state=journeyState(p,1265,720),a=state.reveals[1];
    const obstacles=[...flavour.map(rect=>({rect,weight:1-a,group:1})),...scoop.map(rect=>({rect,weight:a,group:2}))];
    const mesh=buildStrip(layoutStream(state,obstacles,647),380,14);
    for(let i=0;i<mesh.length;i+=12){
      const triangle=[[mesh[i],mesh[i+1]],[mesh[i+4],mesh[i+5]],[mesh[i+8],mesh[i+9]]];
      for(const rect of [...flavour,...scoop])assert.equal(overlapsTriangle(triangle,rect),false,`Visible copy intersection at ${p}.`);
    }
  }
});
