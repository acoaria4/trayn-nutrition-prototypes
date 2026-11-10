import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {FIRE_PADDING,fireShape} from '../src/a-flame-shape.js';

const live={p:.71,energy:1};
const area=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
const pixelDistance=(a,b,width=210)=>Math.hypot((a.x-b.x)*width,(a.y-b.y)*width/1.5);
function occupiedSourceCells(){
  // Decode the approved RGBA8 PNG with Node's standard library. Orientation
  // checks follow actual A pixels, including faint fork edges and tiny flecks;
  // a large rigid hinge may reverse entirely transparent proximal UV cells.
  const png=readFileSync(new URL('../assets/fiery-slipstream.png',import.meta.url)),width=png.readUInt32BE(16),height=png.readUInt32BE(20),chunks=[];
  assert.equal(png[24],8);assert.equal(png[25],6);assert.equal(png[28],0);
  for(let offset=8;offset<png.length;){const length=png.readUInt32BE(offset),type=png.toString('ascii',offset+4,offset+8);if(type==='IDAT')chunks.push(png.subarray(offset+8,offset+8+length));offset+=length+12;}
  const raw=inflateSync(Buffer.concat(chunks)),stride=width*4,rgba=new Uint8Array(stride*height);
  const paeth=(a,b,c)=>{const p=a+b-c,aa=Math.abs(p-a),bb=Math.abs(p-b),cc=Math.abs(p-c);return aa<=bb&&aa<=cc?a:bb<=cc?b:c;};
  for(let y=0;y<height;y++){
    const filter=raw[y*(stride+1)],row=y*stride;
    for(let x=0;x<stride;x++){
      const left=x>=4?rgba[row+x-4]:0,up=y?rgba[row+x-stride]:0,corner=x>=4&&y?rgba[row+x-stride-4]:0;
      const prediction=filter===0?0:filter===1?left:filter===2?up:filter===3?Math.floor((left+up)/2):paeth(left,up,corner);
      rgba[row+x]=(raw[y*(stride+1)+1+x]+prediction)&255;
    }
  }
  const cells=[];
  for(let y=0;y<16;y++)for(let x=0;x<24;x++){
    let occupied=false;
    for(let py=Math.floor(y*height/16);py<=Math.min(height-1,Math.floor((y+1)*height/16))&&!occupied;py++)for(let px=Math.floor(x*width/24);px<=Math.min(width-1,Math.floor((x+1)*width/24));px++)if(rgba[(py*width+px)*4+3]>2){occupied=true;break;}
    if(occupied)cells.push([x,y]);
  }
  assert.equal(cells.length,136);return cells;
}
const occupied=occupiedSourceCells();
function excursion(point,state=live,width=210){
  const points=Array.from({length:361},(_,i)=>fireShape(state,i/36).warp(point));
  let maximum=0;
  for(const a of points)for(const b of points)maximum=Math.max(maximum,pixelDistance(a,b,width));
  return maximum;
}

test('the entire source connector is exactly pinned and zero energy preserves all of A',()=>{
  for(const energy of[0,.25,1])for(const time of[0,.1,.8,1.67,9,90]){
    const pose=fireShape({p:.71,energy},time);
    for(const x of[-.1,0,.075,.2,.279999,.28])for(const y of[0,.12,.48,.84,.91,1])assert.deepEqual(pose.warp({x,y}),{x,y});
    if(energy===0)for(let i=0;i<=20;i++)for(let j=0;j<=16;j++){
      const point={x:i/20,y:j/16};assert.deepEqual(pose.warp(point),point);
    }
  }
});

test('fixed-scroll geometry visibly articulates both the body and distal forks',()=>{
  const tip=excursion({x:.68,y:.12}),body=excursion({x:.63,y:.80}),bend=excursion({x:.88,y:.48});
  // The strong section hinge now supplies the principal outline change;
  // idle articulation still meets the explicit 20px compact threshold.
  assert.ok(tip>=20&&tip<=45,`compact tip excursion ${tip}px`);
  assert.ok(body>=10&&body<=20,`compact broad-body excursion ${body}px`);
  assert.ok(bend>=15&&bend<=30,`compact outer-bend excursion ${bend}px`);
  assert.ok(excursion({x:.68,y:.12},live,500)>=40,'Desktop tip must move geometrically, not only change colour');
});

test('every mesh cell containing original A pixels keeps its triangle orientation',()=>{
  for(const p of[.28,.40,.48,.55,.69,.90,1])for(let step=0;step<=60;step++){
    const pose=fireShape({p,energy:1},step/20),grid=Array.from({length:17},(_,y)=>Array.from({length:25},(_,x)=>pose.warp({x:x/24,y:y/16})));
    for(const[x,y]of occupied){
      const a=grid[y][x],b=grid[y][x+1],c=grid[y+1][x],d=grid[y+1][x+1];
      assert.ok(area(a,b,c)>0,`First triangle reversed at ${p},${step},${x},${y}`);
      assert.ok(area(b,d,c)>0,`Second triangle reversed at ${p},${step},${x},${y}`);
    }
  }
});

test('normal cross-sections along the thick A arc keep at least 85 percent of their source width',()=>{
  const spine=[[.48,.84],[.64,.80],[.82,.68],[.90,.46],[.80,.28],[.68,.12]],epsilon=.015;
  for(let i=0;i<spine.length;i++){
    const before=spine[Math.max(0,i-1)],after=spine[Math.min(spine.length-1,i+1)],delta=[(after[0]-before[0])*1.5,after[1]-before[1]],length=Math.hypot(...delta);
    const tangent=[delta[0]/length,delta[1]/length],normal=[-tangent[1],tangent[0]],centre=spine[i];
    for(const p of[.28,.40,.48,.55,.69,.90,1])for(let frame=0;frame<=60;frame++){
      const pose=fireShape({p,energy:1},frame/20),sample=(direction,sign)=>pose.warp({x:centre[0]+sign*direction[0]*epsilon/1.5,y:centre[1]+sign*direction[1]*epsilon});
      const low=sample(normal,-1),high=sample(normal,1),back=sample(tangent,-1),front=sample(tangent,1);
      const along=[(front.x-back.x)*1.5,front.y-back.y],across=[(high.x-low.x)*1.5,high.y-low.y];
      // Measure thickness perpendicular to the transformed tangent, rather
      // than letting a shear's longer diagonal conceal a collapsed section.
      const width=Math.abs(along[0]*across[1]-along[1]*across[0])/Math.hypot(...along);
      assert.ok(width/(2*epsilon)>=.85,`Core section ${i} thins at frame ${frame}`);
    }
  }
});

test('the rotating source stays within the agreed padded canvas',()=>{
  for(const p of[.28,.40,.48,.55,.69,.90,1])for(let frame=0;frame<=60;frame++){
    const pose=fireShape({p,energy:1},frame/20);assert.equal(pose.padding,FIRE_PADDING);
    for(let y=0;y<=16;y++)for(let x=0;x<=24;x++){
      const original={x:x/24,y:y/16},point=pose.warp(original);
      assert.ok(point.x>=-FIRE_PADDING&&point.x<=1+FIRE_PADDING&&point.y>=-FIRE_PADDING&&point.y<=1+FIRE_PADDING);
    }
  }
});

test('the upper arc sweeps into a qualitatively different scoop outline and reopens at mix',()=>{
  const flavour=fireShape({p:.29,energy:1},.5),scoop=fireShape({p:.48,energy:1},.5),mix=fireShape({p:.69,energy:1},.5);
  assert.ok(scoop.channels.upperAngle<-.72&&scoop.channels.upperAngle>-.95);
  assert.ok(pixelDistance(flavour.tip,scoop.tip,500)>100,'Scoop must change the whole outline, not merely shimmer');
  assert.ok(scoop.tip.x<flavour.tip.x-.1&&scoop.tip.y>flavour.tip.y+.2,'The upper arc must sweep left/down');
  assert.ok(mix.tip.x>scoop.tip.x+.1&&mix.tip.y<scoop.tip.y-.15,'Mix must reopen the upper arc');
  assert.ok(pixelDistance(flavour.warp({x:.72,y:.75}),mix.warp({x:.72,y:.75}),500)>25,'The broad belly must reorient across sections');
});

test('scroll adds distinct unfurl, scoop, mix and closing poses without moving the source',()=>{
  const states=[.28,.40,.48,.71,.94].map(p=>fireShape({p,energy:1},.44));
  for(let i=1;i<states.length;i++)assert.notDeepEqual(states[i].tip,states[i-1].tip);
  assert.ok(states[2].channels.scoopWrap>.9);
  assert.ok(states[3].channels.mixSweep>.9);
  assert.ok(states[4].channels.returnFold>.7);
  assert.ok(states[4].channels.unfurl<states[1].channels.unfurl);
  for(const state of states)assert.deepEqual(state.warp({x:.075,y:.91}),{x:.075,y:.91});
});

test('ignition births and delayed fork shedding remain deterministic and continuous at cycle boundaries',()=>{
  for(const boundary of[0,1.67,3.34,1.67+.075,1.67+.15,1.67+.245,.93+.19]){
    const a=fireShape(live,Math.max(0,boundary-1e-7)),b=fireShape(live,boundary+1e-7);
    assert.ok(pixelDistance(a.tip,b.tip)<.001);
    assert.ok(Math.abs(a.distalLife-b.distalLife)<.0001);
  }
  const values=Array.from({length:100},(_,i)=>fireShape(live,i/30));
  assert.ok(values.some(pose=>pose.distalLife<.2));assert.ok(values.some(pose=>pose.distalLife>.9));
  const input=Object.freeze({p:.71,energy:1}),point=Object.freeze({x:.68,y:.12});
  assert.deepEqual(fireShape(input,.72).warp(point),fireShape(input,.72).warp(point));
});

test('nonfinite inputs cannot produce broken geometry or material controls',()=>{
  for(const state of[undefined,null,{}, {p:NaN,energy:Infinity},{p:-20,energy:-2},{p:Infinity,energy:2}])for(const time of[NaN,Infinity,-100,0,1e8]){
    const pose=fireShape(state,time);
    for(const point of[{x:NaN,y:Infinity},{},{x:1,y:0},{x:.68,y:.12}])assert.ok(Object.values(pose.warp(point)).every(Number.isFinite));
    assert.ok(Number.isFinite(pose.tip.x)&&Number.isFinite(pose.tip.y));
    assert.ok(pose.activity>=0&&pose.activity<=1&&pose.distalLife>=0&&pose.distalLife<=1);
  }
});
