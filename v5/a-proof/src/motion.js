export const clamp=(value,min=0,max=1)=>Math.min(max,Math.max(min,Number.isFinite(value)?value:min));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,value)=>{const t=clamp((value-a)/(b-a));return t*t*(3-2*t);};
const radians=degrees=>degrees*Math.PI/180;
export const SEAM=Object.freeze({x:.864,y:.819,tangent:radians(35)});
export const ART=Object.freeze({
  anchor:Object.freeze({x:.075,y:.91}),baseTangent:radians(-14),ratio:1536/1024,
  path:Object.freeze([[.075,.91],[.32,.84],[.63,.80],[.86,.67],[.90,.46],[.80,.28],[.68,.12]].map(([x,y])=>Object.freeze({x,y}))),
});

export function transformPoint(point,pack){
  const x=(point.x-.5)*pack.width,y=(point.y-.5)*pack.height,c=Math.cos(pack.angle),s=Math.sin(pack.angle);
  return {x:pack.x+x*c-y*s,y:pack.y+x*s+y*c};
}

// Only the thin incoming tail receives a bend. The selected artwork's broad
// core, open arc and forked ends retain their original uniform image scale.
export function tailOffset(u,state){
  const x=clamp(u),falloff=1-smooth(.09,.28,x);
  if(falloff===0)return 0;
  const relativeTangent=state.tangent-state.art.angle;
  const slopeDelta=Math.tan(relativeTangent)-Math.tan(ART.baseTangent);
  return slopeDelta*state.art.width*(x-ART.anchor.x)*falloff;
}

export function artPoint(point,state){
  const x=(point.x-ART.anchor.x)*state.art.width;
  const y=(point.y-ART.anchor.y)*state.art.height+tailOffset(point.x,state);
  const c=Math.cos(state.art.angle),s=Math.sin(state.art.angle);
  return {x:state.origin.x+x*c-y*s,y:state.origin.y+x*s+y*c};
}

function samplePath(t){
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
  }:{
    opening:[.78,.48,.28,.49,-6,.64,.86,-2],
    flavour:[.66,.50,.21,.59,-3,.58,.84,0],
    scoop:[.65,.48,.22,.51,-3,.37,.70,-3],
  };
  const [heightScale,cap,x,y,angle,artWidth,artHeight,artAngle]=settings[name];
  const packHeight=Math.min(h*heightScale,w*cap,850),artSize=Math.min(w*artWidth,h*artHeight,1400);
  return{pack:{x:w*x,y:h*y,width:packHeight/1.5,height:packHeight,angle:radians(angle)},art:{width:artSize,height:artSize/ART.ratio,angle:radians(artAngle)}};
}

function blendPose(a,b,t){
  return{
    pack:Object.fromEntries(['x','y','width','height','angle'].map(key=>[key,lerp(a.pack[key],b.pack[key],t)])),
    art:Object.fromEntries(['width','height','angle'].map(key=>[key,lerp(a.art[key],b.art[key],t)])),
  };
}

export function motionState(progress,width,height){
  const p=clamp(progress),w=Math.max(1,Number.isFinite(width)?width:1),h=Math.max(1,Number.isFinite(height)?height:1),phone=w<700;
  const opening=pose('opening',w,h,phone),flavour=pose('flavour',w,h,phone),scoop=pose('scoop',w,h,phone);
  const composition=p<=.57?blendPose(opening,flavour,smooth(.04,.45,p)):blendPose(flavour,scoop,smooth(.57,.88,p));
  const origin=transformPoint(SEAM,composition.pack),tangent=SEAM.tangent+composition.pack.angle,reach=smooth(.06,.45,p);
  // Preserve A's complete canvas on a phone instead of cropping away its
  // outer fork. The scale changes uniformly; no part of the core is squeezed.
  if(phone){const fit=Math.max(1,(w*.97-origin.x)/.94),size=Math.min(composition.art.width,fit);composition.art.width=size;composition.art.height=size/ART.ratio;}
  const state={p,phone,...composition,origin,tangent,reach,reveals:[smooth(.27,.47,p),smooth(.64,.88,p)],chapter:p<.37?0:p<.76?1:2};
  return{...state,tip:artPoint(samplePath(reach),state)};
}
