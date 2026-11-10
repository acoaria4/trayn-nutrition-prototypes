import { buildStrip } from './motion.js';

const vertexSource = `
attribute vec2 a_position;
attribute vec2 a_uv;
uniform vec2 u_resolution;
varying vec2 v_uv;
void main(){vec2 clip=a_position/u_resolution*2.0-1.0;gl_Position=vec4(clip*vec2(1.0,-1.0),0.0,1.0);v_uv=a_uv;}
`;
const fragmentSource = `
precision highp float;
varying vec2 v_uv;
uniform float u_phase;
uniform float u_opacity;
uniform float u_reach;
uniform sampler2D u_material;
uniform float u_hasMaterial;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*0.55+noise(p*2.12)*0.27+noise(p*4.4)*0.13;}
void main(){
  float u=v_uv.x, v=v_uv.y;
  float n=fbm(vec2(u*35.-u_phase*1.1,v*3.8+u*15.));
  float edge=0.76 + (n-0.5)*0.48;
  float boundary=abs(v + sin(u*39.-u_phase)*0.045);
  float alpha=1.-smoothstep(edge-0.09,edge,boundary);
  float veins=sin(v*24.+n*11.+u*64.-u_phase*2.5);
  float fissure=smoothstep(0.60,0.94,noise(vec2(u*95.-u_phase*1.2,v*12.+u*35.)));
  // Deep crimson shadows and saturated red crests. No white emission or screen blending.
  vec3 colour=mix(vec3(0.26,0.0,0.012),vec3(0.91,0.012,0.035),clamp(n*1.65+veins*0.16,0.,1.));
  colour=mix(colour,vec3(1.,0.025,0.025),fissure*0.45);
  float filament=abs(v-(0.38+sin(u*18.-u_phase*.65)*0.12));
  float silver=(1.-smoothstep(.012,.038,filament))*smoothstep(.04,.15,u);
  vec3 foil=mix(vec3(.21,.22,.23),vec3(.83,.85,.84),.5+.5*sin(u*53.-u_phase));
  colour=mix(colour,foil,silver*.88);
  float cut=sin(u*115.-u_phase*2.+v*8.)+sin(u*57.+v*22.);
  alpha*=1.-smoothstep(.60,.98,boundary)*smoothstep(.65,1.55,cut)*.85;
  float tip=1.-smoothstep(max(0.,u_reach-.025),u_reach,u);
  alpha*=u_opacity*tip;
  if(u_hasMaterial>.5){
    vec2 uv=vec2(.04+u*.89+.025*sin(u_phase*.6),.5-v*.5+.025*sin(u*29.-u_phase*1.2));
    vec4 material=texture2D(u_material,uv);
    // Remove diffuse atmosphere; preserve the branching, substantial red forms.
    alpha=smoothstep(.09,.72,material.a)*u_opacity*tip;
    colour=material.rgb;
    if(abs(colour.r-colour.g)+abs(colour.g-colour.b)>.14){colour.g=min(colour.g,colour.r*.20);colour.b=min(colour.b,colour.r*.24);}
  }
  if(alpha<.008)discard;
  gl_FragColor=vec4(colour*alpha,alpha);
}`;

export function createFlame(canvas,onReady=()=>{}) {
  const gl=canvas.getContext('webgl',{alpha:true,antialias:true,depth:false,stencil:false,premultipliedAlpha:true,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!gl) return null;
  const shaders=[];
  function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const error=gl.getShaderInfoLog(s);gl.deleteShader(s);throw new Error(error);}shaders.push(s);return s;}
  const program=gl.createProgram();
  try{
    gl.attachShader(program,shader(gl.VERTEX_SHADER,vertexSource));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragmentSource));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  }catch(error){for(const s of shaders)gl.deleteShader(s);gl.deleteProgram(program);return null;}
  const buffer=gl.createBuffer();
  const locations=Object.fromEntries(['u_resolution','u_phase','u_opacity','u_reach','u_material','u_hasMaterial'].map(name=>[name,gl.getUniformLocation(program,name)]));
  gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  for(const [name,size,offset] of [['a_position',2,0],['a_uv',2,8]]){const a=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,16,offset);}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  let lastSize='', disposed=false, vertices;
  const texture=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([200,0,9,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.uniform1i(locations.u_material,0);gl.uniform1f(locations.u_hasMaterial,0);
  const image=new Image();image.decoding='async';
  image.onload=()=>{if(disposed||gl.isContextLost())return;gl.bindTexture(gl.TEXTURE_2D,texture);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);gl.uniform1f(locations.u_hasMaterial,1);canvas.dataset.material='ready';onReady();};
  image.onerror=()=>{canvas.dataset.material='procedural';};
  image.src=new URL('../assets/fire-flow-material.png',import.meta.url).href;
  return {
    render(state,width,height){
      if(disposed||gl.isContextLost())return;
      const dpr=Math.min(devicePixelRatio||1,1.5),size=[Math.round(width*dpr),Math.round(height*dpr)];
      if(lastSize!==size.join(',')){canvas.width=size[0];canvas.height=size[1];gl.viewport(0,0,...size);lastSize=size.join(',');}
      gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
      if(state.fireOpacity<.001)return;
      vertices=buildStrip(state,state.phone?120:190,state.phone?10:14,vertices);
      gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
      gl.uniform2f(locations.u_resolution,width,height);gl.uniform1f(locations.u_phase,state.phase);gl.uniform1f(locations.u_opacity,state.fireOpacity);gl.uniform1f(locations.u_reach,state.reach);
      gl.drawArrays(gl.TRIANGLES,0,vertices.length/4);
    },
    dispose(){if(disposed)return;disposed=true;image.onload=null;image.onerror=null;gl.deleteTexture(texture);gl.deleteBuffer(buffer);gl.deleteProgram(program);for(const s of shaders)gl.deleteShader(s);},
  };
}
