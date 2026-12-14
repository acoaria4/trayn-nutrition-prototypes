import assert from 'node:assert/strict';

// Measure the rendered artwork, letters and strokes, including clipping, at real scroll positions.
export async function checkVisiblePhoneMotion(page) {
 const report=await page.evaluate(async()=>{
  const frame=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const settle=async y=>{scrollTo({top:y,behavior:'instant'});await frame();};
  const targets=[
   {name:'Shop artwork',node:'.purchase-art-stage',paint:'.purchase-pack-image',clip:'.purchase-art'},
   {name:'GET',node:'.mindset-get',text:true,clip:'.mindset-pin'},
   {name:'BUILT',node:'.mindset-built',text:true,clip:'.mindset-pin'},
   {name:'Packaging pouch',node:'.packaging-reveal',paint:'.packaging-reveal .pouch-image:not([aria-hidden="true"])',clip:'.packaging-art'},
   ...Array.from(document.querySelectorAll('.faq-rule'),(el,i)=>({name:'FAQ rule '+(i+1),el})),
   {name:'Contact red stroke',node:'.contact-stroke-red'},
   {name:'Contact silver stroke',node:'.contact-stroke-silver'},
  ].map(t=>({...t,el:t.el||document.querySelector(t.node)}));
  const header=document.querySelector('.study-header');
  const maxY=()=>Math.max(0,document.scrollingElement.scrollHeight-innerHeight);
  function read(target) {
   const el=target.el;
   const style=getComputedStyle(el);
   const matrix=new DOMMatrix(style.transform);
   let rect=(target.paint?document.querySelector(target.paint):el).getBoundingClientRect();
   if(target.text){
    const range=document.createRange();range.selectNodeContents(el);rect=range.getBoundingClientRect();
   }
   const clip=target.clip?document.querySelector(target.clip).getBoundingClientRect():rect;
   const screenTop=(visualViewport?.offsetTop||0),screenBottom=screenTop+(visualViewport?.height||innerHeight);
   const usableTop=Math.max(screenTop,header.getBoundingClientRect().bottom);
   const bar=document.querySelector('.mobile-purchase')?.getBoundingClientRect();
   const usableBottom=bar?.height && bar.top>usableTop && bar.top<screenBottom ? bar.top : screenBottom;
   const y0=Math.max(rect.top,clip.top),y1=Math.min(rect.bottom,clip.bottom);
   const x0=Math.max(rect.left,clip.left),x1=Math.min(rect.right,clip.right);
   const exposedHeight=Math.max(0,Math.min(y1,usableBottom)-Math.max(y0,usableTop));
   const exposedWidth=Math.max(0,Math.min(x1,innerWidth)-Math.max(x0,0));
   const at=((y0+y1)/2-usableTop)/(usableBottom-usableTop);
   const visible=at>=.18 && at<=.80 && style.visibility==='visible' && Number(style.opacity)>.1 &&
    exposedHeight>=Math.min(y1-y0,usableBottom-usableTop)*.55 && exposedHeight>=.5 && exposedWidth>=Math.min(x1-x0,innerWidth)*.55 && exposedWidth>=1;
   // Scale the matrix coefficients by a constant for each viewport, converting scale to comparable CSS pixels.
   return {at,visible,scale:matrix.a,pose:[matrix.a*innerWidth,matrix.b*innerWidth,matrix.c*innerWidth,matrix.d*innerWidth,matrix.e,matrix.f]};
  }
  const dist=(a,b)=>Math.hypot(...a.map((value,i)=>value-b[i]));
  const samples=targets.map(()=>[]);
  await document.fonts.ready;
  for(let y=0;;y+=Math.max(20,Math.round(innerHeight*.045))){
   await settle(Math.min(y,maxY()));
   targets.forEach((target,i)=>samples[i].push({...read(target),y:scrollY}));
   if(scrollY>=maxY()-1)break;
  }
  // A sampled step can be one pixel short of the end. Let the browser clamp
  // to its actual maximum before checking the footer's fractional bounds.
  await settle(document.scrollingElement.scrollHeight);
  const bottom=scrollY,footer=document.querySelector('footer').getBoundingClientRect();
  const footerReached=footer.bottom<=innerHeight+1 && footer.bottom>0;
  const results=[];
  for(const [i,target] of targets.entries()){
   const poses=samples[i],start=poses[0].pose,finish=poses.at(-1);
   const travel=dist(start,finish.pose);
   const onScreen=poses.filter(p=>p.visible).map(p=>({...p,progress:travel?dist(start,p.pose)/travel:0}));
   const values=onScreen.map(p=>p.progress);
   const midpoint=onScreen.filter(p=>p.progress>=.25 && p.progress<=.75).sort((a,b)=>Math.abs(a.progress-.5)-Math.abs(b.progress-.5))[0];
   let reverseError=null;
   if(midpoint){
    await settle(bottom);
    await settle(midpoint.y);
    reverseError=dist(read(target).pose,midpoint.pose);
   }
   results.push({name:target.name,travel,visibleTravel:values.length?Math.max(...values)-Math.min(...values):0,midAt:midpoint?.at,reverseError,finalScale:finish.scale});
  }
  const panel=document.querySelector('.product-section');
  const panelTop=panel.getBoundingClientRect().top+scrollY;
  const redPanel=[];
  for(const screenFraction of [.8,.55,.3,.55,.8]){
   await settle(panelTop-innerHeight*screenFraction);
   const bounds=panel.getBoundingClientRect(),style=getComputedStyle(panel);
   redPanel.push({
    documentOffset:Math.round(bounds.top+scrollY-panelTop),background:style.backgroundColor,
    transform:style.transform,backgroundImage:style.backgroundImage,
    overlay:['::before','::after'].some(pseudo=>!['none','normal'].includes(getComputedStyle(panel,pseudo).content)),
    curtain:getComputedStyle(panel.querySelector('.product-curtain')).display,
   });
  }
  return {footerReached,results,redPanel};
 });
 assert.ok(report.footerReached,'The footer is reachable at the document end');
 for(const state of report.redPanel){
  assert.deepEqual(state,{documentOffset:0,background:'rgb(248, 32, 48)',transform:'none',backgroundImage:'none',overlay:false,curtain:'none'},
   'The red product panel stays in document flow with a solid background and no curtain during forward and reverse scrolling');
 }
 const failures=report.results.filter(result=>{
  const fullWidthRequired=result.name.startsWith('Contact') || result.name.startsWith('FAQ');
  return result.travel<=3 || result.visibleTravel<.6 || result.midAt===undefined ||
   result.reverseError===null || result.reverseError>=2 || (fullWidthRequired && Math.abs(result.finalScale-1)>=.015);
 });
 assert.deepEqual(failures,[],'Each effect must change visibly across the reading area, reverse there and reach its end pose');
 return report;
}
