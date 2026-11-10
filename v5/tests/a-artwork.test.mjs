import test from 'node:test';
import assert from 'node:assert/strict';
import { createArtwork } from '../src/a-artwork.js';
import { journeyState, readerState, closingState } from '../src/a-journey-motion.js';

const multiply=(m,n)=>[
  m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],
  m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],
  m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5],
];
const point=(m,x,y)=>({x:m[0]*x+m[2]*y+m[4],y:m[1]*x+m[3]*y+m[5]});
function makeContext(){
  const stats={draws:[],clears:0,strokes:[],gradients:[],fills:[],points:0},stack=[];
  let matrix=[1,0,0,1,0,0];
  const finite=args=>{for(const value of args)if(typeof value==='number')assert.ok(Number.isFinite(value),'Canvas coordinates must be finite');};
  const ctx={stats,globalAlpha:1,globalCompositeOperation:'source-over',
    save(){stack.push({matrix:[...matrix],alpha:this.globalAlpha,composite:this.globalCompositeOperation});},
    restore(){assert.ok(stack.length,'Canvas restore must have a matching save');const s=stack.pop();matrix=s.matrix;this.globalAlpha=s.alpha;this.globalCompositeOperation=s.composite;},
    setTransform(...args){finite(args);matrix=args;},
    transform(...args){finite(args);matrix=multiply(matrix,args);},
    translate(x,y){finite([x,y]);matrix=multiply(matrix,[1,0,0,1,x,y]);},
    rotate(angle){finite([angle]);const c=Math.cos(angle),s=Math.sin(angle);matrix=multiply(matrix,[c,s,-s,c,0,0]);},
    clearRect(...args){finite(args);stats.clears++;},beginPath(){},closePath(){},clip(){},
    moveTo(...args){finite(args);stats.points++;},lineTo(...args){finite(args);stats.points++;},arc(...args){finite(args);},ellipse(...args){finite(args);},
    drawImage(image,...args){finite(args);stats.draws.push({image,args,matrix:[...matrix],alpha:this.globalAlpha,composite:this.globalCompositeOperation});},
    createConicGradient(...args){finite(args);const stops=[];stats.gradients.push({args,stops});return{addColorStop(position,colour){assert.ok(position>=0&&position<=1);stops.push([position,colour]);}};},
    fillRect(...args){finite(args);stats.fills.push({args,composite:this.globalCompositeOperation});},
    stroke(){stats.strokes.push({alpha:this.globalAlpha,composite:this.globalCompositeOperation});},
    get depth(){return stack.length;},
  };return ctx;
}
function makeCanvas(){const context=makeContext();return{width:300,height:150,dataset:{},context,getContext:()=>context};}
function environment(t){
  const previous=new Map(['document','Image','devicePixelRatio'].map(key=>[key,{own:Object.hasOwn(globalThis,key),value:globalThis[key]}]));
  const images=[],tails=[],renderers=[];
  globalThis.devicePixelRatio=2;
  globalThis.document={createElement(name){assert.equal(name,'canvas');const canvas=makeCanvas();tails.push(canvas);return canvas;}};
  globalThis.Image=class {constructor(){this.width=1536;this.height=1024;images.push(this);}set src(value){this.source=value;}};
  t.after(()=>{for(const renderer of renderers)renderer.dispose();for(const [key,saved]of previous){if(saved.own)globalThis[key]=saved.value;else delete globalThis[key];}});
  return{images,tails,make(){const visible=makeCanvas(),events={ready:0,error:0},tailIndex=tails.length;const renderer=createArtwork(visible,()=>events.ready++,()=>events.error++);if(renderer)renderers.push(renderer);return{visible,renderer,events,image:images.at(-1),tail:tails[tailIndex]};}};
}
function pose(extra={}){
  return{p:1,phone:false,reach:1,fireOpacity:1,origin:{x:390,y:520},tangent:32*Math.PI/180,art:{width:610,height:610/1.5,angle:0},tip:{x:760,y:205},...extra};
}
const cores=(context,image)=>context.stats.draws.filter(call=>call.image===image&&call.args.length===8);

test('the 2D fallback waits for A and preserves its uniformly scaled core',t=>{
  const env=environment(t),{visible,renderer,events,image,tail}=env.make(),s=pose();
  assert.equal(renderer.render(s,1280,720),false);assert.equal(visible.context.stats.draws.length,0);
  assert.match(image.source,/\/assets\/fiery-slipstream\.png$/);
  image.onload();assert.equal(events.ready,1);assert.equal(visible.dataset.artwork,'original-a-ready');
  assert.equal(renderer.render(s,1280,720),true);assert.equal(env.images.length,1);
  assert.equal(tail.context.stats.draws.length,48,'Only the narrow connector is prepared as columns');
  const core=cores(visible.context,image).at(-1),[sx,sy,sw,sh,dx,dy,dw,dh]=core.args;
  assert.equal(sx,.28*1536);assert.equal(sy,0);assert.equal(sw,.72*1536);assert.equal(sh,1024);
  assert.equal(dx,(.28-.075)*s.art.width);assert.equal(dy,-.91*s.art.height);
  assert.equal(dw,.72*s.art.width);assert.equal(dh,s.art.height);
  assert.ok(Math.abs(dw/sw-dh/sh)<1e-12,'The broad core must retain uniform source-image scale');
  assert.equal(visible.context.depth,0);assert.equal(tail.context.depth,0);
});

test('idle frames, translation, scale and co-rotation reuse the native tail cache even at p=1',t=>{
  const {visible,renderer,image,tail}=environment(t).make();image.onload();const s=pose();
  renderer.render(s,1280,720,0);const builds=visible.dataset.tailBuilds,draws=tail.context.stats.draws.length;
  for(let i=1;i<=5;i++)renderer.render(s,1280,720,i*.1);
  assert.equal(tail.context.stats.draws.length,draws);assert.equal(visible.dataset.tailBuilds,builds);
  const moved=pose({origin:{x:540,y:430},art:{width:740,height:740/1.5,angle:.05},tangent:s.tangent+.05});
  renderer.render(moved,1280,720,1);
  assert.equal(tail.context.stats.draws.length,draws,'The same relative tangent must reuse the local tail');
  const core=cores(visible.context,image).at(-1);
  assert.ok(Math.abs(core.matrix[4]-540*1.35)<1e-9);assert.ok(Math.abs(core.matrix[5]-430*1.35)<1e-9);
  assert.equal(core.args[6],.72*740,'A new closing scale must draw immediately despite unchanged main progress');
  assert.ok(cores(visible.context,image).length>=7,'Each visible frame directly draws the current main core');
});

test('only relative tangent changes or explicit invalidation rebuild the local connector',t=>{
  const {visible,renderer,image,tail}=environment(t).make();image.onload();const s=pose();
  renderer.render(s,1280,720);assert.equal(tail.context.stats.draws.length,48);
  renderer.render(s,1440,900);assert.equal(tail.context.stats.draws.length,48,'Viewport resize must not regenerate source-local pixels');
  renderer.render(pose({tangent:s.tangent+.08}),1440,900);assert.equal(tail.context.stats.draws.length,96);
  renderer.invalidate();renderer.render(pose({tangent:s.tangent+.08}),1440,900);assert.equal(tail.context.stats.draws.length,144);
  assert.equal(visible.dataset.tailBuilds,'3');
});

test('4K and phone canvas allocations remain bounded and connector corners fit their native cache',t=>{
  const {visible,renderer,image,tail}=environment(t).make();image.onload();
  renderer.render(pose(),3840,2160);
  assert.ok(visible.width*visible.height<=3_005_000,'Visible bitmap must respect the 3MP budget with rounding');
  assert.ok(tail.width*tail.height<700_000,'Native connector cache must remain below 0.7MP for the authored tangent');
  for(const call of tail.context.stats.draws){
    const [,,,,x,y,w,h]=call.args;
    for(const [px,py]of [[x,y],[x+w,y],[x,y+h],[x+w,y+h]]){
      const q=point(call.matrix,px,py);
      assert.ok(q.x>=-1e-7&&q.x<=tail.width+1e-7,`Tail draw exceeds cache X: ${q.x}`);
      assert.ok(q.y>=-1e-7&&q.y<=tail.height+1e-7,`Tail draw exceeds cache Y: ${q.y}`);
    }
  }
  renderer.render(pose({phone:true,art:{width:220,height:220/1.5,angle:0}}),390,845);
  assert.equal(visible.width,Math.round(390*1.15));assert.equal(visible.height,Math.round(845*1.15));
});

test('partial reveals feather the artwork and restore canvas compositing before accents',t=>{
  const {visible,renderer,image}=environment(t).make();image.onload();
  renderer.render(pose({p:.2,reach:.45,tip:{x:650,y:550}}),1280,720,.25);
  assert.equal(visible.context.stats.gradients.length,1);
  assert.deepEqual(visible.context.stats.gradients[0].stops,[[0,'#ffffff00'],[.008,'#fff'],[1,'#fff']]);
  assert.ok(visible.context.stats.fills.every(call=>call.composite==='destination-in'));
  assert.equal(visible.context.globalCompositeOperation,'source-over');assert.equal(visible.context.globalAlpha,1);
  assert.ok(visible.context.stats.strokes.every(call=>call.composite==='source-over'));
  assert.equal(visible.context.depth,0);
});

test('authored journey, reader and closing connector allocations stay inside their native cache',t=>{
  const {renderer,image,tail}=environment(t).make();image.onload();let maximumTailArea=0;
  for(const [w,h]of [[390,845],[1280,720],[3840,2160]]){
    const states=Array.from({length:41},(_,i)=>journeyState(i/40,w,h));
    const reading=readerState(.4,w,h);states.push(reading);
    const target={x:w*.72,y:h*.55,width:Math.min(400,w*.35),height:Math.min(600,h*.7),angle:4*Math.PI/180};
    for(const amount of [.05,.25,.5,.75,1])states.push(closingState(reading,amount,target,w,h));
    for(const state of states){
      const before=tail.context.stats.draws.length;renderer.render(state,w,h,1);
      maximumTailArea=Math.max(maximumTailArea,tail.width*tail.height);
      assert.ok(tail.width*tail.height<700_000,'Authored relative tangents must keep the native connector below 0.7MP');
      for(const call of tail.context.stats.draws.slice(before)){
        const [,,,,x,y,width,height]=call.args;
        for(const [px,py]of [[x,y],[x+width,y],[x,y+height],[x+width,y+height]]){
          const q=point(call.matrix,px,py);
          assert.ok(q.x>=-1e-7&&q.x<=tail.width+1e-7,'Prepared connector must fit cache width');
          assert.ok(q.y>=-1e-7&&q.y<=tail.height+1e-7,'Prepared connector must fit cache height');
        }
      }
      assert.equal(tail.context.depth,0);
    }
  }
  assert.ok(maximumTailArea>400_000,'The allocation check must exercise the actual native-resolution connector');
});

test('hidden artwork clears the frame without drawing or preparing the connector',t=>{
  const {visible,renderer,image,tail}=environment(t).make();image.onload();
  assert.equal(renderer.render(pose({reach:0}),1280,720),true);
  assert.equal(renderer.render(pose({fireOpacity:0}),1280,720),true);
  assert.equal(visible.context.stats.draws.length,0);assert.equal(tail.context.stats.draws.length,0);
  assert.equal(visible.context.stats.clears,2);
});

test('source failure, unavailable canvas and repeated disposal remain safe',t=>{
  const env=environment(t),{visible,renderer,image,tail,events}=env.make();
  image.onerror();assert.equal(events.error,1);assert.equal(renderer.render(pose(),1280,720),false);
  image.onload();renderer.render(pose(),1280,720);renderer.dispose();renderer.dispose();
  assert.equal(image.onload,null);assert.equal(image.onerror,null);assert.equal(tail.width,1);assert.equal(tail.height,1);
  const draws=visible.context.stats.draws.length;assert.equal(renderer.render(pose(),1280,720),false);assert.equal(visible.context.stats.draws.length,draws);
  const imageCount=env.images.length;assert.equal(createArtwork({getContext:()=>null}),null);assert.equal(env.images.length,imageCount);
});
