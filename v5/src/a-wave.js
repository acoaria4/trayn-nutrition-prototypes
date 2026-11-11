import { clamp, lerp, smooth } from './a-journey-motion.js';

// Complementary masks share the same boundary. The leading lobe follows A's
// travelling tip; all geometry uses the same smoothed native-scroll position.
export function wave(amount,fromRight,tip,w,h){
  const empty=fromRight?'inset(0 0 0 100%)':'inset(0 100% 0 0)';
  const opposite=fromRight?'inset(0 100% 0 0)':'inset(0 0 0 100%)';
  if(amount<=0)return {incoming:empty,outgoing:'inset(0)'};
  if(amount>=1)return {incoming:'inset(0)',outgoing:opposite};
  const entrance=fromRight?w+80:-80,exit=fromRight?-80:w+80,x=lerp(entrance,exit,amount),bend=Math.sin(amount*Math.PI),points=[];
  let nose=lerp(entrance,tip.x+(fromRight?-25:25),smooth(0,.13,amount));nose=lerp(nose,exit,smooth(.13,1,amount));
  for(let i=0;i<=8;i++){const y=i/8*h,lobe=Math.exp(-(((y-tip.y)/(h*.30))**2));points.push({x:lerp(x,nose,lobe)+Math.sin(i*.81+.9)*w*.024*bend,y});}
  function path(side){
    const d=[`M${side},0 L${points[0].x.toFixed(2)},0`];
    for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],e=points[Math.min(points.length-1,i+2)];d.push(`C${(b.x+(c.x-a.x)/6).toFixed(2)},${(b.y+(c.y-a.y)/6).toFixed(2)} ${(c.x-(e.x-b.x)/6).toFixed(2)},${(c.y-(e.y-b.y)/6).toFixed(2)} ${c.x.toFixed(2)},${c.y.toFixed(2)}`);}
    return `path('${d.join(' ')} L${side},${h} Z')`;
  }
  if(!CSS.supports('clip-path',"path('M0 0 L1 0 L1 1 Z')")){const cut=clamp(x/w)*100;return fromRight?{incoming:`inset(0 0 0 ${cut}%)`,outgoing:`inset(0 ${100-cut}% 0 0)`}:{incoming:`inset(0 ${100-cut}% 0 0)`,outgoing:`inset(0 0 0 ${cut}%)`};}
  return fromRight?{incoming:path(w),outgoing:path(0)}:{incoming:path(0),outgoing:path(w)};
}
