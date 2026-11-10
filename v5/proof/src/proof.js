import { clamp, motionState, sampleCurve } from './motion.js';
import { createFlame } from './flame.js';

const root=document.documentElement,journey=document.querySelector('.journey'),stage=document.querySelector('.stage');
const pack=document.querySelector('.pack'),shadow=document.querySelector('.pack-shadow');
const opening=document.querySelector('.opening-copy'),caption=document.querySelector('.opening-caption');
const field=document.querySelector('.flavour-field'),flavour=document.querySelector('.flavour-scene');
const cue=document.querySelector('.scroll-cue'),canvas=document.querySelector('.fire-canvas');
const stops=[...document.querySelectorAll('[data-stop]')];
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const stillRequested=new URLSearchParams(location.search).get('motion')==='still';
const motionReduced=()=>reduced.matches||stillRequested;
if(stillRequested){const link=document.querySelector('.proof-note a');link.href='./';link.textContent='View motion proof ↗';}
let renderer=null,frame=0,start=0,travel=1,width=1,height=1,lastProgress=-1,disposed=false;

const fallback=document.querySelector('.fallback-fire');
const fallbackPaths=[...fallback.querySelectorAll('path')];
function renderFallback(s){
  fallback.setAttribute('viewBox',`0 0 ${width} ${height}`);
  const strokes=['#a8000a','#e50914','#c6c8c8'];
  for(let k=0;k<fallbackPaths.length;k++){
    const points=[];
    for(let i=0;i<=80;i++){
      const u=i/80*s.reach;
      // A sampled route shares the same origin and scroll tip as the live renderer.
      const a=sampleCurve(s.points,u);
      points.push(`${i?'L':'M'}${a.x},${a.y+k*2}`);
    }
    fallbackPaths[k].setAttribute('d',points.join(' '));fallbackPaths[k].setAttribute('fill','none');fallbackPaths[k].setAttribute('stroke',strokes[k]);fallbackPaths[k].setAttribute('stroke-width',k===2?'1.5':String(s.fireWidth*(k===0?.55:.32)));fallbackPaths[k].setAttribute('stroke-linecap','round');
  }
}
function render(){
  frame=0;
  if(disposed||document.hidden)return;
  const p=motionReduced()?1:clamp((scrollY-start)/travel);
  if(p===lastProgress)return;
  lastProgress=p;
  const s=motionState(p,width,height),b=s.pack;
  pack.style.width=`${b.width}px`;pack.style.height=`${b.height}px`;
  pack.style.transform=`translate3d(${b.x-b.width/2}px,${b.y-b.height/2}px,0) rotate(${b.angle}rad)`;
  shadow.style.transform=`translate3d(${b.x-b.width*.45}px,${b.y+b.height*.44}px,0) rotate(${b.angle*.4}rad)`;
  shadow.style.width=`${b.width*.9}px`;
  opening.style.opacity=s.openingOpacity;caption.style.opacity=s.openingOpacity;
  opening.inert=p>.45;
  const clip=`circle(${s.radius.toFixed(2)}px at ${s.tip.x.toFixed(2)}px ${s.tip.y.toFixed(2)}px)`;
  field.style.clipPath=clip;flavour.style.clipPath=clip;
  flavour.style.setProperty('--copy-opacity',s.flavourOpacity);
  flavour.style.setProperty('--chocolate-y',`${(1-s.flavourOpacity)*60}px`);
  flavour.inert=p<.57;flavour.setAttribute('aria-hidden',p<.57?'true':'false');
  cue.style.opacity=1-clamp(p*7);
  root.style.setProperty('--progress',p);
  root.classList.toggle('on-red',p>.62);
  stage.dataset.progress=p.toFixed(4);
  for(const button of stops){if(button.closest('.chapter-nav')){if(Number(button.dataset.stop)===(p<.55?0:1))button.setAttribute('aria-current','step');else button.removeAttribute('aria-current');}}
  if(renderer)renderer.render(s,width,height);else renderFallback(s);
}
function requestRender(){if(!frame&&!disposed)frame=requestAnimationFrame(render);}
function measure(){
  width=stage.clientWidth;height=stage.clientHeight;
  start=journey.getBoundingClientRect().top+scrollY;
  travel=Math.max(1,journey.offsetHeight-height);
  lastProgress=-1;requestRender();
}
function configure(){
  root.classList.toggle('motion-reduced',motionReduced());
  if(!renderer&&!motionReduced()){renderer=createFlame(canvas,()=>{lastProgress=-1;requestRender();});root.classList.toggle('has-webgl',!!renderer);}
  if(motionReduced()&&renderer){renderer.dispose();renderer=null;root.classList.remove('has-webgl');}
  measure();
}
function onVisibility(){if(!document.hidden){lastProgress=-1;requestRender();}else if(frame){cancelAnimationFrame(frame);frame=0;}}
function contextLost(event){event.preventDefault();renderer?.dispose();renderer=null;root.classList.remove('has-webgl');}
function contextRestored(){renderer=createFlame(canvas,()=>{lastProgress=-1;requestRender();});root.classList.toggle('has-webgl',!!renderer);lastProgress=-1;requestRender();}
function onStop(event){const button=event.currentTarget;const target=Number(button.dataset.stop);scrollTo({top:target===0?start:start+travel,behavior:motionReduced()?'instant':'smooth'});}
for(const button of stops)button.addEventListener('click',onStop);
addEventListener('scroll',requestRender,{passive:true});addEventListener('resize',measure,{passive:true});
document.addEventListener('visibilitychange',onVisibility);reduced.addEventListener('change',configure);
canvas.addEventListener('webglcontextlost',contextLost);canvas.addEventListener('webglcontextrestored',contextRestored);
function dispose(){disposed=true;if(frame)cancelAnimationFrame(frame);renderer?.dispose();removeEventListener('scroll',requestRender);removeEventListener('resize',measure);document.removeEventListener('visibilitychange',onVisibility);reduced.removeEventListener('change',configure);canvas.removeEventListener('webglcontextlost',contextLost);canvas.removeEventListener('webglcontextrestored',contextRestored);for(const button of stops)button.removeEventListener('click',onStop);}
addEventListener('pagehide',event=>{if(!event.persisted)dispose();});
addEventListener('pageshow',event=>{if(event.persisted){lastProgress=-1;measure();}});
root.classList.add('enhanced');configure();
document.fonts.ready.then(()=>{if(!disposed)measure();});
