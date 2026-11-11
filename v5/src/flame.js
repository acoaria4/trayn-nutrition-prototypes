import { buildFireEmitters } from './fire-emission.js';

const vertexSource=`
attribute vec2 a_position;
attribute vec2 a_uv;
attribute vec4 a_info;
uniform vec2 u_resolution;
varying vec2 v_uv;
varying vec4 v_info;
varying vec2 v_screen;
void main(){
  vec2 clip=a_position/u_resolution*2.-1.;
  gl_Position=vec4(clip*vec2(1.,-1.),0.,1.);
  v_uv=a_uv;v_info=a_info;v_screen=a_position;
}`;

// Every envelope is an upright ignition plume, never a coloured tube along
// the curve. The route supplies roots; buoyancy supplies the fire silhouette.
const fragmentSource=`
precision highp float;
varying vec2 v_uv;
varying vec4 v_info;
varying vec2 v_screen;
uniform float u_clock;
uniform float u_opacity;
uniform sampler2D u_flames;
uniform float u_hasFlames;
uniform vec4 u_protect[4];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
}
float turbulence(vec2 p){return noise(p)*.56+noise(p*2.07+9.1)*.29+noise(p*4.13+2.7)*.15;}
void main(){
  float x=v_uv.x,y=v_uv.y,seed=v_info.x*31.7,time=u_clock;
  // All transport rises in screen space, irrespective of the route tangent.
  vec2 gas=vec2(x*2.15+seed,y*4.4-time*(2.2+v_info.x*.8));
  float large=turbulence(gas);
  float curl=noise(vec2(y*3.8-time*1.4,seed+4.1))-.5;
  float centre=curl*y*.60+sin(y*5.4-time*3.1+seed)*y*.10;
  float high=.73+.10*sin(time*(2.3+v_info.x)+seed)+.13*noise(vec2(x*3.1+seed,time*1.7));
  float density=high-y-abs(x-centre)*(1.12-y*.34)+(large-.5)*(.17+y*.76);
  // The upper gas repeatedly pinches into separate rising tips and wisps.
  float tear=noise(vec2(x*4.8+seed,y*7.8-time*3.2));
  density-=smoothstep(.40,.90,y)*max(0.,tear-.48)*.53;
  float alpha=smoothstep(-.035,.055,density);
  alpha*=smoothstep(0.,.055,y)*(1.-smoothstep(.91,1.,y));
  float heat=clamp(large*.85+(1.-y)*.20,0.,1.);
  vec3 colour=mix(vec3(.43,.001,.003),vec3(1.,.025,.007),smoothstep(.20,.82,heat));
  // Dense, irregular hot cores emit light. There is no radial gloss, rim
  // reflection or highlight running around the perimeter of a continuous band.
  float inside=.36-y*1.16-abs(x-centre*.44)*.83+(large-.5)*.18;
  float hot=smoothstep(.025,.15,inside)*smoothstep(.43,.72,large);
  colour=mix(colour,vec3(1.,.97,.91),hot*.94);
  if(u_hasFlames>.5){
    // Four real branching flame silhouettes, independently warped by rising
    // turbulence. Local UV travel never crosses an atlas cell boundary.
    float variant=floor(fract(v_info.x*17.31)*4.);
    vec2 cell=vec2(mod(variant,2.),floor(variant/2.));
    float tailSize=mix(1.,.27,smoothstep(.58,.84,v_info.y));
    float stretch=(.92+.07*sin(time*(2.1+v_info.x)+seed))*tailSize;
    float riseY=y/stretch;
    float sway=(large-.5)*.17*y+sin(y*5.1-time*2.8+seed)*.045*y;
    vec2 local=vec2(.14+.72*(.5+(x-sway)/tailSize*.5),.045+.91*(riseY+(tear-.5)*.055*y*(1.-y)));
    local=clamp(local,vec2(.025),vec2(.975));
    vec4 flame=texture2D(u_flames,(cell+local)*.5);
    float erosion=1.-smoothstep(.70,.93,tear)*smoothstep(.48,.94,y)*.65;
    alpha=smoothstep(.10,.56,flame.a)*erosion;
    float raggedBase=.035+.13*noise(vec2(x*6.5+seed,time*2.7));
    alpha*=smoothstep(raggedBase,raggedBase+.09,y)*(1.-smoothstep(.94,1.,riseY));
    // Saturate the coloured gas to TRAYN scarlet. Only genuinely white-hot
    // cores retain white; pale pink/orange pixels never become a broad wash.
    float brightness=.20+.80*pow(flame.r,1.4);
    colour=vec3(brightness,.006+brightness*.014,.009+brightness*.009);
    float white=smoothstep(.20,.62,min(flame.g,flame.b))*smoothstep(.32,.75,flame.a);
    colour=mix(colour,vec3(1.,.99,.97),white);
  }
  // The first exposed ignition is dominant. The far end resolves into embers,
  // rather than a repeated row of campfires around the complete old ring.
  // Two small independently aged embers rise through the same cleared quad.
  // Their whole travel is contained by the measured emission envelope.
  for(int i=0;i<2;i++){
    float id=float(i),age=fract(time*(.53+v_info.x*.31)+v_info.x*7.7+id*.41);
    float ex=(noise(vec2(seed+id,time*.4))-.5)*.90+sin(age*5.+seed)*.16;
    float ey=.24+age*.72;
    vec2 delta=vec2((x-ex)*max(1.,v_info.z),(y-ey)*max(1.,v_info.w));
    float spark=(1.-smoothstep(.7,1.8,length(delta)))*smoothstep(.05,.19,age)*(1.-smoothstep(.76,1.,age));
    colour=mix(colour,vec3(1.,.83,.75),spark);
    alpha=max(alpha,spark*.96);
  }
  alpha*=u_opacity;
  for(int i=0;i<4;i++){
    vec4 r=u_protect[i];
    if(v_screen.x>r.x&&v_screen.x<r.z&&v_screen.y>r.y&&v_screen.y<r.w)alpha=0.;
  }
  if(alpha<.006)discard;
  gl_FragColor=vec4(colour*alpha,alpha);
}`;

function emissionMesh(emitters,target){
  const length=emitters.length*6*8,vertices=target?.length===length?target:new Float32Array(length);
  let at=0;
  for(const plume of emitters){
    for(const [x,y] of [[-1,0],[1,0],[-1,1],[-1,1],[1,0],[1,1]]){
      vertices[at++]=plume.x+x*plume.width;vertices[at++]=plume.y-y*plume.height;
      vertices[at++]=x;vertices[at++]=y;vertices[at++]=plume.seed;vertices[at++]=plume.u;
      vertices[at++]=plume.width;vertices[at++]=plume.height;
    }
  }
  return vertices;
}

export function createFlame(canvas,onReady=()=>{}){
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!gl)return null;
  const shaders=[];
  function shader(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);throw new Error('Fire shader compilation failed.');}
    shaders.push(s);return s;
  }
  const program=gl.createProgram();
  try{
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Fire linking failed.');
  }catch{for(const s of shaders)gl.deleteShader(s);gl.deleteProgram(program);return null;}
  const buffer=gl.createBuffer(),protectedAreas=new Float32Array(16);
  const locations=Object.fromEntries(['u_resolution','u_clock','u_opacity','u_flames','u_hasFlames','u_protect[0]'].map(name=>[name,gl.getUniformLocation(program,name)]));
  const position=gl.getAttribLocation(program,'a_position'),uv=gl.getAttribLocation(program,'a_uv'),info=gl.getAttribLocation(program,'a_info');
  gl.useProgram(program);for(const index of [position,uv,info])gl.enableVertexAttribArray(index);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let lastSize='',disposed=false,lastGeometry=null,vertices=null,bytes=0,emitterCount=0;
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([230,0,0,0]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(locations.u_flames,0);gl.uniform1f(locations.u_hasFlames,0);
  const image=new Image();image.decoding='async';
  image.onload=()=>{if(disposed||gl.isContextLost())return;gl.useProgram(program);gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1f(locations.u_hasFlames,1);canvas.dataset.material='buoyant-fire-ready';onReady();};
  image.onerror=()=>{canvas.dataset.material='buoyant-fire-fallback';onReady();};
  image.src=new URL('../assets/fire-plumes-v14.png',import.meta.url).href;
  canvas.dataset.material='buoyant-fire-loading';queueMicrotask(()=>{if(!disposed)onReady();});
  return{
    render(state,width,height){
      if(disposed||gl.isContextLost())return;
      const dpr=Math.min(devicePixelRatio||1,state.phone?1.25:1.5),size=[Math.round(width*dpr),Math.round(height*dpr)];
      const resized=lastSize!==size.join(',');
      if(resized){canvas.width=size[0];canvas.height=size[1];gl.viewport(0,0,...size);lastSize=size.join(',');}
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      if(state.fireOpacity<.001||state.reach<=.00001)return;
      gl.useProgram(program);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.uniform2f(locations.u_resolution,width,height);
      gl.uniform1f(locations.u_clock,.73+(Number.isFinite(state.flowPhase)?state.flowPhase:0)*.5);
      gl.uniform1f(locations.u_opacity,state.fireOpacity);
      protectedAreas.fill(0);(state.protectedRects||[]).slice(0,4).forEach((r,i)=>protectedAreas.set(r,i*4));gl.uniform4fv(locations['u_protect[0]'],protectedAreas);
      const geometry=[state.streamSamples,state.points,state.pack,state.phase,state.reach,state.fireWidth,state.phone,state.flameObstacles,state.flameBoundary,width,height];
      const upload=resized||!lastGeometry||geometry.some((value,i)=>value!==lastGeometry[i]);
      if(upload){const emitters=buildFireEmitters(state,width,height,state.flameObstacles||[],state.flameBoundary);vertices=emissionMesh(emitters,vertices);emitterCount=emitters.length;}
      lastGeometry=geometry;canvas.dataset.flameEmitters=String(emitterCount);canvas.dataset.flameDraws=emitterCount?'1':'0';
      if(!vertices.length)return;
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      if(bytes!==vertices.byteLength){gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);bytes=vertices.byteLength;}
      else if(upload)gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
      gl.vertexAttribPointer(position,2,gl.FLOAT,false,32,0);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,32,8);gl.vertexAttribPointer(info,4,gl.FLOAT,false,32,16);
      gl.drawArrays(gl.TRIANGLES,0,vertices.length/8);
    },
    dispose(){if(disposed)return;disposed=true;image.onload=null;image.onerror=null;gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);for(const s of shaders)gl.deleteShader(s);},
  };
}
