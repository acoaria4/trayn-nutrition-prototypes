export const clamp=(value,min=0,max=1)=>Math.min(max,Math.max(min,Number.isFinite(value)?value:min));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,value)=>{const t=clamp((value-a)/(b-a));return t*t*(3-2*t);};
const radians=degrees=>degrees*Math.PI/180;
const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
const dimensions=(w,h)=>[Math.max(1,finite(w,1)),Math.max(1,finite(h,1))];

export const SEAM=Object.freeze({x:.864,y:.819,tangent:radians(35)});
export const ART=Object.freeze({
  anchor:Object.freeze({x:.075,y:.91}),baseTangent:radians(-14),ratio:1536/1024,
  path:Object.freeze([[.075,.91],[.32,.84],[.63,.80],[.86,.67],[.90,.46],[.80,.28],[.68,.12]].map(([x,y])=>Object.freeze({x,y}))),
});

export function transformPoint(point,pack){
  const x=(point.x-.5)*pack.width,y=(point.y-.5)*pack.height,c=Math.cos(pack.angle),s=Math.sin(pack.angle);
  return{x:pack.x+x*c-y*s,y:pack.y+x*s+y*c};
}

// Keep the proof's exact A-image model. Only its narrow incoming tail bends;
// the broad core and forks remain an undeformed, uniformly scaled image.
export function tailOffset(u,state){
  const x=clamp(u),falloff=1-smooth(.09,.28,x);
  if(falloff===0)return 0;
  const slopeDelta=Math.tan(state.tangent-state.art.angle)-Math.tan(ART.baseTangent);
  return slopeDelta*state.art.width*(x-ART.anchor.x)*falloff;
}

export function artPoint(point,state){
  const x=(point.x-ART.anchor.x)*state.art.width;
  const y=(point.y-ART.anchor.y)*state.art.height+tailOffset(point.x,state);
  const c=Math.cos(state.art.angle),s=Math.sin(state.art.angle);
  return{x:state.origin.x+x*c-y*s,y:state.origin.y+x*s+y*c};
}

export function samplePath(t){
  const points=ART.path,k=clamp(t)*(points.length-1),i=Math.min(points.length-2,Math.floor(k)),f=k-i;
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const cubic=key=>.5*(2*b[key]+(-a[key]+c[key])*f+(2*a[key]-5*b[key]+4*c[key]-d[key])*f*f+(-a[key]+3*b[key]-3*c[key]+d[key])*f*f*f);
  return{x:cubic('x'),y:cubic('y')};
}

function pose(name,w,h,phone){
  const settings=phone?{
    opening:[.36,.82,.32,.66,-6,.90,.68,-2],
    flavour:[.32,.74,.26,.69,-3,.90,.68,0],
    scoop:[.29,.70,.24,.72,-3,.70,.54,-3],
    mix:[.24,.62,.26,.77,-4,.90,.60,-1],
    down:[.25,.62,.26,1.35,-3,.65,.52,-2],
    edge:[.25,.62,1.40,1.35,-3,.65,.52,-2],
  }:{
    opening:[.78,.48,.28,.49,-6,.64,.86,-2],
    flavour:[.66,.50,.21,.59,-3,.58,.84,0],
    scoop:[.65,.48,.22,.51,-3,.37,.70,-3],
    mix:[.49,.48,.21,.63,-4,.48,.74,-1],
    down:[.35,.48,.21,1.35,-3,.35,.58,-2],
    edge:[.35,.48,1.30,1.35,-3,.35,.58,-2],
  };
  const [heightScale,cap,x,y,angle,artWidth,artHeight,artAngle]=settings[name];
  const packHeight=Math.min(h*heightScale,w*cap,850),pack={x:w*x,y:h*y,width:packHeight/1.5,height:packHeight,angle:radians(angle)};
  let artSize=Math.min(w*artWidth,h*artHeight,1400);
  if(!phone&&name==='mix'){
    // Preserve A's full silhouette and seam while reserving an actual gutter
    // before preparation copy. A tall tablet otherwise makes the arc too wide.
    const origin=transformPoint(SEAM,pack),gutter=w*(w<1000?.61:.64);
    artSize=Math.min(artSize,Math.max(1,(gutter-origin.x)/.94));
  }
  return{pack,art:{width:artSize,height:artSize/ART.ratio,angle:radians(artAngle)}};
}

function blendPose(a,b,t){
  return{
    pack:Object.fromEntries(['x','y','width','height','angle'].map(key=>[key,lerp(a.pack[key],b.pack[key],t)])),
    art:Object.fromEntries(['width','height','angle'].map(key=>[key,lerp(a.art[key],b.art[key],t)])),
  };
}

function cameraPose(spec,w,h){
  const[heightScale,cap,x,y,angle,artWidth,artHeight,artAngle]=spec;
  const packHeight=Math.min(h*heightScale,w*cap,850),width=Math.min(w*artWidth,h*artHeight,1400);
  return{pack:{x:w*x,y:h*y,width:packHeight/1.5,height:packHeight,angle:radians(angle)},art:{width,height:width/ART.ratio,angle:radians(artAngle)}};
}

function postRevealPose(p,w,h,phone){
  const times=[.255,.37,.50,.71,.94,1];
  const specs=phone?[
    [.35,.87,.23,.695,-3.5,.90,.68,-1],
    [.38,.95,.20,.725,-2,.86,.65,-3],
    [.25,.67,.22,.76,-4,.90,.60,-1],
    [.32,.78,.23,.72,3,.82,.60,-2],
    [.33,.80,.225,.715,3.4,.84,.61,-1.7],
  ]:[
    [.70,.57,.195,.575,-3.5,.55,.82,-1],
    [.78,.68,.13,.56,-2,.46,.82,-3],
    [.49,.48,.19,.63,-4,.48,.74,-1],
    [.67,.52,.20,.53,3,.43,.77,-2],
    [.69,.54,.195,.525,3.4,.44,.78,-1.7],
  ];
  const nodes=[pose('flavour',w,h,phone),...specs.map(spec=>cameraPose(spec,w,h))];
  let index=0;while(index<times.length-2&&p>times[index+1])index++;
  const span=times[index+1]-times[index],t=clamp((p-times[index])/span),t2=t*t,t3=t2*t;
  function sample(group,key){
    const value=i=>nodes[i][group][key];
    // Match the approved reveal's stationary endpoint once, then use shared
    // nonzero interior tangents. There are no repeated post-reveal pose holds.
    const slope=i=>i===0?0:i===times.length-1?(value(i)-value(i-1))/(times[i]-times[i-1]):(value(i+1)-value(i-1))/(times[i+1]-times[i-1]);
    return(2*t3-3*t2+1)*value(index)+(t3-2*t2+t)*span*slope(index)+(-2*t3+3*t2)*value(index+1)+(t3-t2)*span*slope(index+1);
  }
  return{pack:Object.fromEntries(['x','y','width','height','angle'].map(key=>[key,sample('pack',key)])),art:Object.fromEntries(['width','height','angle'].map(key=>[key,sample('art',key)]))};
}

// A C1 minimum avoids the hard velocity corner of an abrupt size clamp while
// always staying at or below the available copy/viewport space.
function softMinimum(a,b,radius){
  const k=Math.max(.0001,radius),blend=Math.max(k-Math.abs(a-b),0)/k;
  return Math.max(.001,Math.min(a,b)-blend*blend*k*.25);
}

function attach(state,w,h){
  const origin=transformPoint(SEAM,state.pack),tangent=SEAM.tangent+state.pack.angle;
  const art={...state.art};
  if(state.phone){
    // Match the proof's full-arc phone fit while visible. As the whole pack
    // exits below/right, release that fit smoothly rather than shrinking A
    // into a narrow strip at the viewport boundary.
    const available=Math.max(1,(w*.97-origin.x)/.94),legacy=Math.min(art.width,available);
    const fitted=lerp(legacy,softMinimum(art.width,available,Math.min(16,w*.03)),smooth(.255,.31,state.p));
    const visible=1-smooth(w*.80,w*1.10,origin.x);
    art.width=lerp(art.width,fitted,visible);art.height=art.width/ART.ratio;
  }else if(state.p>.255&&state.readerAmount===undefined&&state.closeAmount===undefined){
    // Leave the original reveal exactly intact. Before scoop copy arrives,
    // bring the intact arc into the open visual column with uniform scaling.
    const gutter=lerp(w*.96,w*(w<1000?.61:.64),smooth(.28,.40,state.p));
    const available=Math.max(1,(gutter-origin.x)/.94);
    art.width=softMinimum(art.width,available,16);art.height=art.width/ART.ratio;
  }
  const result={...state,art,origin,tangent};
  return{...result,tip:artPoint(samplePath(result.reach),result)};
}

export function journeyState(progress,width,height){
  const [w,h]=dimensions(width,height),p=clamp(progress),phone=w<700&&!(w>=600&&h<640);
  const composition=p<=.255?blendPose(pose('opening',w,h,phone),pose('flavour',w,h,phone),smooth(0,.25,p)):postRevealPose(p,w,h,phone);
  return attach({p,phone,...composition,reach:p<=.93?smooth(.018,.255,p):lerp(1,.18,smooth(.93,1,p)),fireOpacity:smooth(.01,.05,p),phase:p*54,
    reveals:[smooth(.09,.27,p),smooth(.35,.48,p),smooth(.56,.69,p),smooth(.78,.91,p)],
    copyOpacities:[smooth(.19,.28,p)*(1-smooth(.33,.42,p)),smooth(.42,.50,p)*(1-smooth(.55,.63,p)),smooth(.63,.71,p)*(1-smooth(.77,.85,p)),smooth(.85,.94,p)],
    openingOpacity:1-smooth(.10,.20,p),chapter:p<.18?-1:p<.415?0:p<.625?1:p<.845?2:3,
    flavourDepth:smooth(.255,.40,p),scoopProgress:clamp((p-.35)/.21),mixProgress:clamp((p-.56)/.22),closingReturn:smooth(.88,1,p),cameraNear:smooth(.33,.50,p)*(1-smooth(.50,.71,p)),energy:smooth(.255,.34,p)*(1-.25*smooth(.96,1,p)),packOpacity:1,
  },w,h);
}

export const motionState=journeyState;

export function readerState(progress,width,height){
  const [w,h]=dimensions(width,height),amount=Math.max(0,finite(progress,0)),base=journeyState(1,w,h);
  if(amount===0)return base;
  const t=smooth(0,1,amount),quiet={...base.pack,x:w+base.pack.width*.6+32,y:h*.5};
  const pack=Object.fromEntries(['x','y','width','height','angle'].map(key=>[key,lerp(base.pack[key],quiet[key],t)]));
  return attach({...base,pack,art:{...base.art},readerAmount:t,fireOpacity:1-smooth(.12,.72,amount),phase:base.phase+Math.min(1,amount)*9},w,h);
}

export function closingState(base,progress,targetPack,width,height){
  const [w,h]=dimensions(width,height),amount=clamp(progress);
  if(amount===0)return base;
  const target={
    x:finite(targetPack?.x,w*.24),y:finite(targetPack?.y,h*.55),
    width:Math.max(1,finite(targetPack?.width,base.pack.width)),height:Math.max(1,finite(targetPack?.height,base.pack.height)),angle:finite(targetPack?.angle,radians(4)),
  };
  const t=smooth(0,1,amount),pack=amount===1?target:Object.fromEntries(['x','y','width','height','angle'].map(key=>[key,lerp(base.pack[key],target[key],t)]));
  const artWidth=Math.min(w*(base.phone?.78:.38),h*(base.phone?.58:.74),target.height*1.3);
  const desired={width:artWidth,height:artWidth/ART.ratio,angle:radians(-2)};
  const art=Object.fromEntries(['width','height','angle'].map(key=>[key,lerp(base.art[key],desired[key],t)]));
  return attach({...base,pack,art,closeAmount:amount,fireOpacity:lerp(finite(base.fireOpacity,1),1,smooth(.04,.60,amount)),phase:base.phase+amount*9},w,h);
}

// Smooth the single global scroll-y scalar, not individual layers or phases.
// Response is time-based; all geometry is still a pure function of the settled
// scroll position. A small pixel remainder snaps exactly, so RAF can stop.
export function advanceProgress(current,target,dtMs,{responseMs=85,snap=.1}={}){
  const destination=finite(target,0),from=finite(current,destination),dt=Math.max(0,finite(dtMs,0));
  if(dt===0)return from;
  if(Math.abs(destination-from)<=Math.max(0,finite(snap,.1)))return destination;
  const response=Math.max(1,finite(responseMs,85)),next=from+(destination-from)*-Math.expm1(-dt/response);
  return Math.abs(destination-next)<=Math.max(0,finite(snap,.1))?destination:next;
}
