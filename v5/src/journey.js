import { clamp, smooth, journeyState, advanceProgress, artPoint } from './a-journey-motion.js';
import { createArtwork } from './a-artwork.js';
import { fireShape } from './a-flame-shape.js';
import { createSceneArt } from './a-scene-art.js';
import { wave } from './a-wave.js';

const root=document.documentElement,header=document.querySelector('.site-header');
const journey=document.querySelector('.product-journey'),stage=document.querySelector('.journey-stage'),world=document.querySelector('.motion-world');
const opening=document.querySelector('.journey-opening'),panels=[...document.querySelectorAll('[data-chapter]')],scenes=[opening,...panels];
const fields=[...document.querySelectorAll('.journey-field')],canvas=world.querySelector('canvas'),pack=world.querySelector('.world-pack');
const navigation=document.querySelector('.mobile-nav'),topics=[...document.querySelectorAll('.story-topics a')],links=[...document.querySelectorAll('[data-story-target]')];
const room=matchMedia('(min-width:360px) and (min-height:640px), (min-width:600px) and (min-height:520px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
const forcedStill=new URLSearchParams(location.search).get('motion')==='still',names=['flavour','scoop','mix','choose'],stops=[.29,.50,.71,.94];
const copyGroups=panels.map(panel=>[...panel.querySelectorAll('.chapter-copy,.scoop-facts,.choose-copy')]);
const openingBits=[...opening.querySelectorAll('.opening-identity,.opening-facts,.opening-discover')],openingCopy=opening.querySelector('.opening-copy');
const scoopFacts=[...document.querySelectorAll('.scoop-facts>div')],scoopNotes=[...document.querySelectorAll('.scoop-basis,.scoop-facts>.text-link')];
let enabled=false,failed=false,renderer=null,sceneArt=null,frame=0,disposed=false,selected=-2,pendingFocus=null;
let metrics={},displayY=scrollY,lastTime=0,lastPaint=0,clock=0,snapNext=true,lastY=NaN,cached=null;
const topOf=element=>element.getBoundingClientRect().top+scrollY;

function select(chapter){
  if(selected===chapter)return;selected=chapter;
  scenes.forEach((scene,i)=>{const active=i===chapter+1;scene.classList.toggle('is-current',active);scene.inert=enabled&&!active;if(enabled&&!active)scene.setAttribute('aria-hidden','true');else scene.removeAttribute('aria-hidden');});
  topics.forEach((link,i)=>i===chapter?link.setAttribute('aria-current','step'):link.removeAttribute('aria-current'));
}
function compose(s){
  const {w,h}=metrics,tip=s.p>.255?artPoint(fireShape(s,0).tip,s):s.tip,masks=s.reveals.map((amount,i)=>wave(amount,i%2===0,tip,w,h));
  fields.forEach((field,i)=>{field.style.clipPath=masks[i].incoming;});
  scenes[0].style.clipPath=masks[0].outgoing;
  panels.forEach((panel,i)=>{panel.style.clipPath=i<panels.length-1&&s.reveals[i+1]>0?masks[i+1].outgoing:masks[i].incoming;});
  copyGroups.forEach((groups,i)=>groups.forEach(group=>{group.style.opacity=s.copyOpacities[i];}));
  openingBits.forEach(group=>{group.style.opacity=s.openingOpacity;});openingCopy.style.opacity=1-smooth(.13,.25,s.p);
  // The passing fire opens the contents of the scoop, rather than dropping a
  // complete fact panel into the scene in one fade.
  scoopFacts.forEach((fact,i)=>{const t=smooth(.03+i*.12,.28+i*.12,s.scoopProgress);fact.style.opacity=t;fact.style.transform=`translate3d(0,${(1-t)*22}px,0)`;});
  scoopNotes.forEach((note,i)=>{const t=smooth(.27+i*.08,.52+i*.10,s.scoopProgress);note.style.opacity=t;note.style.transform=`translate3d(0,${(1-t)*12}px,0)`;});
  const b=s.pack;pack.style.width=`${b.width}px`;pack.style.height=`${b.height}px`;pack.style.transform=`translate3d(${b.x-b.width/2}px,${b.y-b.height/2}px,0) rotate(${b.angle}rad)`;
  pack.style.opacity=s.packOpacity??1;
  const red=s.p>=.27&&s.p<.48||s.p>=.69&&s.p<.91,dark=s.p>=.91;
  root.classList.toggle('journey-red',red);root.classList.toggle('journey-dark',dark);
  header.classList.toggle('on-red',red&&scrollY<=metrics.end);header.classList.toggle('on-dark',dark&&scrollY<=metrics.end);
  select(s.chapter);root.style.setProperty('--journey-progress',s.p);stage.dataset.progress=s.p.toFixed(5);stage.dataset.scene=names[s.chapter]||'package';
  if(pendingFocus!==null&&s.chapter===pendingFocus&&s.copyOpacities[pendingFocus]>.98){const h2=panels[pendingFocus].querySelector('h2');h2.tabIndex=-1;h2.focus({preventScroll:true});pendingFocus=null;}
}
function paint(now){
  frame=0;if(disposed||document.hidden)return;
  const dt=lastTime?Math.min(100,now-lastTime):16;lastTime=now;clock+=dt/1000;
  const target=scrollY;displayY=snapNext?target:advanceProgress(displayY,target,dt);snapNext=false;
  const moving=displayY!==target;header.classList.toggle('scrolled',target>20);
  if(!enabled){
    const line=target+innerHeight*.35;let chapter=-1;panels.forEach((p,i)=>{if(topOf(p)<=line)chapter=i;});select(chapter);
    const head=target+metrics.header;header.classList.toggle('on-red',panels.some((p,i)=>i<3&&i!==1&&head>=topOf(p)&&head<topOf(p)+p.offsetHeight));header.classList.toggle('on-dark',head>=topOf(panels[3])&&head<topOf(panels[3])+panels[3].offsetHeight);return;
  }
  const p=clamp((displayY-metrics.start)/metrics.travel),changed=lastY!==displayY;
  if(changed||!cached){cached=journeyState(p,metrics.w,metrics.h);compose(cached);lastY=displayY;}
  stage.dataset.smoothing=moving?'catching-up':'settled';
  const live=target>=metrics.start-metrics.h&&target<=metrics.end+metrics.h;
  if(live&&(changed||now-lastPaint>=(cached.phone?1000/30:1000/50))){
    renderer?.render(cached,metrics.w,metrics.h,clock,metrics.copyAreas[cached.chapter+1]||[]);sceneArt?.render(cached,clock);lastPaint=now;
  }
  if(moving||live)requestPaint();
}
function requestPaint(){if(!frame&&!disposed)frame=requestAnimationFrame(paint);}
function measure(){
  metrics={w:document.documentElement.clientWidth,h:innerHeight,start:topOf(journey),travel:Math.max(1,journey.offsetHeight-innerHeight),header:header.offsetHeight,copyAreas:scenes.map(scene=>[...scene.querySelectorAll('.opening-copy,.chapter-copy,.scoop-facts,.choose-copy')].map(e=>{const r=e.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom};}))};
  metrics.end=metrics.start+metrics.travel;lastY=NaN;cached=null;requestPaint();
}
function configure(){
  enabled=room.matches&&!reduced.matches&&!forcedStill&&!failed;
  if(enabled&&!renderer)renderer=createArtwork(canvas,()=>{lastY=NaN;requestPaint();},()=>{failed=true;configure();});
  if(enabled&&!renderer){failed=true;enabled=false;}
  if(enabled&&!sceneArt)sceneArt=createSceneArt(document.querySelector('.flavour-visual'),document.querySelector('.mix-visual'));
  if(!enabled){renderer?.dispose();renderer=null;sceneArt?.dispose();sceneArt=null;}
  root.classList.toggle('continuous-motion',enabled);root.classList.toggle('motion-still',!enabled);root.classList.remove('has-live-fire');
  if(world.parentElement!==stage)stage.append(world);
  if(!enabled){root.classList.remove('journey-red','journey-dark');scenes.forEach(scene=>{scene.style.removeProperty('clip-path');scene.inert=false;scene.removeAttribute('aria-hidden');scene.querySelectorAll('[style]').forEach(e=>{e.style.removeProperty('opacity');e.style.removeProperty('transform');});});}
  selected=-2;snapNext=true;measure();
}
function go(index,behavior='smooth',focus=false){
  if(enabled){pendingFocus=focus?index:null;if(behavior==='instant')snapNext=true;scrollTo({top:metrics.start+metrics.travel*stops[index],behavior});}
  else{panels[index].scrollIntoView({behavior,block:'start'});if(focus){const h=panels[index].querySelector('h2');h.tabIndex=-1;h.focus({preventScroll:true});}}
  requestPaint();
}
function chapterClick(event){event.preventDefault();navigation.open=false;history.pushState(null,'',event.currentTarget.hash);go(Number(event.currentTarget.dataset.storyTarget),reduced.matches?'instant':'smooth',true);}
function followHash(){const index=names.indexOf(location.hash.slice(1));if(index>=0)go(index,'instant');else snapNext=true;}
function restore(){measure();followHash();requestPaint();}
function visibility(){if(document.hidden&&frame){cancelAnimationFrame(frame);frame=0;}else if(!document.hidden){lastTime=0;snapNext=true;requestPaint();}}
links.forEach(link=>link.addEventListener('click',chapterClick));addEventListener('scroll',requestPaint,{passive:true});addEventListener('resize',measure,{passive:true});addEventListener('trayn:layout',measure);addEventListener('popstate',followHash);
document.addEventListener('visibilitychange',visibility);room.addEventListener('change',configure);reduced.addEventListener('change',configure);
function dispose(){disposed=true;if(frame)cancelAnimationFrame(frame);renderer?.dispose();sceneArt?.dispose();links.forEach(link=>link.removeEventListener('click',chapterClick));removeEventListener('scroll',requestPaint);removeEventListener('resize',measure);removeEventListener('trayn:layout',measure);removeEventListener('popstate',followHash);document.removeEventListener('visibilitychange',visibility);room.removeEventListener('change',configure);reduced.removeEventListener('change',configure);}
addEventListener('pagehide',event=>{if(!event.persisted)dispose();});addEventListener('pageshow',event=>{if(event.persisted)restore();});root.classList.add('enhanced');configure();addEventListener('load',restore,{once:true});document.fonts.ready.then(()=>{if(!disposed)restore();});
