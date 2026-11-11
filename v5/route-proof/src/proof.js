import {clamp,smooth,lerp,STOPS,routeState} from './routes.js';
import {createRouteFire} from './fire.js';

const root=document.documentElement,journey=document.querySelector('.journey'),stage=document.querySelector('.stage');
const scenes=[...document.querySelectorAll('.scene')],fields=[...document.querySelectorAll('.field')],pack=document.querySelector('.pack');
const actors=['chocolate','scoop','mix'].map(name=>document.querySelector(`.${name}-actor`));
const links=[...document.querySelectorAll('[data-stop]')],names=['package','flavour','scoop','mix','closing'];
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),room=matchMedia('(min-width:360px) and (min-height:640px), (min-width:600px) and (min-height:520px)');
const still=new URLSearchParams(location.search).get('motion')==='still';
let renderer=null,enabled=false,disposed=false,failed=false,raf=0,lastTime=0,clock=0,smoothedY=scrollY,pendingFocus=-1,lastChapter=-1,lastPaint=0;
let metrics={w:1,h:1,start:0,travel:1};

function wave(amount,index,head,w,h){
  if(amount<=0)return 'inset(0 0 0 100%)';
  if(amount>=1)return 'inset(0)';
  const fromRight=index%2===0,edge=fromRight?lerp(w+70,-70,amount):lerp(-70,w+70,amount),side=fromRight?w:0;
  const cy=lerp(h*.6,head?.y??h*.6,.4),bulge=Math.sin(amount*Math.PI)*w*.13;
  const points=[];
  for(let i=0;i<=16;i++){
    const y=i/16*h,d=(y-cy)/(h*.42),x=edge+(fromRight?-1:1)*bulge*Math.exp(-d*d)+Math.sin(i*.43+index)*bulge*.08;
    points.push(`${x.toFixed(1)}px ${y.toFixed(1)}px`);
  }
  return `polygon(${side}px 0px,${points.join(',')},${side}px ${h}px)`;
}
function select(chapter,visibleChapter=chapter){
  const key=`${chapter}:${visibleChapter}`;if(key===lastChapter)return;lastChapter=key;
  scenes.forEach((scene,i)=>{
    scene.classList.toggle('is-current',i===visibleChapter);scene.inert=enabled&&i!==visibleChapter;
    if(enabled&&i!==visibleChapter)scene.setAttribute('aria-hidden','true');else scene.removeAttribute('aria-hidden');
  });
  document.querySelectorAll('.chapters a').forEach(a=>Number(a.dataset.stop)===chapter?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
}
function paint(now){
  raf=0;if(disposed||document.hidden||!enabled)return;
  const delta=Math.min(80,Math.max(0,now-(lastTime||now)));lastTime=now;
  const target=scrollY,distance=target-smoothedY;
  smoothedY=Math.abs(distance)<.15?target:smoothedY+distance*-Math.expm1(-delta/70);
  const {w,h,start,travel}=metrics,p=clamp((smoothedY-start)/travel),s=routeState(p,w,h);
  const inside=target>=start-h*.2&&target<=start+travel+h*.1;
  const moving=Math.abs(target-smoothedY)>.15;
  if(inside)clock+=delta/1000;
  // A single route state drives both canvas passes, all actors and the fields.
  // Geometry depends only on native scroll. Idle time changes material renewal.
  if(moving||now-lastPaint>=(s.phone?1000/20:1000/24)||lastPaint===0){
    lastPaint=now;
    renderer?.render(s,w,h,clock);
    const b=s.pack;pack.style.width=`${b.width}px`;pack.style.height=`${b.height}px`;pack.style.opacity=b.opacity;
    pack.style.transform=`translate3d(${b.x-b.width/2}px,${b.y-b.height/2}px,0) rotate(${b.angle}rad)`;
    const routes=s.routes??[],head=routes.at(-1)?.points.at(-1);
    ['flavour','scoop','mix','closing'].forEach((name,i)=>fields[i].style.clipPath=wave(s.field[name],i,head,w,h));
    const copyAmounts=s.copyOpacities??s.panels;
    scenes.forEach((scene,i)=>{
      const alpha=copyAmounts[i];scene.style.opacity=alpha;
      const copy=scene.querySelector('.copy');copy.style.transform=`translate3d(0,${((1-alpha)*18).toFixed(2)}px,0)`;
    });
    actors.forEach((actor,i)=>{
      const amount=s.actor[['chocolate','scoop','mix'][i]]??0;
      actor.style.opacity=amount;
      const local=clamp((p-[.12,.34,.57][i])/[.24,.25,.25][i]);
      const sway=Math.sin(Math.PI*local),phone=s.phone?.55:1;
      const exit=i===0?smooth(.29,.37,p):0,entrance=i===1?1-smooth(.39,.455,p):0;
      actor.style.transform=`translate3d(${(i===0?-26*sway-75*exit:i===1?20*(local-.5)-35*entrance:10*sway)*phone}px,${(i===0?24*(1-local)-70*exit:i===1?-25*sway+60*entrance:28*(1-local))*phone}px,0) rotate(${(i===0?-5*sway+12*exit:i===1?12*sway-10*entrance:-4*(1-local))*phone}deg)`;
    });
    root.style.setProperty('--p',p);root.classList.toggle('on-red',s.chapter===1||s.chapter===3);root.classList.toggle('on-dark',s.chapter===4);
    stage.dataset.progress=p.toFixed(5);stage.dataset.scene=names[s.chapter];stage.dataset.head=head?`${head.x.toFixed(2)},${head.y.toFixed(2)}`:'';
    stage.dataset.tail=routes[0]?.points[0]?`${routes[0].points[0].x.toFixed(2)},${routes[0].points[0].y.toFixed(2)}`:'';
    const visibleChapter=copyAmounts.findIndex(amount=>amount>.5);
    stage.dataset.scrollState=moving?'catching-up':'settled';select(s.chapter,visibleChapter);
    if(pendingFocus===s.chapter&&copyAmounts[s.chapter]>.95&&!moving){const heading=scenes[s.chapter].querySelector('h1,h2');heading.tabIndex=-1;heading.focus({preventScroll:true});pendingFocus=-1;}
  }
  if(inside||moving)requestPaint();
}
function requestPaint(){if(!raf&&!disposed&&enabled)raf=requestAnimationFrame(paint);}
function measure(){
  metrics={w:stage.clientWidth,h:stage.clientHeight,start:journey.getBoundingClientRect().top+scrollY,travel:Math.max(1,journey.offsetHeight-stage.clientHeight)};
  smoothedY=scrollY;lastPaint=0;requestPaint();
}
function configure(){
  enabled=!still&&!reduced.matches&&room.matches&&!failed;
  root.classList.toggle('motion-on',enabled);root.classList.toggle('motion-still',!enabled);
  if(enabled&&!renderer){
    renderer=createRouteFire(document.querySelector('.fire-back'),document.querySelector('.fire-front'),{onReady:()=>{lastPaint=0;requestPaint();},onError:()=>{failed=true;configure();}});
    if(!renderer){failed=true;enabled=false;root.classList.remove('motion-on');root.classList.add('motion-still');}
  }
  if(!enabled){
    renderer?.dispose();renderer=null;if(raf)cancelAnimationFrame(raf);raf=0;
    root.classList.remove('on-red','on-dark');scenes.forEach(scene=>{scene.style.removeProperty('opacity');scene.querySelector('.copy').style.removeProperty('transform');scene.inert=false;scene.removeAttribute('aria-hidden');});
  }
  lastChapter=-1;measure();
}
function go(index,behavior='smooth',focus=false){
  if(enabled){pendingFocus=focus?index:-1;scrollTo({top:metrics.start+metrics.travel*STOPS[index],behavior});}
  else{scenes[index].scrollIntoView({behavior,block:'start'});if(focus){const h=scenes[index].querySelector('h1,h2');h.tabIndex=-1;h.focus({preventScroll:true});}}
  requestPaint();
}
function onChapter(event){event.preventDefault();const index=Number(event.currentTarget.dataset.stop);history.replaceState(null,'',`#${names[index]}`);go(index,reduced.matches?'instant':'smooth',true);}
function followHash(){const i=names.indexOf(location.hash.slice(1));if(i>=0)go(i,'instant');}
function visibility(){if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;}else{lastTime=0;lastPaint=0;requestPaint();}}
function dispose(){if(disposed)return;disposed=true;if(raf)cancelAnimationFrame(raf);renderer?.dispose();links.forEach(a=>a.removeEventListener('click',onChapter));removeEventListener('scroll',requestPaint);removeEventListener('resize',measure);removeEventListener('popstate',followHash);document.removeEventListener('visibilitychange',visibility);reduced.removeEventListener('change',configure);room.removeEventListener('change',configure);}
links.forEach(a=>a.addEventListener('click',onChapter));addEventListener('scroll',requestPaint,{passive:true});addEventListener('resize',measure,{passive:true});addEventListener('popstate',followHash);document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',configure);room.addEventListener('change',configure);
addEventListener('pagehide',event=>{if(!event.persisted)dispose();});addEventListener('pageshow',event=>{if(event.persisted){lastTime=0;measure();followHash();}});
configure();addEventListener('load',()=>{measure();followHash();},{once:true});document.fonts.ready.then(()=>{if(!disposed){measure();followHash();}});
