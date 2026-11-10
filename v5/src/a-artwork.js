import { ART, tailOffset, artPoint } from './a-journey-motion.js';
import { createFireMaterial } from './a-fire-material.js';

// A's full image supplies an articulated source-coordinate fire mesh. The
// incoming connector stays pinned to the pack; the original PNG is retained.
export function createArtwork(canvas,onReady,onError){
  const ctx=canvas.getContext('2d',{alpha:true}),tail=document.createElement('canvas'),tc=tail.getContext('2d',{alpha:true});
  if(!ctx||!tc)return null;
  const image=new Image();image.decoding='async';
  let ready=false,disposed=false,tailKey='',tailBuilds=0,dpr=1,tailTop=0;
  const material=createFireMaterial(()=>{if(!disposed){canvas.dataset.fireMotion='living-a';onReady?.();}},()=>{canvas.dataset.fireMotion='source-fallback';});
  if(!material)canvas.dataset.fireMotion='source-fallback';
  const nativeWidth=1536,nativeHeight=1024,cut=.28,pad=4;
  const fragment=document.createElement('canvas'),fc=fragment.getContext('2d',{alpha:true});let fragmentReady=false;
  function prepareFragment(){
    if(fragmentReady||!fc)return;
    const sw=image.width*.22,sh=image.height*.25;fragment.width=256;fragment.height=Math.round(256*sh/sw);
    fc.clearRect(0,0,fragment.width,fragment.height);fc.drawImage(image,image.width*.62,image.height*.04,sw,sh,0,0,fragment.width,fragment.height);
    if(typeof fc.createLinearGradient==='function'){
      const fade=fc.createLinearGradient(0,0,0,fragment.height);fade.addColorStop(0,'#ffffff00');fade.addColorStop(.10,'#fff');fade.addColorStop(.68,'#fff');fade.addColorStop(1,'#ffffff00');
      fc.globalCompositeOperation='destination-in';fc.fillStyle=fade;fc.fillRect(0,0,fragment.width,fragment.height);fc.globalCompositeOperation='source-over';
    }
    fragmentReady=true;
  }
  image.onload=()=>{if(disposed)return;ready=true;canvas.dataset.artwork='original-a-ready';onReady?.();};
  image.onerror=()=>{if(!disposed)onError?.();};
  image.src=new URL('../assets/fiery-slipstream.png',import.meta.url).href;
  const rotateBack=(p,a)=>({x:p.x*Math.cos(a)+p.y*Math.sin(a),y:-p.x*Math.sin(a)+p.y*Math.cos(a)});
  function prepareTail(s){
    const key=(s.tangent-s.art.angle).toFixed(5);
    if(key===tailKey)return;
    const unit={...s,art:{...s.art,width:nativeWidth,height:nativeHeight}};
    const offsets=Array.from({length:49},(_,i)=>tailOffset(i/48*cut,unit));
    tailTop=Math.floor(Math.min(0,...offsets))-pad;
    const bottom=Math.ceil(Math.max(0,...offsets))+nativeHeight+pad;
    tail.width=Math.ceil(cut*nativeWidth)+pad*2;tail.height=bottom-tailTop;
    tc.setTransform(1,0,0,1,0,0);tc.clearRect(0,0,tail.width,tail.height);
    for(let i=0;i<48;i++){
      const u=i/48*cut,v=(i+1)/48*cut,x=u*nativeWidth,dw=(v-u)*nativeWidth,a=offsets[i],b=offsets[i+1],slope=(b-a)/dw;
      tc.save();tc.transform(1,slope,0,1,pad,a-tailTop-slope*x);
      tc.drawImage(image,u*image.width,0,(v-u)*image.width,image.height,x,0,dw+.45,nativeHeight);tc.restore();
    }
    tailKey=key;canvas.dataset.tailBuilds=String(++tailBuilds);
  }
  function reveal(s){
    if(s.reach>=.9999)return;
    const w=s.art.width,h=s.art.height,cx=(.52-ART.anchor.x)*w,cy=(.48-ART.anchor.y)*h,p=rotateBack({x:s.tip.x-s.origin.x,y:s.tip.y-s.origin.y},s.art.angle);
    const end=Math.min(2.68,Math.atan2(p.y-cy,p.x-cx)),radius=Math.hypot(w,h)*2;
    ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,radius,2.68,end,true);
    for(let i=1;i<=64;i++){const r=radius*(1-i/64),edge=end+(Math.sin(r*.054)*.028+Math.sin(r*.093+1.7)*.012)*Math.min(1,r/70);ctx.lineTo(cx+Math.cos(edge)*r,cy+Math.sin(edge)*r);}
    ctx.closePath();ctx.clip();
  }
  function clearOfCopy(x,y,areas,margin=8){return !areas.some(r=>x>r.left-margin&&x<r.right+margin&&y>r.top-margin&&y<r.bottom+margin);}
  return {
    render(s,w,h,time=0,areas=[]){
      if(!ready||disposed)return false;
      dpr=Math.min(devicePixelRatio||1,s.phone?1.15:1.35,Math.sqrt(3_000_000/(w*h)));
      const pw=Math.round(w*dpr),ph=Math.round(h*dpr);
      if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const opacity=s.fireOpacity??1;if(s.reach<.0001||opacity<.001)return true;
      prepareTail(s);
      const aw=s.art.width,ah=s.art.height,ax=ART.anchor.x,ay=ART.anchor.y,scale=aw/nativeWidth;
      const rendered=material?.render(time,aw,ah,s.energy??1,s.phone,s),burning=rendered&&(s.energy??1)>0;
      const shapeMode=burning&&material.shape?'articulated-a':'source-fallback';
      if(canvas.dataset.shapeMotion!==shapeMode)canvas.dataset.shapeMotion=shapeMode;
      const sourceMasked=burning&&s.p>.255;
      ctx.save();ctx.globalAlpha=opacity;ctx.translate(s.origin.x,s.origin.y);ctx.rotate(s.art.angle);if(!sourceMasked)reveal(s);
      ctx.drawImage(tail,-ax*aw-pad*scale,-ay*ah+tailTop*scale,tail.width*scale,tail.height*scale);
      if(burning){const margin=material.padding||0;ctx.drawImage(material.canvas,(-ax-margin)*aw,(-ay-margin)*ah,aw*(1+2*margin),ah*(1+2*margin));}
      else ctx.drawImage(image,cut*image.width,0,(1-cut)*image.width,image.height,(cut-ax)*aw,-ay*ah,(1-cut)*aw,ah);
      if(!sourceMasked&&s.reach<.9999&&typeof ctx.createConicGradient==='function'){
        const cx=(.52-ax)*aw,cy=(.48-ay)*ah,p=rotateBack({x:s.tip.x-s.origin.x,y:s.tip.y-s.origin.y},s.art.angle),edge=ctx.createConicGradient(Math.atan2(p.y-cy,p.x-cx),cx,cy);
        edge.addColorStop(0,'#ffffff00');edge.addColorStop(.008,'#fff');edge.addColorStop(1,'#fff');
        ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-in';ctx.fillStyle=edge;ctx.fillRect(-ax*aw-200,-ay*ah-200,aw+400,ah+400);
      }
      ctx.restore();
      const shape=burning?material.shape:null;
      const tipLocal=rotateBack({x:s.tip.x-s.origin.x,y:s.tip.y-s.origin.y},s.art.angle),tipUV={x:tipLocal.x/aw+ax,y:tipLocal.y/ah+ay};
      const activeTip=shape&&tipUV.x>.28?artPoint(shape.warp(tipUV),s):s.tip;
      if(burning&&(s.energy??1)>.35&&s.reach>.78){
        prepareFragment();
        for(let i=0;i<(s.phone?1:2);i++){
          const age=(time*(.46+i*.079)+i*.47)%1,fade=Math.pow(Math.sin(Math.PI*age),.8),distance=s.phone?46:82;
          const x=activeTip.x-age*distance*(.45+i*.15),y=activeTip.y-age*distance;
          const size=Math.min(s.phone?28:56,aw*.15)*(.45+.55*Math.min(1,age*4));
          if(!fragmentReady||!clearOfCopy(x,y,areas,size)||x<10||x>w-10||y<90||y>h-70)continue;
          ctx.save();ctx.translate(x,y);ctx.rotate(s.art.angle-age*.22-i*.13);ctx.globalAlpha=fade*.8*opacity;
          ctx.drawImage(fragment,-size*.52,-size*.85,size,size*fragment.height/fragment.width);ctx.restore();
        }
      }
      for(let i=0;i<(s.reach<.86?2:s.phone?3:5);i++){
        const age=(time*(.32+i*.047)+i*.237)%1,fade=Math.sin(Math.PI*age),uv={x:.70+i*.037,y:.15+i*.032},p=s.reach<.86?activeTip:artPoint(shape?shape.warp(uv):uv,s);
        const x=p.x+age*(s.phone?17:31)+Math.sin(i*4.1)*6,y=p.y-age*(s.phone?21:34);
        if(!clearOfCopy(x,y,areas)||x<7||x>w-7||y<80||y>h-65)continue;
        ctx.save();ctx.globalAlpha=fade*.58*opacity;ctx.strokeStyle=i%2?'#e50914':'#a7040b';ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+2.5+fade*2,y-1.5);ctx.stroke();ctx.restore();
      }
      return true;
    },
    invalidate(){tailKey='';},
    dispose(){if(disposed)return;disposed=true;image.onload=null;image.onerror=null;material?.dispose();tail.width=1;tail.height=1;fragment.width=1;fragment.height=1;ctx.clearRect(0,0,canvas.width,canvas.height);},
  };
}
