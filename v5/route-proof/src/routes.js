// Local direction proof: the visible fire window travels along one long route.
// Acceptance: no chapter repeats the complete A arc; head AND tail advance,
// the opening source/tangent register to the real pouch, and fire clears copy.
export const clamp=(value,min=0,max=1)=>Math.min(max,Math.max(min,Number.isFinite(value)?value:min));
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,value)=>{const t=clamp((value-a)/(b-a));return t*t*(3-2*t);};
export const STOPS=Object.freeze([0,.25,.48,.72,.96]);
const rad=value=>value*Math.PI/180;
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
const seam={x:.864,y:.819};

/** Catmull-Rom sampling of an authored route. u stays monotonic/linear. */
export function sampleRoute(points,progress){
  if(!points?.length)return{x:0,y:0,z:0,width:0,u:0};
  if(points.length===1)return{...points[0]};
  const t=clamp(progress),index=t*(points.length-1),i=Math.min(points.length-2,Math.floor(index)),f=index-i;
  const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
  const cubic=key=>{
    const av=finite(a[key]),bv=finite(b[key]),cv=finite(c[key]),dv=finite(d[key]);
    if(key==='x'||key==='y'){
      const tangent=key==='x'?'dx':'dy',m0=finite(b[tangent],(cv-av)/2),m1=finite(c[tangent],(dv-bv)/2);
      return(2*f*f*f-3*f*f+1)*bv+(f*f*f-2*f*f+f)*m0+(-2*f*f*f+3*f*f)*cv+(f*f*f-f*f)*m1;
    }
    return .5*(2*bv+(-av+cv)*f+(2*av-5*bv+4*cv-dv)*f*f+(-av+3*bv-3*cv+dv)*f*f*f);
  };
  return{x:cubic('x'),y:cubic('y'),z:clamp(cubic('z'),-1,1),width:Math.max(0,cubic('width')),u:lerp(finite(b.u,i/(points.length-1)),finite(c.u,(i+1)/(points.length-1)),f)};
}

// Monotone C1 interpolation advances through stops without overshoot or rests.
function travel(times,values,p){
  let i=0;while(i<times.length-2&&p>times[i+1])i++;
  const span=times[i+1]-times[i],t=clamp((p-times[i])/span),t2=t*t,t3=t2*t;
  const secant=j=>(values[j+1]-values[j])/(times[j+1]-times[j]);
  const slope=j=>{
    if(j===0)return secant(0);
    if(j===times.length-1)return secant(j-1);
    const left=secant(j-1),right=secant(j);
    if(left*right<=0)return 0;
    const h0=times[j]-times[j-1],h1=times[j+1]-times[j],w0=2*h1+h0,w1=h1+2*h0;
    return(w0+w1)/(w0/left+w1/right);
  };
  return(2*t3-3*t2+1)*values[i]+(t3-2*t2+t)*span*slope(i)+(-2*t3+3*t2)*values[i+1]+(t3-t2)*span*slope(i+1);
}

function packagePose(p,w,h,phone){
  const times=[0,.065,.25,.48,.72,.96,1];
  // x/y are centre coordinates; height caps prevent a tall viewport widening
  // the approved 2:3 front into the copy column. Scoop/mix get the foreground.
  const rows=phone?[
    [.23,.68,.32,.86,-6],[.23,.68,.32,.86,-6],
    [.19,.71,.30,.82,-4],[.13,.77,.22,.63,-7],
    [.12,.80,.20,.58,-4],[.24,.70,.33,.86,3],[.24,.70,.33,.86,3],
  ]:[
    [.25,.49,.76,.48,-6],[.25,.49,.76,.48,-6],
    [.20,.57,.65,.50,-4],[.115,.64,.44,.42,-7],
    [.11,.68,.38,.38,-4],[.24,.53,.67,.52,3],[.24,.53,.67,.52,3],
  ];
  const value=key=>travel(times,rows.map(row=>row[key]),p);
  const height=Math.max(.01,Math.min(h*value(2),w*value(3),850));
  return{x:w*value(0),y:h*value(1),width:height/1.5,height,angle:rad(value(4)),opacity:1-smooth(.29,.38,p)+smooth(.80,.93,p)};
}

function sourcePoint(pack){
  const x=(seam.x-.5)*pack.width,y=(seam.y-.5)*pack.height,c=Math.cos(pack.angle),s=Math.sin(pack.angle);
  return{x:pack.x+x*c-y*s,y:pack.y+x*s+y*c};
}

function authoredRoute(pack,w,h,phone){
  const source=sourcePoint(pack),tangent=rad(35)+pack.angle;
  const base=Math.min(phone?clamp(w*.13,40,65):clamp(w*.072,55,108),w*.16,h*.16);
  const lead=Math.min(w*(phone?.075:.073),h*.13);
  // Each consecutive stretch has a different job. The moving window leaves
  // the rising arc behind, crosses the low bracket, takes the diagonal bridge,
  // then finishes on the short return. These are NOT five overlaid stamps.
  const positions=phone?[
    [0,0,.13,-1],[0,0,.62,-1],
    [.68,.84,1.10,-.8],[.84,.78,1.20,.9],[.85,.64,1.00,-.6],
    [.63,.54,.58,-.75],[.43,.57,.42,-.9],[.28,.67,.62,-1],
    [.20,.82,.65,-1],[.32,.85,.60,-1],[.54,.85,.78,-1],
    [.76,.83,.64,-1],[.87,.79,.34,-1],[.68,.75,.50,-1],
    [.35,.84,.50,-1],[.23,.86,.60,-1],[.41,.77,1.00,-1],
    [.61,.67,1.04,-1],[.80,.56,.80,-1],[.84,.53,.45,-1],
    [.73,.56,.50,-1],[.77,.66,.60,-1],[.75,.85,.50,-1],
    [0,0,.20,-1],
  ]:[
    [0,0,.13,-1],[0,0,.62,-1],
    [.54,.82,1.10,-.8],[.565,.69,1.22,.9],[.55,.48,1.00,-.6],
    [.45,.28,.60,-.75],[.34,.32,.43,-.9],[.27,.48,.65,-1],
    [.23,.72,.70,-1],[.31,.80,.62,-1],[.43,.82,.80,-1],
    [.55,.79,.66,-1],[.57,.73,.35,-1],[.48,.70,.52,-1],
    [.31,.80,.52,-1],[.25,.83,.70,-1],[.36,.71,1.12,-1],
    [.45,.56,1.10,-1],[.54,.40,.85,-1],[.55,.28,.50,-1],
    [.49,.31,.52,-1],[.49,.49,.62,-1],[.47,.72,.50,-1],
    [0,0,.20,-1],
  ];
  const points=positions.map(([x,y,width,z],i)=>({x:x*w,y:y*h,z,width:width*base,u:i/(positions.length-1)}));
  const dx=Math.cos(tangent)*lead,dy=Math.sin(tangent)*lead;
  points[0]={...points[0],...source,dx,dy};
  points[1]={...points[1],x:source.x+dx,y:source.y+dy,dx,dy};
  // On short/narrow desktop canvases the pouch occupies more of the art
  // column. Keep the return's outside bend beyond its right silhouette.
  if(!phone)points[22].x=Math.max(points[22].x,source.x+w*.17);
  // The final return registers to the reappearing closing pouch. Earlier
  // sections of the route are out of the visible window by then.
  points[points.length-1]={...points.at(-1),...source};
  return{points,base};
}

function fitPoint(point,w,h,phone){
  // Bound the COMPLETE cross-section, not just its centreline. The width is
  // allowed to diminish on tiny invalid test canvases instead of overflowing.
  const left=phone?.055:.035,right=phone?.95:.625,top=phone?.52:.19,bottom=phone?.92:.91;
  const width=Math.min(point.width,w*(right-left)*.8,h*(bottom-top)*.8),half=width/2;
  return{...point,width,x:clamp(point.x,w*left+half,w*right-half),y:clamp(point.y,h*top+half,h*bottom-half)};
}

function visibleWindow(points,tail,head,w,h,phone,{source=false}={}){
  const span=Math.max(0,head-tail);if(span<.000001)return[];
  // At most ~16px spacing even on the proof's largest desktop. Sampling is
  // scroll deterministic; animation time never changes the authored positions.
  let length=0,last=sampleRoute(points,tail);
  for(let i=1;i<=80;i++){const next=sampleRoute(points,lerp(tail,head,i/80));length+=Math.hypot(next.x-last.x,next.y-last.y);last=next;}
  const count=Math.max(8,Math.min(880,Math.ceil(length/7)));
  return Array.from({length:count+1},(_,i)=>{
    const t=i/count,point=sampleRoute(points,lerp(tail,head,t));
    const trailing=source&&tail<.000001?1:smooth(0,.16,t),leading=1-smooth(.80,1,t);
    return fitPoint({...point,width:point.width*trailing*leading},w,h,phone);
  });
}

export function routeState(progress,width,height){
  const p=clamp(progress),w=Math.max(1,finite(width,1)),h=Math.max(1,finite(height,1)),phone=w<700&&!(w>=600&&h<640);
  const pack=packagePose(p,w,h,phone),{points,base}=authoredRoute(pack,w,h,phone);
  const head=travel([0,.06,.25,.48,.72,.96,1],[0,.085,5.45/23,12.1/23,19/23,.99,1],p);
  const tail=travel([0,.20,.25,.48,.72,.96,1],[0,0,0,8.25/23,14.4/23,21.3/23,22/23],p);
  const reveals=[smooth(.12,.23,p),smooth(.34,.45,p),smooth(.58,.69,p),smooth(.82,.93,p)];
  const panels=[1-reveals[0],reveals[0]*(1-reveals[1]),reveals[1]*(1-reveals[2]),reveals[2]*(1-reveals[3]),reveals[3]];
  const chapter=panels.indexOf(Math.max(...panels));
  const routes=[{id:'travel',kind:'main',points:visibleWindow(points,tail,head,w,h,phone,{source:true}),opacity:smooth(.012,.065,p)}];
  // A secondary tapered fork shares the mix bridge's branch point. Its front
  // crossing occurs beside the glass silhouette, never across the drink.
  const forkPositions=phone?[[.61,.67,-1],[.73,.69,-.8],[.83,.74,.7],[.89,.80,1]]:[[.45,.56,-1],[.51,.55,-.8],[.56,.60,.7],[.58,.65,1]];
  const forkPoints=forkPositions.map(([x,y,z],i)=>({x:x*w,y:y*h,z,width:base*[.48,.48,.31,.04][i],u:17/23+i*.035}));
  const forkHead=smooth(17/23-.015,17/23+.075,head),forkTail=smooth(.745,.85,p);
  const forkOpacity=smooth(.63,.68,p)*(1-smooth(.80,.86,p));
  if(forkOpacity>.00001&&forkHead>forkTail+.00001)routes.push({id:'mix-side-fork',kind:'fork',points:visibleWindow(forkPoints,forkTail,forkHead,w,h,phone),opacity:forkOpacity});
  // Fields can crossfade while copy takes a clean breath between chapters.
  // Independent actor gates let fire travel before the next subject arrives.
  const copyOpacities=[
    1-smooth(.09,.16,p),
    smooth(.18,.23,p)*(1-smooth(.325,.375,p)),
    smooth(.435,.475,p)*(1-smooth(.56,.59,p)),
    smooth(.64,.69,p)*(1-smooth(.805,.85,p)),
    smooth(.885,.93,p),
  ];
  return{p,phone,chapter,pack,routes,panels,copyOpacities,
    actor:{chocolate:smooth(.14,.23,p)*(1-smooth(.315,.37,p)),scoop:smooth(.39,.455,p)*(1-smooth(.56,.61,p)),mix:smooth(.635,.70,p)*(1-smooth(.80,.875,p))},
    field:{flavour:reveals[0],scoop:reveals[1],mix:reveals[2],closing:reveals[3]},
  };
}
