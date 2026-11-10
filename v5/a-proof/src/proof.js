import { clamp, smooth, lerp, motionState } from './motion.js';
import { createArtwork } from './renderer.js';

const root=document.documentElement,journey=document.querySelector('.journey'),stage=document.querySelector('.stage');
const scenes=[...document.querySelectorAll('.scene')],fields=[...document.querySelectorAll('.field')];
const pack=document.querySelector('.world-pack'),canvas=document.querySelector('.slipstream'),buttons=[...document.querySelectorAll('[data-stop]')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),room=matchMedia('(min-width:360px) and (min-height:640px)');
const still=new URLSearchParams(location.search).get('motion')==='still',stops=[0,.52,.96],names=['package','flavour','scoop'];
let renderer=null,enabled=false,failed=false,frame=0,disposed=false,lastY=NaN,lastTime=0,clock=0,current=-1,pendingFocus=null;
let metrics={w:1,h:1,start:0,travel:1},cached=null;

function wave(amount,fromRight,tip,w,h){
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
function select(chapter){
  if(current===chapter)return;current=chapter;
  scenes.forEach((scene,i)=>{scene.classList.toggle('is-current',i===chapter);scene.inert=enabled&&i!==chapter;if(enabled&&i!==chapter)scene.setAttribute('aria-hidden','true');else scene.removeAttribute('aria-hidden');});
  document.querySelectorAll('.stage-bottom [data-stop]').forEach(button=>Number(button.dataset.stop)===chapter?button.setAttribute('aria-current','step'):button.removeAttribute('aria-current'));
}
function visibleAreas(chapter){return [...scenes[chapter].querySelectorAll('.copy,.pack-caption')].map(element=>element.getBoundingClientRect());}
function render(){
  frame=0;if(disposed||document.hidden)return;
  const now=performance.now();
  if(enabled&&cached&&lastY===scrollY){
    if(now-lastTime>=(cached.s.phone?1000/18:1000/24)){clock+=Math.min(80,now-lastTime)/1000;lastTime=now;renderer?.render(cached.s,metrics.w,metrics.h,clock,cached.areas);}
    if(cached.live)requestRender();return;
  }
  lastY=scrollY;
  if(!enabled){select(-1);root.classList.remove('on-red');return;}
  const {w,h,start,travel}=metrics,p=clamp((scrollY-start)/travel),s=motionState(p,w,h);
  const first=wave(s.reveals[0],true,s.tip,w,h),second=wave(s.reveals[1],false,s.tip,w,h);
  fields[0].style.clipPath=first.incoming;fields[1].style.clipPath=second.incoming;
  scenes[0].style.clipPath=first.outgoing;scenes[1].style.clipPath=s.reveals[1]>0?second.outgoing:first.incoming;scenes[2].style.clipPath=second.incoming;
  const entry=[1,smooth(.445,.49,p),smooth(.865,.915,p)];
  scenes[1].querySelector('.copy').style.opacity=entry[1];scenes[2].querySelector('.copy').style.opacity=entry[2];
  scenes[0].querySelector('.pack-caption').style.opacity=1-smooth(.13,.26,p);
  const b=s.pack;pack.style.width=`${b.width}px`;pack.style.height=`${b.height}px`;pack.style.transform=`translate3d(${b.x-b.width/2}px,${b.y-b.height/2}px,0) rotate(${b.angle}rad)`;
  root.style.setProperty('--p',p);root.classList.toggle('on-red',s.chapter===1);select(s.chapter);
  stage.dataset.progress=p.toFixed(4);stage.dataset.scene=names[s.chapter];
  const areas=visibleAreas(s.chapter),live=scrollY>=start&&scrollY<=start+travel&&s.reach>.12;
  if(lastTime)clock+=Math.min(80,now-lastTime)/1000;lastTime=now;
  renderer?.render(s,w,h,clock,areas);cached={s,areas,live};
  if(pendingFocus!==null&&s.chapter===pendingFocus&&entry[s.chapter]>.98){const heading=scenes[s.chapter].querySelector('h1,h2');heading.tabIndex=-1;heading.focus({preventScroll:true});pendingFocus=null;}
  if(live)requestRender();
}
function requestRender(){if(!frame&&!disposed)frame=requestAnimationFrame(render);}
function measure(){metrics={w:stage.clientWidth,h:stage.clientHeight,start:journey.getBoundingClientRect().top+scrollY,travel:Math.max(1,journey.offsetHeight-stage.clientHeight)};lastY=NaN;cached=null;renderer?.invalidate();requestRender();}
function configure(){
  enabled=!reduced.matches&&!still&&!failed&&room.matches;
  if(enabled&&!renderer)renderer=createArtwork(canvas,()=>{lastY=NaN;requestRender();},()=>{failed=true;configure();});
  if(enabled&&!renderer){failed=true;enabled=false;}
  if(!enabled&&renderer){renderer.dispose();renderer=null;}
  root.classList.toggle('motion-on',enabled);root.classList.toggle('motion-still',!enabled);current=-1;cached=null;
  if(!enabled)scenes.forEach(scene=>{scene.style.removeProperty('clip-path');scene.querySelector('.copy').style.removeProperty('opacity');scene.querySelector('.pack-caption')?.style.removeProperty('opacity');scene.inert=false;scene.removeAttribute('aria-hidden');});
  measure();
}
function go(index,behavior='smooth',focus=false){
  if(enabled){pendingFocus=focus?index:null;scrollTo({top:metrics.start+metrics.travel*stops[index],behavior});}
  else scenes[index].scrollIntoView({block:'start',behavior});
  lastY=NaN;requestRender();
}
function chapterClick(event){const index=Number(event.currentTarget.dataset.stop);history.replaceState(null,'',`#${names[index]}`);go(index,reduced.matches?'instant':'smooth',true);}
buttons.forEach(button=>button.addEventListener('click',chapterClick));
function followHash(){const index=names.indexOf(location.hash.slice(1));if(index>=0)go(index,'instant');}
function visibility(){if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else if(!document.hidden){lastTime=performance.now();lastY=NaN;requestRender();}}
function restore(){measure();followHash();}
addEventListener('scroll',requestRender,{passive:true});addEventListener('resize',measure,{passive:true});addEventListener('popstate',followHash);
document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',configure);room.addEventListener('change',configure);
function dispose(){disposed=true;if(frame)cancelAnimationFrame(frame);renderer?.dispose();removeEventListener('scroll',requestRender);removeEventListener('resize',measure);removeEventListener('popstate',followHash);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',configure);room.removeEventListener('change',configure);buttons.forEach(button=>button.removeEventListener('click',chapterClick));}
addEventListener('pagehide',event=>{if(!event.persisted)dispose();});addEventListener('pageshow',event=>{if(event.persisted)restore();});
configure();addEventListener('load',restore,{once:true});document.fonts.ready.then(()=>{if(!disposed)restore();});
