import { ART, tailOffset, artPoint } from './motion.js';

// Render the complete approved A image in its original coordinates. Only its
// thin incoming tail is bent to meet the printed package sweep. The broad core
// is one uniformly scaled image, never a texture squeezed into a route strip.
export function createArtwork(canvas,onReady,onError){
  const ctx=canvas.getContext('2d',{alpha:true}),cache=document.createElement('canvas');
  const base=cache.getContext('2d',{alpha:true});
  if(!ctx||!base)return null;
  const image=new Image();image.decoding='async';
  let ready=false,disposed=false,lastKey='',dpr=1,builds=0;
  image.onload=()=>{if(disposed)return;ready=true;canvas.dataset.artwork='original-a-ready';onReady?.();};
  image.onerror=()=>{if(!disposed)onError?.();};
  image.src=new URL('../assets/fiery-slipstream.png',import.meta.url).href;
  const rotateBack=(point,angle)=>({x:point.x*Math.cos(angle)+point.y*Math.sin(angle),y:-point.x*Math.sin(angle)+point.y*Math.cos(angle)});
  function reveal(s){
    if(s.reach>=.9999)return;
    const w=s.art.width,h=s.art.height,cx=(.52-ART.anchor.x)*w,cy=(.48-ART.anchor.y)*h;
    const point=rotateBack({x:s.tip.x-s.origin.x,y:s.tip.y-s.origin.y},s.art.angle);
    let end=Math.atan2(point.y-cy,point.x-cx);
    // The open C unfolds from its incoming lower-left tail to its forked tip.
    end=Math.min(2.68,end);
    const radius=Math.hypot(w,h)*2;
    base.beginPath();base.moveTo(cx,cy);base.arc(cx,cy,radius,2.68,end,true);
    for(let i=1;i<=64;i++){const r=radius*(1-i/64),edge=end+(Math.sin(r*.054+s.reach*13)*.028+Math.sin(r*.093+1.7)*.012)*Math.min(1,r/70);base.lineTo(cx+Math.cos(edge)*r,cy+Math.sin(edge)*r);}
    base.closePath();base.clip();
  }
  function rebuild(s,w,h){
    const pxW=Math.round(w*dpr),pxH=Math.round(h*dpr);
    if(cache.width!==pxW||cache.height!==pxH){cache.width=pxW;cache.height=pxH;canvas.width=pxW;canvas.height=pxH;}
    base.setTransform(dpr,0,0,dpr,0,0);base.clearRect(0,0,w,h);
    if(s.reach<.0001){builds++;return;}
    base.save();base.translate(s.origin.x,s.origin.y);base.rotate(s.art.angle);reveal(s);
    const aw=s.art.width,ah=s.art.height,ax=ART.anchor.x,ay=ART.anchor.y;
    // Short affine columns preserve the image's full vertical dimension. Their
    // shear merely curves the narrow connector; u>=.28 is copied untouched.
    const columns=48,tail=.28;
    for(let i=0;i<columns;i++){
      const u=i/columns*tail,v=(i+1)/columns*tail,x=(u-ax)*aw,dw=(v-u)*aw;
      const a=tailOffset(u,s),b=tailOffset(v,s),slope=(b-a)/dw;
      base.save();base.transform(1,slope,0,1,0,a-slope*x);
      base.drawImage(image,u*image.width,0,(v-u)*image.width,image.height,x,-ay*ah,dw+.55,ah);base.restore();
    }
    base.drawImage(image,tail*image.width,0,(1-tail)*image.width,image.height,(tail-ax)*aw,-ay*ah,(1-tail)*aw,ah);
    if(s.reach<.9999&&typeof base.createConicGradient==='function'){
      const cx=(.52-ax)*aw,cy=(.48-ay)*ah,point=rotateBack({x:s.tip.x-s.origin.x,y:s.tip.y-s.origin.y},s.art.angle),angle=Math.atan2(point.y-cy,point.x-cx);
      const edge=base.createConicGradient(angle,cx,cy);edge.addColorStop(0,'#ffffff00');edge.addColorStop(.008,'#fff');edge.addColorStop(1,'#fff');
      base.globalCompositeOperation='destination-in';base.fillStyle=edge;base.fillRect(-ax*aw-100,-ay*ah-100,aw+200,ah+200);base.globalCompositeOperation='source-over';
    }
    base.restore();builds++;canvas.dataset.baseBuilds=String(builds);
  }
  function clearOfCopy(x,y,areas){return !areas.some(r=>x>r.left-8&&x<r.right+8&&y>r.top-8&&y<r.bottom+8);}
  return{
    render(s,w,h,time=0,areas=[]){
      if(!ready||disposed)return false;
      const nextDpr=Math.min(devicePixelRatio||1,s.phone?1.15:1.35,Math.sqrt(3_000_000/(w*h)));
      const key=[s.p,w,h,nextDpr].join(',');
      if(key!==lastKey){dpr=nextDpr;rebuild(s,w,h);lastKey=key;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.drawImage(cache,0,0,cache.width,cache.height,0,0,w,h);
      if(s.reach<.12)return true;
      // A faint, locally clipped fringe echo gives the outer filaments a tiny
      // flutter. The dense structural core and its main silhouette stay put.
      if(s.reach>.83){
        ctx.save();ctx.translate(s.origin.x,s.origin.y);ctx.rotate(s.art.angle);
        const aw=s.art.width,ah=s.art.height,x0=-ART.anchor.x*aw,y0=-ART.anchor.y*ah;
        ctx.beginPath();ctx.ellipse(x0+aw*.76,y0+ah*.19,aw*.12,ah*.13,-.6,0,Math.PI*2);ctx.clip();
        ctx.globalAlpha=.15;ctx.drawImage(image,x0+Math.sin(time*3.7)*aw*.0035,y0+Math.sin(time*4.9+1.7)*ah*.003,aw,ah);ctx.restore();
      }
      const count=s.reach<.86?2:s.phone?3:5;
      for(let i=0;i<count;i++){
        const age=(time*(.32+i*.047)+i*.237)%1,fade=Math.sin(Math.PI*age);
        const root=s.reach<.86?s.tip:artPoint({x:.70+i*.037,y:.15+i*.032},s);
        const spread=s.phone?17:31,x=root.x+(age*spread+Math.sin(i*4.1)*6),y=root.y-age*(s.phone?21:34);
        if(!clearOfCopy(x,y,areas)||x<7||x>w-7||y<85||y>h-75)continue;
        ctx.save();ctx.globalAlpha=fade*.58;ctx.strokeStyle=i%2?'#e50914':'#a7040b';ctx.lineWidth=.8;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2.5+fade*2,y-1.5);ctx.stroke();ctx.restore();
      }
      return true;
    },
    invalidate(){lastKey='';},
    dispose(){if(disposed)return;disposed=true;image.onload=null;image.onerror=null;cache.width=1;cache.height=1;ctx.clearRect(0,0,canvas.width,canvas.height);},
  };
}
