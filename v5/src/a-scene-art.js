const clamp=value=>Math.min(1,Math.max(0,Number.isFinite(value)?value:0));
const smooth=(a,b,value)=>{const t=clamp((value-a)/(b-a));return t*t*(3-2*t);};
const finite=(value,fallback=0)=>Number.isFinite(value)?value:fallback;
const chocolatePieces=[
  {name:'back-piece',clip:'polygon(54.8% 54%,61% 43%,69.6% 40.8%,81.4% 59.8%,78.4% 69.5%,71.3% 72%,63% 65%,57% 65%)',origin:'67% 57%',x:5,y:-4,turn:1.1,tilt:-1.5,z:-6},
  {name:'main-piece',clip:'polygon(2% 21%,34% 20%,54% 38%,57% 64%,50.5% 66%,54% 77%,47% 82%,7% 82%,2% 70%)',origin:'31% 57%',x:-5,y:3,turn:-.6,tilt:1,z:0},
  {name:'right-shard',clip:'polygon(81.8% 61.8%,91.5% 65%,94% 71%,92% 75.5%,77.5% 75.5%,77% 69.5%)',origin:'86% 69%',x:9,y:-3,turn:2,tilt:-2,z:5},
  {name:'front-piece',clip:'polygon(50.6% 66.4%,60.5% 61.1%,63.8% 62.4%,67.4% 68.3%,72% 77.8%,69.3% 80.2%,61.9% 81%,55.4% 79.3%)',origin:'61% 73%',x:6,y:6,turn:-1.7,tilt:1.5,z:9},
  {name:'left-crumbs',clip:'polygon(39% 77.2%,48% 77.2%,54% 79%,54% 86%,39% 86%)',origin:'47% 81%',x:-2,y:3,turn:2.2,tilt:0,z:4},
  {name:'right-crumbs',clip:'polygon(72% 70%,77.5% 71%,78.5% 79%,72% 81%)',origin:'75% 75%',x:4,y:2,turn:-2,tilt:0,z:4},
];
const mixPieces=[
  {name:'glass',clip:'polygon(32% 37.4%,66% 37.4%,67% 97%,32% 97%)',origin:'49% 91%'},
  {name:'falling-powder',clip:'polygon(46.5% 28.8%,53% 29%,54% 37.5%,46.4% 37.5%,45.9% 34%)',origin:'49% 34%'},
  {name:'scoop',clip:'polygon(15% 4%,45% 4%,52% 20%,49% 28%,44% 36%,32% 37%,15% 19%)',origin:'43% 28%'},
];

function rememberStyle(element,property){
  const value=element.style.getPropertyValue(property),priority=element.style.getPropertyPriority(property);
  return()=>value?element.style.setProperty(property,value,priority):element.style.removeProperty(property);
}
function rememberAttribute(element,name){
  const value=element.getAttribute(name);
  return()=>value===null?element.removeAttribute(name):element.setAttribute(name,value);
}
function setTransform(element,value){if(element.style.transform!==value)element.style.transform=value;}
const transform=(x,y,z,rx,ry,rz,scale=1)=>`translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,${z.toFixed(3)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotate(${rz.toFixed(3)}deg) scale(${scale.toFixed(5)})`;

function makeScene(wrapper,definitions){
  const source=wrapper?.querySelector('img');if(!source)return null;
  const restore=[rememberStyle(source,'visibility'),rememberStyle(wrapper,'position'),rememberAttribute(wrapper,'role'),rememberAttribute(wrapper,'aria-label')];
  if(getComputedStyle(wrapper).position==='static')wrapper.style.position='relative';
  const caption=wrapper.querySelector('.art-caption,.mix-art-caption');
  if(caption){restore.push(rememberStyle(caption,'z-index'));caption.style.zIndex='8';}
  const plane=document.createElement('div');plane.dataset.sceneArt='';plane.setAttribute('aria-hidden','true');
  plane.style.cssText='position:absolute;left:0;top:0;pointer-events:none;z-index:1;perspective:900px;transform-style:preserve-3d;overflow:visible;';
  const parts=definitions.map((definition,index)=>{
    const image=document.createElement('img');image.alt='';image.setAttribute('aria-hidden','true');image.draggable=false;image.decoding='async';
    image.src=source.currentSrc||source.src;image.dataset.scenePart=definition.name;
    image.style.cssText=`position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:fill;pointer-events:none;user-select:none;z-index:${index+1};clip-path:${definition.clip};transform-origin:${definition.origin};`;
    plane.append(image);return image;
  });
  wrapper.append(plane);
  let width=0,height=0,disposed=false;
  function layout(){
    if(disposed)return;
    const boxW=source.clientWidth||wrapper.clientWidth||1,boxH=source.clientHeight||wrapper.clientHeight||1;
    const nativeW=source.naturalWidth||Number(source.getAttribute('width'))||1536,nativeH=source.naturalHeight||Number(source.getAttribute('height'))||1024;
    const fit=Math.min(boxW/nativeW,boxH/nativeH);width=nativeW*fit;height=nativeH*fit;
    plane.style.left=`${finite(source.offsetLeft)+(boxW-width)/2}px`;plane.style.top=`${finite(source.offsetTop)+(boxH-height)/2}px`;
    plane.style.width=`${width}px`;plane.style.height=`${height}px`;
    // Keep the original alt in the DOM and expose the same image name while
    // its decorative copies provide the visual movement.
    if(source.complete&&source.naturalWidth>0){source.style.visibility='hidden';wrapper.setAttribute('role','img');wrapper.setAttribute('aria-label',source.alt||'');}
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(layout):null;
  observer?.observe(wrapper);observer?.observe(source);source.addEventListener('load',layout);layout();
  return{plane,parts,get width(){return width;},get height(){return height;},
    dispose(){if(disposed)return;disposed=true;observer?.disconnect();source.removeEventListener('load',layout);plane.remove();for(const reset of restore.reverse())reset();},
  };
}

/**
 * Separate existing illustrations into small, reversible depth movements.
 * Channels are 0..1; time is seconds. The raster sources are never edited.
 */
export function createSceneArt(flavourVisual,mixVisual){
  const flavour=makeScene(flavourVisual,chocolatePieces),mix=makeScene(mixVisual,mixPieces),dots=[];
  if(mix)for(let i=0;i<8;i++){
    const dot=document.createElement('i');dot.dataset.scenePowder=String(i);dot.setAttribute('aria-hidden','true');
    const size=1.6+(i*17%7)*.23;
    dot.style.cssText=`position:absolute;left:0;top:0;width:${size}px;height:${size*1.12}px;background:${i%2?'#955e38':'#704124'};border-radius:43% 57% 48% 52%;pointer-events:none;z-index:3;opacity:0;`;
    mix.plane.append(dot);dots.push(dot);
  }
  let disposed=false;
  return{
    render(state={},time=0){
      if(disposed)return;const t=Math.max(0,finite(time)),p=clamp(state.p),phone=!!state.phone;
      const depth=clamp(state.flavourDepth),pass=Math.sin(Math.PI*depth),small=phone?.60:1,active=p>=.16&&p<=.65;
      if(flavour)flavour.parts.forEach((part,i)=>{
        const d=chocolatePieces[i],ambient=active?Math.sin(t*(.42+i*.057)+i*1.83):0;
        const amount=pass*.82+depth*.18,x=(d.x*amount*2.8+ambient*1.2)*small,y=(d.y*amount*2.4+Math.cos(t*.39+i*1.4)*.8*(active?1:0))*small;
        setTransform(part,transform(x,y,d.z*pass*2.5*small,d.tilt*pass*1.4,-d.tilt*pass*2,d.turn*amount*2.8+ambient*.3,1));
      });
      if(mix){
        // The top-level scoopProgress belongs to the nutrition chapter.
        // Preparation gestures must run inside the visible mix chapter.
        const mixing=clamp(state.mixProgress),scoop=smooth(.05,.88,mixing),pour=Math.sin(Math.PI*scoop),settle=1-smooth(.35,.95,mixing);
        setTransform(mix.parts[0],transform(0,38*settle*small,0,0,0,4.5*settle,1-.018*settle));
        setTransform(mix.parts[1],transform(4*pour*small,18*pour*small,0,0,0,-2.5*pour,1));
        mix.parts[1].style.opacity=smooth(.18,.35,mixing)*(1-smooth(.72,.90,mixing));
        setTransform(mix.parts[2],transform(11*pour*small,-14*pour*small,10*pour,-4*pour,3*pour,24*pour,1));
        dots.forEach((dot,i)=>{
          const age=(mixing-.30-i*.025)/.275,live=age>0&&age<1&&mixing<.75,a=clamp(age);
          const x=mix.width*(.476+(i%3-1)*.006+a*(.014+(i%2)*.006)),y=mix.height*(.309+.128*a*a);
          setTransform(dot,`translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) rotate(${(i*29+a*86).toFixed(3)}deg)`);
          const alpha=live?Math.min(1,a/.14,(1-a)/.18)*.88:0;
          if(dot.style.opacity!==String(alpha))dot.style.opacity=String(alpha);
        });
      }
    },
    dispose(){if(disposed)return;disposed=true;flavour?.dispose();mix?.dispose();},
  };
}
