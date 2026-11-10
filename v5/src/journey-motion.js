export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, Number.isFinite(n) ? n : a));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, value) => { const t = clamp((value - a) / (b - a)); return t * t * (3 - 2 * t); };
// Coordinates refer to the complete approved image, including transparent margins.
export const SEAM = Object.freeze({ x: 0.864, y: 0.819, tangent: 35 * Math.PI / 180 });

export function transformPoint(point, pack) {
  const x = (point.x - .5) * pack.width, y = (point.y - .5) * pack.height;
  return {x:pack.x+x*Math.cos(pack.angle)-y*Math.sin(pack.angle),y:pack.y+x*Math.sin(pack.angle)+y*Math.cos(pack.angle)};
}

export function sampleCurve(points, t) {
  const scaled=clamp(t)*(points.length-1),i=Math.min(points.length-2,Math.floor(scaled)),f=scaled-i;
  const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];
  const sample=k=>.5*(2*p1[k]+(-p0[k]+p2[k])*f+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*f*f+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*f*f*f);
  return {x:sample('x'),y:sample('y')};
}

const dimensions=(w,h)=>[Math.max(1,Number.isFinite(w)?w:1),Math.max(1,Number.isFinite(h)?h:1)];
const mixPoint=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t)});
const mixPack=(a,b,t)=>Object.fromEntries(['x','y','width','height','angle'].map(k=>[k,lerp(a[k],b[k],t)]));

function attach(pack, tail) {
  const origin=transformPoint(SEAM,pack),tangent=SEAM.tangent+pack.angle,lead=pack.width*.19;
  return {origin,tangent,points:[origin,{x:origin.x+Math.cos(tangent)*lead,y:origin.y+Math.sin(tangent)*lead},...tail]};
}

function packPose(name,w,h,phone) {
  const poses=phone ? {
    opening:[.47,.68,.38,.85,-6],flavour:[.30,.64,.38,.85,-3],
    scoop:[.27,.68,.30,.68,-2],mix:[.26,.77,.24,.62,-4],
    down:[.26,1.35,.25,.62,-3],edge:[1.22,1.35,.35,.65,-3],quiet:[1.22,.5,.35,.65,-3],
  } : {
    opening:[.345,.515,.80,.56,-6],flavour:[.245,.515,.70,.56,-3],
    scoop:[.24,.52,.62,.56,-2],mix:[.21,.63,.49,.56,-4],
    down:[.21,1.35,.35,.56,-3],edge:[1.22,1.35,.35,.56,-3],quiet:[1.22,.5,.35,.56,-3],
  };
  const [x,y,scale,cap,angle]=poses[name],height=Math.min(h*scale,w*cap,850);
  return {x:w*x,y:h*y,width:height/1.5,height,angle:angle*Math.PI/180};
}

function edgeTail(w,h) {
  return [{x:w+60,y:h*.94},{x:w+12,y:h*.76},{x:w-8,y:h*.54},{x:w-16,y:h*.32},{x:w-6,y:h*.10}];
}

function routeTail(name,w,h,phone) {
  if(name==='edge'||name==='quiet')return edgeTail(w,h);
  const routes=phone ? {
    opening:[[.64,.83],[.93,.79],[.94,.65],[.76,.59],[.61,.71]],
    flavour:[[.64,.83],[.93,.79],[.94,.65],[.76,.59],[.61,.71]],
    fold:[[.64,.85],[.66,.86],[.52,.88],[.41,.84],[.45,.78]],
    scoop:[[.59,.85],[.25,.86],[.045,.76],[.045,.54],[.18,.48]],
    mix:[[.68,.86],[.93,.78],[.86,.67],[.65,.63],[.57,.72]],
    down:[[.77,1.18],[1.07,1.12],[1.04,.85],[1.03,.48],[.98,.18]],
  } : {
    opening:[[.60,.80],[.88,.78],[.96,.62],[.87,.55],[.72,.66]],
    flavour:[[.60,.80],[.88,.78],[.96,.62],[.87,.55],[.72,.66]],
    fold:[[.44,.78],[.49,.76],[.48,.66],[.41,.64],[.37,.73]],
    scoop:[[.46,.80],[.47,.57],[.43,.30],[.33,.20],[.27,.34]],
    mix:[[.48,.80],[.55,.65],[.52,.42],[.41,.36],[.34,.50]],
    down:[[.62,1.18],[.92,1.12],[1.02,.85],[1.03,.48],[.99,.18]],
  };
  return routes[name].map(([x,y])=>({x:w*x,y:h*y}));
}

const POSES=[
  [0,'opening'],[.25,'flavour'],[.32,'flavour'],[.50,'scoop'],[.60,'scoop'],
  [.80,'mix'],[.90,'mix'],[.955,'down'],[1,'edge'],
];
// The outgoing flavour coil folds into the pouch's open space before the
// incoming measurement copy is exposed. It never sweeps linearly through it.
const ROUTE_POSES=[
  [0,'opening'],[.25,'flavour'],[.29,'flavour'],[.335,'fold'],[.385,'scoop'],
  [.60,'scoop'],[.80,'mix'],[.90,'mix'],[.955,'down'],[1,'edge'],
];

export function journeyState(progress,width,height) {
  const [w,h]=dimensions(width,height),p=clamp(progress),phone=w<700;
  let index=0;while(index<POSES.length-2&&p>POSES[index+1][0])index++;
  const [start,a]=POSES[index],[end,b]=POSES[index+1],t=smooth(start,end,p);
  const pack=mixPack(packPose(a,w,h,phone),packPose(b,w,h,phone),t);
  let routeIndex=0;while(routeIndex<ROUTE_POSES.length-2&&p>ROUTE_POSES[routeIndex+1][0])routeIndex++;
  const [routeStart,fromName]=ROUTE_POSES[routeIndex],[routeEnd,toName]=ROUTE_POSES[routeIndex+1],routeT=smooth(routeStart,routeEnd,p);
  const from=routeTail(fromName,w,h,phone),to=routeTail(toName,w,h,phone),tail=from.map((v,i)=>mixPoint(v,to[i],routeT));
  const attachment=attach(pack,tail),reach=smooth(.015,.245,p);
  const baseWidths=phone ? {opening:31,flavour:29,fold:22,scoop:23,mix:28,down:22,edge:16} : {opening:65,flavour:61,fold:37,scoop:53,mix:62,down:32,edge:18};
  const fireWidth=Math.min(lerp(baseWidths[fromName],baseWidths[toName],routeT),w*(phone?.078:.043))*lerp(.18,1,smooth(.12,.70,reach));
  return {p,phone,pack,...attachment,reach,tip:sampleCurve(attachment.points,reach),
    fireWidth,fireOpacity:smooth(.01,.035,p),phase:p*54,
    reveals:[smooth(.08,.27,p),smooth(.35,.46,p),smooth(.64,.76,p)],
    chapter:p<.175?-1:p<.405?0:p<.70?1:2,
  };
}

export function readerState(progress,width,height) {
  const [w,h]=dimensions(width,height),t=clamp(progress),base=journeyState(1,w,h);
  if(t===0)return base;
  const settle=smooth(0,1,t),pack=mixPack(base.pack,packPose('quiet',w,h,base.phone),settle);
  const attachment=attach(pack,edgeTail(w,h));
  return {...base,pack,...attachment,tip:sampleCurve(attachment.points,1),fireWidth:lerp(base.fireWidth,12,settle),fireOpacity:1,phase:base.phase+t*9};
}

export function closingState(base,progress,targetPack,width,height) {
  const [w,h]=dimensions(width,height),amount=clamp(progress);
  if(amount===0)return base;
  const t=smooth(0,1,amount),pack=amount===1?{...targetPack}:mixPack(base.pack,targetPack,t);
  const shift=targetPack.y-h*(base.phone ? .66 : .50);
  const normalized=base.phone ? [[1.02,.88],[.75,.98],[.27,.91],[.14,.66],[.37,.52]] : [[1.02,.88],[.81,.91],[.58,.78],[.54,.53],[.66,.39]];
  const targetTail=normalized.map(([x,y])=>({x:w*x,y:h*y+shift}));
  const tail=base.points.slice(2).map((point,i)=>mixPoint(point,targetTail[i],t));
  const attachment=attach(pack,tail);
  return {...base,pack,...attachment,tip:sampleCurve(attachment.points,base.reach),
    fireWidth:lerp(base.fireWidth,base.phone?29:62,t),phase:base.phase+amount*9,
  };
}

// One centreline for the mesh, its SVG fallback and the scene-reveal tip.
// Readable copy is a routing obstacle, rather than an alpha hole in the fire.
function baseStreamSample(state,t) {
  const reach=Math.max(.00001,state.reach),u=clamp(t)*Math.max(0,state.reach);
  const point=sampleCurve(state.points,u);
  const before=sampleCurve(state.points,Math.max(0,u-.001)),after=sampleCurve(state.points,Math.min(1,u+.001));
  const dx=after.x-before.x,dy=after.y-before.y,length=Math.hypot(dx,dy)||1;
  const taper=Math.pow(Math.sin(Math.PI*clamp(u/reach)),.55);
  const root=Math.exp(-u*18)*state.pack.width*.017;
  const halfWidth=root+state.fireWidth*taper*smooth(0,.12,u);
  const curl=Math.sin(u*23-state.phase*.36)*Math.sin(u*Math.PI)*halfWidth*.12;
  return {x:point.x-dy/length*curl,y:point.y+dx/length*curl,u,halfWidth};
}

export function sampleStream(state,t) {
  const samples=state.streamSamples;
  if(!samples?.length)return baseStreamSample(state,t);
  if(t>=1)return {...samples.at(-1)};
  const scaled=clamp(t)*(samples.length-1),i=Math.min(samples.length-2,Math.floor(scaled)),f=scaled-i;
  if(clamp(t)*state.reach<=.04)return baseStreamSample(state,t);
  const a=samples[Math.max(0,i-1)],b=samples[i],c=samples[i+1],d=samples[Math.min(samples.length-1,i+2)];
  const cubic=k=>.5*(2*b[k]+(-a[k]+c[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(-a[k]+3*b[k]-3*c[k]+d[k])*f*f*f);
  return {x:cubic('x'),y:cubic('y'),u:lerp(b.u,c.u,f),halfWidth:Math.max(0,cubic('halfWidth'))};
}

const radius=sample=>sample.halfWidth*1.25+12;
function inside(sample,rect){const r=radius(sample);return sample.x>rect[0]-r&&sample.x<rect[2]+r&&sample.y>rect[1]-r&&sample.y<rect[3]+r;}
function penetration(x,y,r,rect){
  if(x<=rect[0]-r||x>=rect[2]+r||y<=rect[1]-r||y>=rect[3]+r)return 0;
  return Math.min(x-rect[0]+r,rect[2]+r-x,y-rect[1]+r,rect[3]+r-y);
}
function bumpSpan(samples,indices){
  const shoulder=18,first=indices[0],last=indices.at(-1),start=Math.max(0,first-shoulder),end=Math.min(samples.length-1,last+shoulder);
  const envelope=i=>(first===0?1:smooth(start,Math.max(start+.001,first),i))*(last===samples.length-1?1:1-smooth(Math.min(end-.001,last),end,i))*smooth(.04,.12,samples[i].u);
  return {first,last,start,end,envelope};
}

// Resolve a short intersecting span as one smooth deformation. It retains the
// authored centreline's curvature rather than clamping many points to one y.
function clearBox(samples,box,boxes,boundary){
  const indices=[];
  for(let i=0;i<samples.length;i++)if(samples[i].u>.04&&inside(samples[i],box.rect))indices.push(i);
  if(!indices.length)return false;
  const span=bumpSpan(samples,indices),[left,top,right,bottom]=box.rect;
  const amounts=[0,0,0,0];
  for(const i of indices){const p=samples[i],r=radius(p),e=Math.max(.01,span.envelope(i));amounts[0]=Math.max(amounts[0],(p.x-left+r+1)/e);amounts[1]=Math.max(amounts[1],(right+r-p.x+1)/e);amounts[2]=Math.max(amounts[2],(p.y-top+r+1)/e);amounts[3]=Math.max(amounts[3],(bottom+r-p.y+1)/e);}
  const directions=[[-1,0],[1,0],[0,-1],[0,1]];
  let best=null;
  for(let direction=0;direction<4;direction++){
    const amplitude=amounts[direction],[dx,dy]=directions[direction];let risk=0;
    for(let i=span.start;i<=span.end;i+=3){
      const p=samples[i],e=span.envelope(i),x=p.x+dx*amplitude*e,y=p.y+dy*amplitude*e,r=radius(p);
      for(const other of boxes)risk+=penetration(x,y,r,other.rect);
      if(Number.isFinite(boundary))risk+=Math.max(0,y+r-boundary)*2;
    }
    const score=(box.direction!==undefined&&direction!==box.direction?1e12:0)+amplitude+risk*12+direction*.0001;
    if(!best||score<best.score)best={score,amplitude,dx,dy};
  }
  box.direction??=directions.findIndex(([x,y])=>x===best.dx&&y===best.dy);
  for(let i=span.start;i<=span.end;i++){const p=samples[i],e=span.envelope(i);p.x+=best.dx*best.amplitude*e;p.y+=best.dy*best.amplitude*e;}
  return true;
}
function clearNavigation(samples,boundary){
  if(!Number.isFinite(boundary))return false;
  const indices=[];
  for(let i=0;i<samples.length;i++)if(samples[i].u>.04&&samples[i].y+radius(samples[i])>boundary)indices.push(i);
  if(!indices.length)return false;
  const span=bumpSpan(samples,indices);let amplitude=0;
  for(const i of indices)amplitude=Math.max(amplitude,(samples[i].y+radius(samples[i])-boundary+1)/Math.max(.01,span.envelope(i)));
  for(let i=span.start;i<=span.end;i++)samples[i].y-=amplitude*span.envelope(i);
  return true;
}
export function layoutStream(state,obstacles=[],boundary=Infinity) {
  const rows=190;
  const original=Array.from({length:rows+1},(_,i)=>baseStreamSample(state,i/rows));
  const boxes=obstacles.filter(obstacle=>obstacle?.rect?.length===4&&obstacle.rect.every(Number.isFinite)&&obstacle.rect[2]>obstacle.rect[0]&&obstacle.rect[3]>obstacle.rect[1]&&obstacle.weight>0)
    .map(obstacle=>({rect:obstacle.rect,weight:clamp(obstacle.weight),group:obstacle.group??0}));
  const solve=constraints=>{
    const samples=original.map(p=>({...p})),local=constraints.map(box=>({...box}));
    for(let pass=0;pass<7;pass++){
      let changed=false;
      for(const box of local)changed=clearBox(samples,box,local,boundary)||changed;
      changed=clearNavigation(samples,boundary)||changed;
      if(!changed)break;
    }
    return samples;
  };
  const samples=solve([]),groups=new Map();
  for(const box of boxes){if(!groups.has(box.group))groups.set(box.group,[]);groups.get(box.group).push(box);}
  // Solve each reading composition independently, then interpolate its *whole*
  // smooth curve with the scene reveal. Discrete collision-side choices never
  // get repeated or reselected as a scene's opacity/progress weight changes.
  const solutions=[...groups.values()].map(group=>({samples:solve(group),weight:Math.max(...group.map(box=>box.weight))}));
  const total=solutions.reduce((sum,solution)=>sum+solution.weight,0),normalizer=Math.max(1,total);
  for(let i=0;i<samples.length;i++){
    const p=samples[i],baseX=p.x,baseY=p.y;
    p.x=baseX*(1-Math.min(1,total));p.y=baseY*(1-Math.min(1,total));
    for(const solution of solutions){const weight=solution.weight/normalizer;p.x+=solution.samples[i].x*weight;p.y+=solution.samples[i].y*weight;}
  }
  return {...state,streamSamples:samples,tip:{x:samples.at(-1).x,y:samples.at(-1).y}};
}

export function buildStrip(state,rows=200,columns=16,target) {
  const vertices=target?.length===rows*columns*24?target:new Float32Array(rows*columns*24);
  const cache=new Float64Array((rows+1)*7);
  for(let i=0;i<=rows;i++){
    if(state.streamSamples?.length){
      const t=i/rows,point=sampleStream(state,t),before=sampleStream(state,Math.max(0,t-.001)),after=sampleStream(state,Math.min(1,t+.001));
      const dx=after.x-before.x,dy=after.y-before.y,length=Math.hypot(dx,dy)||1,k=i*7;
      cache[k]=point.x;cache[k+1]=point.y;cache[k+2]=-dy/length;cache[k+3]=dx/length;cache[k+4]=point.halfWidth;cache[k+5]=0;cache[k+6]=point.u;
      continue;
    }
    const u=i/rows*Math.max(.00001,state.reach),point=sampleCurve(state.points,u);
    const before=sampleCurve(state.points,Math.max(0,u-.001)),after=sampleCurve(state.points,Math.min(1,u+.001));
    const dx=after.x-before.x,dy=after.y-before.y,length=Math.hypot(dx,dy)||1;
    const taper=Math.pow(Math.sin(Math.PI*clamp(u/Math.max(state.reach,.00001))),.55);
    const root=Math.exp(-u*18)*state.pack.width*.017;
    const width=root+state.fireWidth*taper*smooth(0,.12,u),curl=Math.sin(u*23-state.phase*.36)*Math.sin(u*Math.PI)*width*.12,k=i*7;
    cache[k]=point.x;cache[k+1]=point.y;cache[k+2]=-dy/length;cache[k+3]=dx/length;cache[k+4]=width;cache[k+5]=curl;cache[k+6]=u;
  }
  let offset=0;
  function emit(i,j){const k=i*7,v=j/columns*2-1,d=v*cache[k+4]+cache[k+5];vertices[offset++]=cache[k]+cache[k+2]*d;vertices[offset++]=cache[k+1]+cache[k+3]*d;vertices[offset++]=cache[k+6];vertices[offset++]=v;}
  for(let i=0;i<rows;i++)for(let j=0;j<columns;j++){emit(i,j);emit(i+1,j);emit(i,j+1);emit(i,j+1);emit(i+1,j);emit(i+1,j+1);}
  return vertices;
}
