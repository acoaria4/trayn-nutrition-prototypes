import test from 'node:test';
import assert from 'node:assert/strict';
import {createFireMaterial,FIRE_PADDING} from '../src/a-fire-material.js';

function environment(t,options={}){
  const original=new Map(['document','Image','devicePixelRatio'].map(key=>[key,{own:Object.hasOwn(globalThis,key),value:globalThis[key]}]));
  const stats={draws:[],uploads:[],allocations:[],updates:[],uniforms:new Map(),viewports:[],deleted:{shader:[],program:[],buffer:[],texture:[]}},images=[],listeners=new Map(),bound=new Map();
  let next=1;
  const gl={
    VERTEX_SHADER:1,FRAGMENT_SHADER:2,COMPILE_STATUS:3,LINK_STATUS:4,ARRAY_BUFFER:5,STATIC_DRAW:6,FLOAT:7,TEXTURE0:8,TEXTURE_2D:9,TEXTURE_MIN_FILTER:10,TEXTURE_MAG_FILTER:11,LINEAR:12,TEXTURE_WRAP_S:13,TEXTURE_WRAP_T:14,CLAMP_TO_EDGE:15,UNPACK_FLIP_Y_WEBGL:16,UNPACK_PREMULTIPLY_ALPHA_WEBGL:17,BLEND:18,DEPTH_TEST:19,RGBA:20,UNSIGNED_BYTE:21,COLOR_BUFFER_BIT:22,TRIANGLES:23,ELEMENT_ARRAY_BUFFER:24,DYNAMIC_DRAW:25,UNSIGNED_SHORT:26,
    createShader:type=>({id:next++,type}),shaderSource(shader,source){shader.source=source;},compileShader(){},getShaderParameter:shader=>!(options.compileFailure&&shader.type===2),getShaderInfoLog:()=> 'test compilation failure',
    createProgram:()=>({id:next++}),attachShader(){},linkProgram(){},getProgramParameter:()=>!options.linkFailure,getProgramInfoLog:()=> 'test link failure',
    createBuffer:()=>({id:next++}),createTexture:()=>({id:next++}),useProgram(){},bindBuffer(target,buffer){bound.set(target,buffer);},
    bufferData(target,data,usage){stats.allocations.push({target,buffer:bound.get(target),data:data.slice(),usage});},
    bufferSubData(target,offset,data){if(options.meshUploadFailure)throw new Error('test mesh upload failure');stats.updates.push({target,buffer:bound.get(target),offset,data:data.slice()});},
    getAttribLocation:(program,name)=>name==='a_position'?0:1,enableVertexAttribArray(){},vertexAttribPointer(){},
    getUniformLocation:(program,name)=>name,activeTexture(){},bindTexture(){},texParameteri(){},pixelStorei(){},disable(){},clearColor(){},
    texImage2D(...args){if(options.uploadFailure)throw new Error('test upload failure');stats.uploads.push(args);},
    uniform1i(name,value){stats.uniforms.set(name,value);},uniform1f(name,value){assert.ok(Number.isFinite(value));stats.uniforms.set(name,value);},uniform2f(name,...values){assert.ok(values.every(Number.isFinite));stats.uniforms.set(name,values);},
    viewport(...args){stats.viewports.push(args);},clear(){},drawElements(...args){stats.draws.push({args,index:bound.get(gl.ELEMENT_ARRAY_BUFFER),uniforms:new Map(stats.uniforms)});},
    deleteShader(resource){stats.deleted.shader.push(resource);},deleteProgram(resource){stats.deleted.program.push(resource);},deleteBuffer(resource){stats.deleted.buffer.push(resource);},deleteTexture(resource){stats.deleted.texture.push(resource);},
  };
  const canvas={width:0,height:0,dataset:{},getContext(name,attributes){assert.equal(name,'webgl');assert.equal(attributes.alpha,true);assert.equal(attributes.premultipliedAlpha,false);return options.noContext?null:gl;},addEventListener(name,listener){listeners.set(name,listener);},removeEventListener(name,listener){assert.equal(listeners.get(name),listener);listeners.delete(name);}};
  globalThis.document={createElement(name){assert.equal(name,'canvas');return canvas;}};
  globalThis.devicePixelRatio=2;
  globalThis.Image=class{constructor(){this.width=1536;this.height=1024;images.push(this);}set src(value){this.source=value;}};
  let material;
  t.after(()=>{material?.dispose();for(const[key,value]of original){if(value.own)globalThis[key]=value.value;else delete globalThis[key];}});
  return{canvas,gl,stats,images,listeners,make(){const events={ready:0,errors:[]};material=createFireMaterial(()=>events.ready++,error=>events.errors.push(error));return{material,events,image:images.at(-1)};}};
}

test('live A uploads its original texture once and draws one indexed moving mesh per frame',t=>{
  const env=environment(t),{material,image,events}=env.make();
  assert.equal(material.canvas,env.canvas);assert.match(image.source,/\/assets\/fiery-slipstream\.png$/);
  assert.equal(material.render(0,900,600),false);assert.equal(env.stats.draws.length,0);
  image.onload();assert.equal(events.ready,1);assert.deepEqual(events.errors,[]);assert.equal(env.stats.uploads.length,1);
  assert.equal(env.stats.uploads[0].at(-1),image);assert.deepEqual(env.stats.uniforms.get('u_texel'),[1/1536,1/1024]);
  const state={p:.67,art:{width:500,height:500/1.5}};
  for(const time of[0,.1,.2,.5])assert.equal(material.render(time,900,600,.8,false,state),true);
  assert.equal(env.stats.draws.length,4);assert.equal(env.stats.uploads.length,1,'Source pixels are never uploaded again');
  assert.deepEqual(env.stats.draws.map(draw=>draw.uniforms.get('u_time')),[0,.1,.2,.5]);
  for(const draw of env.stats.draws){assert.deepEqual(draw.args,[env.gl.TRIANGLES,2304,env.gl.UNSIGNED_SHORT,0]);assert.equal(draw.uniforms.get('u_energy'),.8);}
  assert.equal(env.stats.allocations.length,3,'Positions, source UVs and triangle indices each allocate once');
  const position=env.stats.allocations.find(entry=>entry.usage===env.gl.DYNAMIC_DRAW),uv=env.stats.allocations.find(entry=>entry.target===env.gl.ARRAY_BUFFER&&entry.usage===env.gl.STATIC_DRAW),index=env.stats.allocations.find(entry=>entry.target===env.gl.ELEMENT_ARRAY_BUFFER);
  assert.ok(position&&uv&&index);assert.equal(uv.data.length,425*2);assert.equal(index.data.length,2304);
  assert.ok(index.data.every(i=>i<425));
  assert.equal(env.stats.updates.length,4);
  for(const update of env.stats.updates){assert.equal(update.buffer,position.buffer);assert.equal(update.offset,0);assert.equal(update.data.byteLength,3400);assert.ok(update.data.every(n=>Number.isFinite(n)&&Math.abs(n)<=1));}
  for(const draw of env.stats.draws)assert.equal(draw.index,index.buffer);
  assert.notDeepEqual(env.stats.updates[0].data,env.stats.updates[3].data,'The silhouette moves at fixed scroll, beyond shader colour changes');
  assert.equal(material.padding,.30);assert.equal(FIRE_PADDING,.30);assert.ok(material.shape.tip);assert.ok(material.shape.activity>=0&&material.shape.activity<=1);
});

test('padded mesh preserves initial registration and pinned connector, then restores exactly after live movement',t=>{
  const env=environment(t),{material,image}=env.make();image.onload();
  const state={p:.67,art:{width:500,height:500/1.5}},span=1+2*FIRE_PADDING;
  const uv=env.stats.allocations.find(entry=>entry.target===env.gl.ARRAY_BUFFER&&entry.usage===env.gl.STATIC_DRAW).data;
  const unmap=positions=>Array.from(positions,(value,i)=>(i%2?(1-value)/2:(value+1)/2)*span-FIRE_PADDING);
  assert.equal(material.render(.2,500,500/1.5,0,false,state),true);
  const identity=env.stats.updates.at(-1).data;
  const recovered=unmap(identity);for(let i=0;i<uv.length;i++)assert.ok(Math.abs(recovered[i]-uv[i])<1e-6);
  material.render(.7,500,500/1.5,0,false,state);assert.equal(env.stats.updates.length,1,'Unchanged initial pose does not upload again');
  material.render(.7,500,500/1.5,1,false,state);
  const moving=env.stats.updates.at(-1).data,movedUV=unmap(moving);let largestShift=0;
  for(let i=0;i<uv.length;i+=2){
    if(uv[i]<=.28){assert.equal(moving[i],identity[i]);assert.equal(moving[i+1],identity[i+1]);}
    largestShift=Math.max(largestShift,Math.hypot(movedUV[i]-uv[i],movedUV[i+1]-uv[i+1]));
  }
  assert.ok(largestShift>.08,'Body and forks articulate by a visible fraction of the source image');
  assert.ok(movedUV.some((value,i)=>i%2&&value<0),'Expanded plane contains forks lifted above the original image bounds');
  material.render(.7,500,500/1.5,0,false,state);assert.deepEqual(env.stats.updates.at(-1).data,identity);
  const uploads=env.stats.updates.length;material.render(1,500,500/1.5,0,false,state);assert.equal(env.stats.updates.length,uploads);
});

test('source-coordinate material keeps its 3:2 shape and allocation budget at phone and 4K sizes',t=>{
  const env=environment(t),{material,image}=env.make();image.onload();
  material.render(1,3840,2560,1,false);
  assert.equal(env.canvas.width,900);assert.equal(env.canvas.height,600);assert.ok(env.canvas.width*env.canvas.height<=600_000);
  material.render(1,3840,2560,1,true);
  assert.equal(env.canvas.width,640);assert.equal(env.canvas.height,427);assert.ok(env.canvas.width*env.canvas.height<=274_000);
  material.render(1,120,80,1,true);
  assert.equal(env.canvas.width,259);assert.equal(env.canvas.height,173,'Padded output retains the source core pixel density');
  for(const [time,width,height,energy]of[[NaN,NaN,Infinity,NaN],[-8,-10,-20,-1],[Infinity,0,0,8]]){
    assert.equal(material.render(time,width,height,energy),true);
    assert.ok(env.canvas.width>=3&&env.canvas.height>=2&&env.canvas.width*env.canvas.height<=600_000);
    const draw=env.stats.draws.at(-1);assert.ok(Number.isFinite(draw.uniforms.get('u_time')));assert.ok(draw.uniforms.get('u_energy')>=0&&draw.uniforms.get('u_energy')<=1);
  }
});

test('closing retraction masks the articulated source arc while the approved opening keeps its original reveal',t=>{
  const env=environment(t),{material,image}=env.make();image.onload();
  material.render(.7,500,500/1.5,1,false,{p:.98,reach:.3});
  let values=env.stats.draws.at(-1).uniforms;
  assert.equal(values.get('u_maskFront'),1);assert.ok(Number.isFinite(values.get('u_frontAngle')));
  const first=values.get('u_frontAngle');
  material.render(.8,500,500/1.5,1,false,{p:.99,reach:.2});
  values=env.stats.draws.at(-1).uniforms;assert.ok(values.get('u_frontAngle')>first,'Retreat moves the cut back toward the source');
  material.render(.9,500,500/1.5,0,false,{p:.2,reach:.4});
  assert.equal(env.stats.draws.at(-1).uniforms.get('u_maskFront'),0);
});

test('texture failure and lost GPU context return control to the unchanged 2D fallback',t=>{
  const env=environment(t),{material,image,events}=env.make();image.onload();assert.equal(material.render(0,600,400),true);
  let prevented=false;env.listeners.get('webglcontextlost')({preventDefault(){prevented=true;}});
  assert.equal(prevented,true);assert.equal(events.errors.length,1);assert.equal(material.render(1,600,400),false);
  image.onerror();assert.equal(events.errors.length,1,'Failure reports once even if image/context fail together');
  assert.equal(env.canvas.dataset.material,'original-a-fallback');
});

test('texture upload failure reports the unavailable live material without drawing',t=>{
  const env=environment(t,{uploadFailure:true}),{material,image,events}=env.make();image.onload();
  assert.equal(events.ready,0);assert.equal(events.errors.length,1);assert.equal(material.render(0,900,600),false);assert.equal(env.stats.draws.length,0);
});

test('a dynamic mesh upload failure releases GPU resources and returns the static fallback',t=>{
  const env=environment(t,{meshUploadFailure:true}),{material,image,events}=env.make();image.onload();
  assert.equal(material.render(.2,600,400,1),false);assert.equal(events.errors.length,1);assert.equal(env.stats.draws.length,0);
  assert.equal(env.canvas.dataset.material,'original-a-fallback');assert.equal(env.stats.deleted.buffer.length,3);
  assert.equal(env.stats.deleted.program.length,1);assert.equal(env.stats.deleted.texture.length,1);
  material.dispose();assert.equal(env.stats.deleted.buffer.length,3,'Failed allocations are not deleted twice');
});

test('disposal releases each GPU allocation once and ignores late source callbacks',t=>{
  const env=environment(t),{material,image,events}=env.make(),lateLoad=image.onload;
  material.dispose();material.dispose();lateLoad();
  assert.equal(events.ready,0);assert.equal(image.onload,null);assert.equal(image.onerror,null);assert.equal(env.listeners.size,0);
  assert.equal(material.render(1,900,600),false);
  assert.equal(env.stats.deleted.shader.length,2);assert.equal(env.stats.deleted.program.length,1);assert.equal(env.stats.deleted.buffer.length,3);assert.equal(env.stats.deleted.texture.length,1);
  assert.ok(env.canvas.width*env.canvas.height<10);
});

for(const [name,options]of[['missing WebGL',{noContext:true}],['shader compilation failure',{compileFailure:true}],['program link failure',{linkFailure:true}]]){
  test(`${name} safely declines the optional live layer`,t=>{
    const env=environment(t,options),{material}=env.make();assert.equal(material,null);assert.equal(env.images.length,0);assert.equal(env.stats.draws.length,0);
    if(options.compileFailure||options.linkFailure)assert.equal(env.stats.deleted.shader.length,2);
    if(options.linkFailure)assert.equal(env.stats.deleted.program.length,1);
  });
}
