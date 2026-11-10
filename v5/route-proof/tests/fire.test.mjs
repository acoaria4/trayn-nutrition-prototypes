import test from 'node:test';
import assert from 'node:assert/strict';
import {addSilverWire,buildRouteMesh,classifyAAtlas,createRouteFire,fillCoreGaps} from '../src/fire.js';

test('A atlas removes every neutral source sample while retaining dark-red core and incandescent ridges',()=>{
  const width=4,height=21,data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)data.set([145,2,3,253],(y*width+x)*4);
  data.set([150,149,149,200],(3*width)*4); // Broad-ish gray is charred red.
  data.set([210,208,207,18],(4*width)*4); // Low-alpha neutral atmosphere.
  data.set([247,247,247,250],(10*width)*4); // One-pixel original silver strand.
  data.set([255,180,16,253],(6*width+1)*4); // Narrow saturated hot A ridge.
  data.set([48,1,2,253],(7*width+1)*4); // The substantial charred-red mass.
  for(let y=3;y<18;y++)data.set([248,248,248,250],(y*width+2)*4); // Broad white is not a strand.
  const source=data.slice();classifyAAtlas(data,width,height);
  const pixel=(x,y)=>Array.from(data.slice((y*width+x)*4,(y*width+x)*4+4));
  assert.ok(pixel(0,3)[0]>60&&pixel(0,3)[1]<8&&pixel(0,3)[2]<8);
  assert.equal(pixel(0,4)[3],0);assert.ok(pixel(0,10)[0]>100&&pixel(0,10)[1]<10&&pixel(0,10)[2]<12,'Even a narrow source highlight cannot become a gray patch');
  for(let y=3;y<18;y++){const p=pixel(2,y);assert.ok(p[0]>100&&p[1]<10&&p[2]<12,'Broad pale material becomes red rather than stretched silver');}
  assert.ok(pixel(1,9)[0]>135&&pixel(1,9)[1]<5&&pixel(1,9)[3]===255);
  assert.deepEqual(pixel(1,6),[255,77,15,255],'Original hot ridges retain luminous red/orange contrast without broad yellow');
  assert.deepEqual(pixel(1,7),[48,1,2,255],'The dark-red body keeps its source values and opaque alpha');
  assert.equal(source[(10*width)*4],247,'Classification reads a separate source snapshot');
});

test('silver is restricted to two short wires narrower than .012 of the cross-section and clipped by material alpha',()=>{
  const width=1024,height=192,data=new Uint8ClampedArray(width*height*4);
  for(let i=0;i<data.length;i+=4)data.set([145,2,3,255],i);
  for(let y=0;y<height;y++)data[(y*width+280)*4+3]=0;
  addSilverWire(data,width,height);let columns=0;
  for(let x=0;x<width;x++){
    let bright=0;
    for(let y=0;y<height;y++){const at=(y*width+x)*4;if(data[at+1]>25){bright++;assert.ok(x/1023>.24&&x/1023<.325||x/1023>.64&&x/1023<.695);}}
    assert.ok(bright<=3,'Silver never becomes a broad neutral cloud');if(bright)columns++;
  }
  assert.ok(columns>60&&columns<145);
  for(let y=0;y<height;y++)assert.equal(data[(y*width+280)*4+1],2,'Transparent source cannot acquire a wire');
});

test('missing centre mass receives an irregular dark-red underlayer without altering opaque A or its outer forks',()=>{
  const width=256,height=192,data=new Uint8ClampedArray(width*height*4);
  for(let x=0;x<width;x++)data.set([255,77,15,255],(95*width+x)*4);
  const source=data.slice();fillCoreGaps(data,width,height);
  const widths=[];
  for(let x=0;x<width;x++){
    const centre=(96*width+x)*4;assert.ok(data[centre+3]>=Math.round(.85*255));assert.ok(data[centre]>=25&&data[centre]<65&&data[centre+1]<3&&data[centre+2]<3);
    const opaque=(95*width+x)*4;assert.deepEqual(data.slice(opaque,opaque+4),source.slice(opaque,opaque+4),'Hot opaque source pixels are byte-for-byte unchanged');
    let span=0;
    for(let y=0;y<height;y++){const at=(y*width+x)*4;if(data[at+3]>0)span++;if(y/191<.31||y/191>.69)assert.deepEqual(data.slice(at,at+4),source.slice(at,at+4),'Outer source alpha and fork edges stay untouched');}
    widths.push(span);
  }
  assert.ok(Math.max(...widths)-Math.min(...widths)>5,'Underlayer width is irregular rather than a uniform tube');
  assert.ok(Math.max(...widths)<height*.36);
});

function state(count=40){
  return{routes:[{id:'main',kind:'main',opacity:.87,points:Array.from({length:count},(_,i)=>{const t=i/(count-1);return{x:40+t*900,y:420-240*Math.sin(t*Math.PI),z:t*2-1,u:.2+t*.22,width:65+35*Math.sin(t*8)};})}]};
}

test('the A material follows a genuinely curved route with varying core, attached tongues and continuous global UV',()=>{
  const input=state(),a=buildRouteMesh(input,.2),b=buildRouteMesh(input,1.2);
  assert.ok(a.vertices>input.routes[0].points.length*6);assert.ok(a.vertices<=18_000);assert.ok(a.branches>0&&a.branches<=16);
  assert.ok(a.data.every(Number.isFinite));assert.notDeepEqual(a.data,b.data,'At fixed route, the edges and attached tongues renew');
  const xs=[],ys=[],depths=[],us=[];for(let i=0;i<a.data.length;i+=6){xs.push(a.data[i]);ys.push(a.data[i+1]);us.push(a.data[i+2]);depths.push(a.data[i+4]);assert.ok(a.data[i+5]>=0&&a.data[i+5]<=1);}
  assert.ok(Math.max(...ys)-Math.min(...ys)>200);assert.ok(Math.min(...depths)<0&&Math.max(...depths)>0);
  assert.ok(Math.min(...us)>=.2*4.5-1e-6&&Math.max(...us)<2.3);
  assert.deepEqual(input,state(),'Rendering does not rewrite the authored route');
});

test('route batching bounds large inputs and ignores invisible routes',()=>{
  assert.equal(buildRouteMesh({routes:[]}).vertices,0);
  assert.equal(buildRouteMesh({routes:[{...state().routes[0],opacity:0}]}).vertices,0);
  const input=state(10_000);input.routes[0].points[3].x=NaN;
  const desktop=buildRouteMesh(input,.5,false),phone=buildRouteMesh(input,.5,true);
  assert.ok(desktop.vertices<=18_000&&phone.vertices<desktop.vertices);assert.ok(desktop.data.every(Number.isFinite));
  const storage=new Float32Array(600);assert.ok(buildRouteMesh(input,0,false,storage).data.byteLength<=storage.byteLength);
});

function environment(t,options={}){
  const original=new Map(['document','Image','devicePixelRatio'].map(key=>[key,{own:Object.hasOwn(globalThis,key),value:globalThis[key]}]));
  const images=[],stats=[],canvases=[];let next=0;
  function context(){
    const record={draws:[],uploads:[],updates:[],deleted:{buffer:0,program:0,texture:0,shader:0},uniforms:new Map()};stats.push(record);
    const gl={};for(const name of['VERTEX_SHADER','FRAGMENT_SHADER','COMPILE_STATUS','LINK_STATUS','ARRAY_BUFFER','DYNAMIC_DRAW','FLOAT','TEXTURE0','TEXTURE_2D','TEXTURE_MIN_FILTER','TEXTURE_MAG_FILTER','LINEAR','TEXTURE_WRAP_S','TEXTURE_WRAP_T','CLAMP_TO_EDGE','UNPACK_FLIP_Y_WEBGL','UNPACK_PREMULTIPLY_ALPHA_WEBGL','BLEND','ONE','ONE_MINUS_SRC_ALPHA','DEPTH_TEST','RGBA','UNSIGNED_BYTE','COLOR_BUFFER_BIT','TRIANGLES'])gl[name]=++next;
    Object.assign(gl,{
      createShader:()=>({}),shaderSource(){},compileShader(){},getShaderParameter:()=>true,createProgram:()=>({}),attachShader(){},linkProgram(){},getProgramParameter:()=>true,createBuffer:()=>({}),createTexture:()=>({}),useProgram(){},bindBuffer(){},bufferData(){},getAttribLocation:()=>0,enableVertexAttribArray(){},vertexAttribPointer(){},getUniformLocation:(program,name)=>name,activeTexture(){},bindTexture(){},texParameteri(){},pixelStorei(){},enable(){},blendFuncSeparate(){},disable(){},clearColor(){},viewport(){},clear(){},
      uniform1i(name,value){record.uniforms.set(name,value);},uniform1f(name,value){assert.ok(Number.isFinite(value));record.uniforms.set(name,value);},uniform2f(name,...values){assert.ok(values.every(Number.isFinite));record.uniforms.set(name,values);},
      texImage2D(...args){record.uploads.push(args);},bufferSubData(target,offset,data){if(options.uploadFailure)throw new Error('dynamic route failure');record.updates.push(data.slice());},drawArrays(...args){record.draws.push({args,uniforms:new Map(record.uniforms)});},
      deleteShader(){record.deleted.shader++;},deleteProgram(){record.deleted.program++;},deleteBuffer(){record.deleted.buffer++;},deleteTexture(){record.deleted.texture++;},
    });return gl;
  }
  function flat(){return{draws:0,drawImage(){this.draws++;},getImageData(x,y,w,h){const data=new Uint8ClampedArray(w*h*4);for(let i=0;i<data.length;i+=4){data[i]=150;data[i+1]=2;data[i+2]=3;data[i+3]=230;}return{data};},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)};},putImageData(){},setTransform(){},clearRect(){},save(){},restore(){},translate(){},rotate(){}};}
  function canvas(){const listeners=new Map(),gl=context(),two=flat(),value={width:1,height:1,dataset:{},gl,two,listeners,getContext(kind){return kind==='webgl'?(options.noWebGL?null:gl):two;},addEventListener(name,fn){listeners.set(name,fn);},removeEventListener(name){listeners.delete(name);}};canvases.push(value);return value;}
  const back=canvas(),front=canvas();globalThis.devicePixelRatio=3;globalThis.document={createElement:canvas};globalThis.Image=class{constructor(){this.width=64;this.height=48;images.push(this);}set src(value){this.source=value;}};
  let fire;t.after(()=>{fire?.dispose();for(const[key,value]of original){if(value.own)globalThis[key]=value.value;else delete globalThis[key];}});
  return{stats,back,front,images,make(){const events={ready:0,errors:[]};fire=createRouteFire(back,front,{onReady(){events.ready++;},onError(error){events.errors.push(error);}});return{fire,events,image:images.at(-1)};}};
}

test('one original-A atlas upload per depth pass, one batch draw per pass, bounded DPR and idempotent cleanup',t=>{
  const env=environment(t),{fire,image,events}=env.make();assert.match(image.source,/route-proof\/assets\/fiery-slipstream\.png$/);
  assert.equal(fire.render(state(),1280,720,0),false);image.onload();assert.equal(events.ready,1);assert.deepEqual(events.errors,[]);
  for(const time of[.1,.4,.9])assert.equal(fire.render(state(),1280,720,time),true);
  for(let i=0;i<2;i++){const stats=env.stats[i];assert.equal(stats.uploads.length,1);assert.equal(stats.draws.length,3);assert.equal(stats.updates.length,3);assert.ok(stats.updates.every(data=>data.byteLength<=18_000*6*4));assert.ok(stats.draws.every(draw=>draw.args[0]===env.back.gl.TRIANGLES||draw.args[0]===env.front.gl.TRIANGLES));assert.equal(stats.draws.at(-1).uniforms.get('u_front'),i);}
  assert.equal(env.back.width,1664);assert.equal(env.back.height,936);assert.equal(env.back.dataset.passes,'back');assert.equal(env.front.dataset.passes,'front');assert.equal(env.back.dataset.ready,'true');
  fire.render(state(),7680,4320,1);assert.ok(env.back.width*env.back.height<1_904_000);
  fire.dispose();fire.dispose();for(const stats of env.stats.slice(0,2))assert.deepEqual(stats.deleted,{buffer:1,program:1,texture:1,shader:2});assert.equal(env.back.listeners.size,0);assert.equal(fire.render(state(),1,1,0),false);
});

test('context loss reports once and prevents subsequent route draws',t=>{
  const env=environment(t),{fire,image,events}=env.make();image.onload();fire.render(state(),800,600,.4);
  let prevented=false;env.front.listeners.get('webglcontextlost')({preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.equal(events.errors.length,1);assert.equal(fire.render(state(),800,600,.5),false);image.onerror();assert.equal(events.errors.length,1);
  assert.equal(env.front.dataset.ready,'false');for(const stats of env.stats.slice(0,2))assert.equal(stats.deleted.buffer,1);
});

test('the bounded 2D fallback uses the same A atlas when WebGL is unavailable',t=>{
  const env=environment(t,{noWebGL:true}),{fire,image,events}=env.make();image.onload();assert.equal(events.ready,1);
  assert.equal(fire.render(state(),390,845,.6),true);assert.equal(env.back.dataset.renderer,'2d-a-atlas-fallback');assert.ok(env.back.two.draws>0&&env.front.two.draws>0);assert.equal(env.stats[0].draws.length,0);
});

test('failed dynamic upload releases both passes and signals the static fallback',t=>{
  const env=environment(t,{uploadFailure:true}),{fire,image,events}=env.make();image.onload();assert.equal(fire.render(state(),800,600,.2),false);assert.equal(events.errors.length,1);for(const stats of env.stats.slice(0,2)){assert.equal(stats.draws.length,0);assert.equal(stats.deleted.buffer,1);}
});
