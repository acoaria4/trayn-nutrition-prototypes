import test from 'node:test';
import assert from 'node:assert/strict';
import {routeState,sampleRoute,STOPS} from '../src/routes.js';

const near=(a,b,tolerance=1e-6)=>assert.ok(Math.abs(a-b)<=tolerance,`${a} differs from ${b} by more than ${tolerance}`);
const main=s=>s.routes.find(route=>route.kind==='main');
const bounds=points=>({minX:Math.min(...points.map(p=>p.x-p.width/2)),maxX:Math.max(...points.map(p=>p.x+p.width/2)),minY:Math.min(...points.map(p=>p.y-p.width/2)),maxY:Math.max(...points.map(p=>p.y+p.width/2))});

test('authored sampler interpolates independent position, width, depth and texture values',()=>{
  const points=[{x:10,y:20,z:-1,width:30,u:.2},{x:90,y:60,z:1,width:70,u:.6}];
  const mid=sampleRoute(points,.5);near(mid.x,50);near(mid.y,40);near(mid.z,0);near(mid.width,50);near(mid.u,.4);
  assert.deepEqual(sampleRoute(points,-2),points[0]);assert.deepEqual(sampleRoute(points,3),points[1]);
});

test('opening route is registered to pouch lower sweep and outgoing tangent',()=>{
  for(const [w,h]of[[1280,720],[665,577],[390,845]])for(const p of[.08,.16,.25]){
    const s=routeState(p,w,h),pack=s.pack,point=main(s).points[0],x=.364*pack.width,y=.319*pack.height,c=Math.cos(pack.angle),sin=Math.sin(pack.angle);
    near(point.x,pack.x+x*c-y*sin);near(point.y,pack.y+x*sin+y*c);
    const next=main(s).points[1],angle=Math.atan2(next.y-point.y,next.x-point.x),desired=35*Math.PI/180+pack.angle;
    assert.ok(Math.abs(angle-desired)<.12,`source tangent changed at ${w}×${h}, p=${p}: ${angle-desired}`);
    near(pack.height/pack.width,1.5);
  }
  assert.deepEqual(routeState(0,1280,720).pack,routeState(.06,1280,720).pack);
});

test('head and trailing endpoint travel monotonically instead of retaining the full arc',()=>{
  let head=-1,tail=-1;
  for(let i=1;i<=1000;i++){
    const points=main(routeState(i/1000,1280,720)).points,a=points[0].u,b=points.at(-1).u;
    assert.ok(b>head,`head stopped or reversed at ${i/1000}`);assert.ok(a>=tail-1e-12,`tail reversed at ${i/1000}`);
    if(i>251)assert.ok(a>tail,`tail remained parked at ${i/1000}`);
    assert.ok(b>a);head=b;tail=a;
  }
  assert.ok(tail>.95);near(head,1);
});

test('flavour, scoop, mix and close have different purposeful footprints',()=>{
  const w=1280,h=800,flavour=main(routeState(.25,w,h)).points,scoop=main(routeState(.48,w,h)).points,mix=main(routeState(.72,w,h)).points,closing=main(routeState(.96,w,h)).points;
  const f=bounds(flavour),s=bounds(scoop),m=bounds(mix),c=bounds(closing);
  assert.ok(f.maxY-f.minY>h*.40,'flavour must rise broadly');
  assert.ok(s.maxY-s.minY<h*.20,'scoop must withdraw into a low bracket');
  assert.ok(s.minY>h*.68,'scoop fire must clear the serving subject');
  assert.ok(mix.at(-1).y<mix[0].y-h*.35,'mix must advance upward along a diagonal');
  assert.ok(c.maxX-c.minX<(f.maxX-f.minX)*.62,'closing return must be compact');
  assert.ok(c.maxY-c.minY<(f.maxY-f.minY)*.6,'closing cannot repeat the full rising arc');
  assert.ok(m.maxX-m.minX>w*.20);
  assert.ok(Math.max(...flavour.map(p=>p.width))>=80,'A-derived main core must stay substantial');
});

test('pouch yields to scoop/preparation and returns for closing with valid actor/field states',()=>{
  for(const p of[.48,.72])assert.ok(routeState(p,1280,720).pack.opacity<.001);
  assert.equal(routeState(.96,1280,720).pack.opacity,1);
  for(let i=0;i<=100;i++){
    const s=routeState(i/100,1280,720);near(s.panels.reduce((a,b)=>a+b,0),1);
    assert.ok(s.panels[s.chapter]>=.5-1e-9);
    for(const value of[...s.panels,...Object.values(s.actor),...Object.values(s.field)])assert.ok(value>=0&&value<=1);
  }
});

test('copy never ghosts over another chapter and arrives on the matching field',()=>{
  for(let i=0;i<=10000;i++){
    const state=routeState(i/10000,1280,720),copy=state.copyOpacities,fields=[state.field.flavour,state.field.scoop,state.field.mix,state.field.closing];
    assert.equal(copy.length,5);
    assert.ok(copy.reduce((a,b)=>a+b,0)<=1+1e-12);
    assert.ok(copy.filter(value=>value>0).length<=1,`copy overlaps at p=${state.p}`);
    for(let chapter=0;chapter<copy.length;chapter++)if(copy[chapter]>0){
      if(chapter>0)assert.ok(fields[chapter-1]>.5,`copy appeared before its field at p=${state.p}`);
      if(chapter<4)assert.ok(fields[chapter]<.5,`old copy remained on the next field at p=${state.p}`);
    }
  }
  for(const [p,index]of[[0,0],[.25,1],[.48,2],[.72,3],[.96,4]])near(routeState(p,1280,720).copyOpacities[index],1);
  for(const p of[.17,.38443,.615,.87])assert.deepEqual(routeState(p,1280,720).copyOpacities,[0,0,0,0,0]);
});

test('subjects hand off without chocolate/scoop overlap or a ghost pouch below scoop',()=>{
  const interrupted=routeState(.38443,1280,720);
  near(interrupted.pack.opacity,0);near(interrupted.actor.chocolate,0);near(interrupted.actor.scoop,0);
  for(let i=0;i<=1000;i++){
    const state=routeState(i/1000,390,845),actors=Object.values(state.actor);
    assert.ok(actors.filter(value=>value>0).length<=1,`subject overlap at p=${state.p}`);
    if(state.actor.scoop>0)near(state.pack.opacity,0);
  }
  near(routeState(.25,1280,720).actor.chocolate,1);
  near(routeState(.48,1280,720).actor.scoop,1);
  near(routeState(.72,1280,720).actor.mix,1);
});

test('closing return has a substantial visible portion beside the pouch silhouette',()=>{
  for(const [w,h]of[[1280,720],[665,577],[390,845],[360,640]])for(const progress of[.90,.96,1]){
    const state=routeState(progress,w,h),pack=state.pack,points=main(state).points,c=Math.cos(pack.angle),s=Math.sin(pack.angle);
    const exposed=points.filter(point=>{
      if(point.width<6)return false;
      const dx=point.x-pack.x,dy=point.y-pack.y,localX=dx*c+dy*s,localY=-dx*s+dy*c;
      // Conservative whole-image bounds: this clears even opaque packaging,
      // rather than relying on transparent pixels inside the approved image.
      return Math.abs(localX)>pack.width/2+point.width/2+10||Math.abs(localY)>pack.height/2+point.width/2+10;
    });
    assert.ok(exposed.length>=3,`closing fire disappeared behind ${w}×${h} pouch at ${progress}`);
    const span=Math.hypot(Math.max(...exposed.map(p=>p.x))-Math.min(...exposed.map(p=>p.x)),Math.max(...exposed.map(p=>p.y))-Math.min(...exposed.map(p=>p.y)));
    assert.ok(span>=w*.045,`closing return beside pouch was only ${span}px at ${w}×${h}, p=${progress}`);
  }
});

test('every visible full cross-section fits art space and clears the desktop copy column',()=>{
  for(const [w,h]of[[600,520],[665,577],[768,900],[1024,768],[1280,720],[1746,796],[390,845],[360,640]]){
    for(let i=0;i<=160;i++){
      const s=routeState(i/160,w,h);
      for(const route of s.routes)for(const point of route.points){
        const margin=point.width/2;
        assert.ok(point.x-margin>=w*(s.phone?.055:.035)-1e-7);
        assert.ok(point.x+margin<=w*(s.phone?.95:.625)+1e-7,`copy collision ${w} at p=${s.p}`);
        assert.ok(point.y-margin>=h*(s.phone?.52:.19)-1e-7);
        assert.ok(point.y+margin<=h*(s.phone?.92:.91)+1e-7);
      }
    }
  }
});

test('mix depth fork advances from behind the glass to its outside foreground edge',()=>{
  const s=routeState(.72,1280,800),fork=s.routes.find(r=>r.kind==='fork');assert.ok(fork);
  assert.ok(fork.points.some(p=>p.z<-.5));assert.ok(fork.points.some(p=>p.z>.5));
  for(const p of fork.points.filter(p=>p.z>0))assert.ok(p.x>1280*.52,'foreground fire crossed glass interior');
  for(let i=1;i<fork.points.length;i++)assert.ok(fork.points[i].u>fork.points[i-1].u);
  assert.equal(routeState(.95,1280,800).routes.filter(r=>r.kind==='fork').length,0);
});

test('flavour has a genuine behind/front/behind crossing at the chocolate edge',()=>{
  const points=main(routeState(.25,1280,800)).points;
  assert.ok(points.some(p=>p.z>.5),'flavour cannot remain a single back layer');
  const firstFront=points.findIndex(p=>p.z>0),lastFront=points.findLastIndex(p=>p.z>0);
  assert.ok(points.slice(0,firstFront).some(p=>p.z<-.5));
  assert.ok(points.slice(lastFront+1).some(p=>p.z<-.5));
  for(const point of points.filter(p=>p.z>0))assert.ok(point.x+point.width/2<1280*.625);
  assert.equal(routeState(.25,665,577).phone,false,'compact desktop must agree with the stage geometry');
});

test('scene and route boundaries are continuous, reversible and sampled densely',()=>{
  const boundaries=[.065,.12,.20,.23,.25,.34,.43,.45,.48,.58,.63,.68,.69,.72,.745,.80,.82,.85,.86,.93,.96];
  for(const [w,h]of[[1280,720],[390,845]])for(const p of boundaries){
    const before=routeState(p-1e-6,w,h),after=routeState(p+1e-6,w,h),a=main(before).points,b=main(after).points;
    assert.ok(Math.hypot(a[0].x-b[0].x,a[0].y-b[0].y)<.1,`tail jump at ${p}`);
    assert.ok(Math.hypot(a.at(-1).x-b.at(-1).x,a.at(-1).y-b.at(-1).y)<.1,`head jump at ${p}`);
    for(const key of['x','y','width','height','angle','opacity'])assert.ok(Math.abs(before.pack[key]-after.pack[key])<.1);
  }
  for(const p of STOPS){
    const forward=routeState(p,1280,720);routeState(1,1280,720);const reverse=routeState(p,1280,720);assert.deepEqual(reverse,forward);
  }
  for(let i=1;i<=100;i++)for(const route of routeState(i/100,1746,796).routes){
    for(let j=1;j<route.points.length;j++)assert.ok(Math.hypot(route.points[j].x-route.points[j-1].x,route.points[j].y-route.points[j-1].y)<=30,'route mesh samples too sparse');
  }
});

test('malformed dimensions/progress still produce only finite usable state',()=>{
  for(const [p,w,h]of[[NaN,NaN,Infinity],[-4,-1,0],[Infinity,390,845],[.5,1,1],[.8,100000,100000]]){
    const state=routeState(p,w,h),walk=value=>{
      if(typeof value==='number')assert.ok(Number.isFinite(value));
      else if(value&&typeof value==='object')Object.values(value).forEach(walk);
    };walk(state);assert.ok(state.p>=0&&state.p<=1);assert.ok(state.pack.width>0&&state.pack.height>0);
  }
});
