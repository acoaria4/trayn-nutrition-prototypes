import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneArt } from '../src/a-scene-art.js';

const camel=name=>name.replace(/-([a-z])/g,(_,letter)=>letter.toUpperCase());
function style(){const priorities=new Map();return{
  getPropertyValue(name){return this[camel(name)]||'';},getPropertyPriority(name){return priorities.get(name)||'';},
  setProperty(name,value,priority=''){this[camel(name)]=value;priorities.set(name,priority);},
  removeProperty(name){delete this[camel(name)];priorities.delete(name);},
};}
function element(tag){return{tagName:tag,style:style(),dataset:{},attributes:new Map(),children:[],events:new Map(),
  setAttribute(name,value){this.attributes.set(name,String(value));},getAttribute(name){return this.attributes.get(name)??null;},removeAttribute(name){this.attributes.delete(name);},
  append(child){child.parent=this;this.children.push(child);},remove(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this);this.parent=null;},
  addEventListener(name,handler){this.events.set(name,handler);},removeEventListener(name,handler){if(this.events.get(name)===handler)this.events.delete(name);},
};}
function wrapper(name){
  const box=element('div'),image=element('img'),caption=element('span');
  box.clientWidth=300;box.clientHeight=240;
  Object.assign(image,{src:`https://example.test/${name}.png`,currentSrc:`https://example.test/${name}.png`,alt:`Original ${name} illustration`,naturalWidth:1536,naturalHeight:1024,complete:true,clientWidth:300,clientHeight:240,offsetLeft:0,offsetTop:0});
  image.style.setProperty('visibility','visible','important');caption.style.zIndex='5';box.setAttribute('role','group');box.setAttribute('aria-label','Original group');
  box.append(image);box.append(caption);box.querySelector=selector=>selector==='img'?image:caption;
  return{box,image,caption};
}
function environment(t){
  const keys=['document','getComputedStyle','ResizeObserver'],saved=keys.map(key=>[key,Object.hasOwn(globalThis,key),globalThis[key]]),observers=[];
  globalThis.document={createElement:element};globalThis.getComputedStyle=node=>({position:node.style.position||'static'});
  globalThis.ResizeObserver=class{constructor(callback){this.callback=callback;this.targets=[];this.disconnected=false;observers.push(this);}observe(target){this.targets.push(target);}disconnect(){this.disconnected=true;}};
  t.after(()=>{for(const[key,own,value]of saved){if(own)globalThis[key]=value;else delete globalThis[key];}});
  return observers;
}
const scenePlane=box=>box.children.find(child=>Object.hasOwn(child.dataset,'sceneArt'));
const part=(box,name)=>scenePlane(box).children.find(child=>child.dataset.scenePart===name);
const rotation=node=>Number(node.style.transform.match(/ rotate\((-?[\d.]+)deg\)/)?.[1]);

test('preparation tilt and powder remain visible after the nutrition scoop chapter has finished',t=>{
  environment(t);const flavour=wrapper('chocolate'),mix=wrapper('preparation'),art=createSceneArt(flavour.box,mix.box);t.after(()=>art.dispose());
  art.render({p:.55,phone:false,scoopProgress:1,mixProgress:0,flavourDepth:1},1);
  assert.equal(rotation(part(mix.box,'scoop')),0,'Nutrition progress must not finish a preparation gesture early');
  art.render({p:.63,phone:false,scoopProgress:1,mixProgress:.32,flavourDepth:1},1);
  assert.ok(rotation(part(mix.box,'scoop'))>5,'The scoop should still be visibly tilting as the mix scene arrives');
  art.render({p:.69,phone:false,scoopProgress:1,mixProgress:.5,flavourDepth:1},1);
  assert.ok(scenePlane(mix.box).children.some(node=>Object.hasOwn(node.dataset,'scenePowder')&&Number(node.style.opacity)>0),'Symbolic powder should fall during preparation');
  art.render({p:.82,phone:false,scoopProgress:1,mixProgress:1,flavourDepth:1},1);
  assert.equal(rotation(part(mix.box,'scoop')),0);assert.equal(rotation(part(mix.box,'glass')),0);
  assert.ok(scenePlane(mix.box).children.filter(node=>Object.hasOwn(node.dataset,'scenePowder')).every(node=>Number(node.style.opacity)===0));
});

test('layering preserves source bytes/alt and restores native semantics, caption and layout on disposal',t=>{
  const observers=environment(t),flavour=wrapper('chocolate'),mix=wrapper('preparation'),art=createSceneArt(flavour.box,mix.box);
  assert.equal(flavour.image.style.visibility,'hidden');assert.equal(flavour.image.alt,'Original chocolate illustration');
  assert.equal(flavour.box.getAttribute('aria-label'),flavour.image.alt);assert.equal(flavour.caption.style.zIndex,'8');
  const plane=scenePlane(flavour.box);assert.equal(plane.style.width,'300px');assert.equal(plane.style.height,'200px');assert.equal(plane.style.top,'20px','The source plane must preserve contain letterboxing');
  assert.ok(plane.children.every(node=>node.src===flavour.image.src&&node.style.cssText.includes('clip-path:polygon(')));
  art.render({p:.3,phone:true,flavourDepth:.5,mixProgress:0},2);
  assert.ok(plane.children.every(node=>!node.style.transform.includes('NaN')));
  art.dispose();art.dispose();
  for(const item of [flavour,mix]){
    assert.equal(item.box.children.length,2);assert.equal(item.image.style.visibility,'visible');assert.equal(item.image.style.getPropertyPriority('visibility'),'important');
    assert.equal(item.box.getAttribute('role'),'group');assert.equal(item.box.getAttribute('aria-label'),'Original group');assert.equal(item.caption.style.zIndex,'5');assert.equal(item.image.events.size,0);
  }
  assert.ok(observers.every(observer=>observer.disconnected));
});
