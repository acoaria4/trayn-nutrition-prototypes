import { fireShape, FIRE_PADDING } from './a-flame-shape.js';
import { samplePath } from './a-journey-motion.js';
export { FIRE_PADDING } from './a-flame-shape.js';

// Original A pixels live on a small moving mesh. Its source UVs never change;
// the rig moves the silhouette, while the separately bent tail remains locked.
const VERTEX=`
attribute vec2 a_position;
attribute vec2 a_uv;
varying vec2 v_uv;
void main(){
  v_uv=a_uv;
  gl_Position=vec4(a_position,0.,1.);
}`;

const FRAGMENT=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D u_source;
uniform float u_time;
uniform float u_energy;
uniform float u_maskFront;
uniform float u_frontAngle;
uniform vec2 u_texel;
varying vec2 v_uv;

float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),
    mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}

void main(){
  // The caller draws A's bent connector separately. Even at energy zero this
  // layer must not duplicate the unbent incoming tail.
  if(v_uv.x<=.28)discard;
  vec4 source=texture2D(u_source,v_uv);
  // Empty proximal cells may overlap the articulated arm; they must never
  // erase the visible fire when the offscreen mesh is drawn without blending.
  if(source.a<.008)discard;
  if(u_energy<=0.){
    gl_FragColor=source;return;
  }

  // A's centreline runs from lower left, around the right-hand arc, to its
  // upper forks. Increasing s follows that direction; r separates strands.
  vec2 radial=vec2(v_uv.x-.48,(v_uv.y-.48)*1.25);
  float angle=atan(radial.y,radial.x),s=2.30-angle,r=length(radial);
  float time=u_time,activation=smoothstep(.28,.36,v_uv.x)*u_energy;
  float slow=noise(vec2(s*3.1-time*1.20,r*35.));
  float fast=noise(vec2(s*7.6-time*3.1,r*69.+slow*1.6));

  // Long scarlet ridges are interrupted by hot fronts and charred gaps.
  // The pattern advects outwards; it is not a global opacity pulse or an
  // oscillating UV warp. The thick dark-red body remains underneath it.
  float meander=noise(vec2(s*2.3-time*.82,r*13.));
  float thread=pow(max(0.,1.-abs(fract(r*43.+meander*.92)-.5)*2.),13.);
  float front=smoothstep(.30,.70,fast);
  float filament=thread*(.18+.82*front);
  float hot=smoothstep(.62,.89,slow)*smoothstep(.27,.68,fast);

  // Preserve the very narrow neutral traces already present in A. The
  // shader introduces scarlet only: no new white/yellow additive mass.
  float minimum=min(source.r,min(source.g,source.b));
  float maximum=max(source.r,max(source.g,source.b));
  float silver=smoothstep(.13,.36,minimum)*(1.-smoothstep(.08,.28,maximum-minimum));
  float red=activation*(1.-silver);
  vec3 colour=source.rgb*mix(1.,.66+.34*slow,red*.68);
  colour=mix(colour,vec3(.96,.012,.023),red*(filament*.86+hot*.24));

  // Measure local branch thickness in source pixels. Only narrow tongues
  // and antialiased edges turn over; opaque core interiors retain alpha.
  vec2 normal=vec2(cos(angle),sin(angle)/1.25);
  vec2 offset=normal*u_texel*6.;
  float left=texture2D(u_source,v_uv-offset).a;
  float right=texture2D(u_source,v_uv+offset).a;
  float thin=1.-smoothstep(.18,.82,min(left,right));
  float renewal=smoothstep(.22,.67,fast+slow*.16);
  float alpha=source.a*(1.-red*thin*.97*(1.-renewal));
  // Retraction follows the source arc even after that arc has articulated.
  // An outer screen-space wedge would cut the moving body in the wrong place.
  float sourceAngle=atan(v_uv.y-.48,(v_uv.x-.52)*1.5);
  alpha*=mix(1.,smoothstep(u_frontAngle-.018,u_frontAngle+.008,sourceAngle),u_maskFront);
  if(alpha<.008)discard;
  gl_FragColor=vec4(colour,alpha);
}`;

const finite=(value,fallback)=>Number.isFinite(value)?value:fallback;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
const columns=24,rows=16,vertexCount=(columns+1)*(rows+1),indexCount=columns*rows*6;

function mesh(){
  const uvs=new Float32Array(vertexCount*2),positions=new Float32Array(vertexCount*2),indices=new Uint16Array(indexCount);
  for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
    const at=(y*(columns+1)+x)*2;uvs[at]=x/columns;uvs[at+1]=y/rows;
  }
  let at=0;
  for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
    const a=y*(columns+1)+x,b=a+1,c=a+columns+1,d=c+1;
    indices.set([a,c,b,b,c,d],at);at+=6;
  }
  return{uvs,positions,indices};
}

/**
 * One indexed WebGL mesh, composited by a-artwork in an expanded plane.
 * render(seconds, artworkWidth, artworkHeight, energy=1, phone=false, state)
 * returns false until ready or after failure/disposal. No owned RAF loop.
 * The canvas includes FIRE_PADDING on every side of the original source.
 * The caller's reduced-motion/static path should continue using original A.
 */
export function createFireMaterial(onReady,onError){
  const canvas=document.createElement('canvas');canvas.width=3;canvas.height=2;
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)return null;
  let program=null,positionBuffer=null,uvBuffer=null,indexBuffer=null,texture=null,ready=false,disposed=false,failed=false;
  const grid=mesh();let latestShape=null,meshUploaded=false,wasActive=false,positionUploads=0;
  const shaders=[];
  function release(){
    for(const shader of shaders.splice(0))gl.deleteShader(shader);
    if(texture){gl.deleteTexture(texture);texture=null;}
    for(const buffer of [positionBuffer,uvBuffer,indexBuffer])if(buffer)gl.deleteBuffer(buffer);
    positionBuffer=null;uvBuffer=null;indexBuffer=null;
    if(program){gl.deleteProgram(program);program=null;}
  }
  function shader(type,source){
    const result=gl.createShader(type);if(!result)throw new Error('Fire shader allocation failed');
    shaders.push(result);gl.shaderSource(result,source);gl.compileShader(result);
    if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(result)||'Fire shader compilation failed');
    return result;
  }
  let uniforms;
  try{
    const vertex=shader(gl.VERTEX_SHADER,VERTEX),fragment=shader(gl.FRAGMENT_SHADER,FRAGMENT);
    program=gl.createProgram();if(!program)throw new Error('Fire program allocation failed');
    gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'Fire shader link failed');
    for(const compiled of shaders.splice(0))gl.deleteShader(compiled);
    positionBuffer=gl.createBuffer();uvBuffer=gl.createBuffer();indexBuffer=gl.createBuffer();texture=gl.createTexture();
    if(!positionBuffer||!uvBuffer||!indexBuffer||!texture)throw new Error('Fire buffer allocation failed');
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,positionBuffer);
    gl.bufferData(gl.ARRAY_BUFFER,grid.positions,gl.DYNAMIC_DRAW);
    const position=gl.getAttribLocation(program,'a_position'),uv=gl.getAttribLocation(program,'a_uv');
    gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ARRAY_BUFFER,uvBuffer);gl.bufferData(gl.ARRAY_BUFFER,grid.uvs,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(uv);gl.vertexAttribPointer(uv,2,gl.FLOAT,false,0,0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,grid.indices,gl.STATIC_DRAW);
    uniforms=Object.fromEntries(['u_source','u_time','u_energy','u_texel','u_maskFront','u_frontAngle'].map(name=>[name,gl.getUniformLocation(program,name)]));
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
  }catch{release();return null;}

  const image=new Image();image.decoding='async';
  function fail(error){if(disposed||failed)return;failed=true;ready=false;canvas.dataset.material='original-a-fallback';release();onError?.(error);}
  function contextLost(event){event.preventDefault();fail(new Error('Fire material context lost'));}
  canvas.addEventListener('webglcontextlost',contextLost);
  image.onload=()=>{
    if(disposed||failed||ready)return;
    try{
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.useProgram(program);gl.uniform1i(uniforms.u_source,0);
      gl.uniform2f(uniforms.u_texel,1/image.width,1/image.height);
      ready=true;canvas.dataset.material='original-a-live';onReady?.();
    }catch(error){fail(error);}
  };
  image.onerror=()=>fail(new Error('Original A texture could not load'));
  image.src=new URL('../assets/fiery-slipstream.png',import.meta.url).href;
  return{
    canvas,
    padding:FIRE_PADDING,
    get shape(){return latestShape;},
    mesh:Object.freeze({columns,rows,vertices:vertexCount,indices:indexCount,positionBytes:grid.positions.byteLength}),
    render(time,width,height,energy=1,phone=false,state){
      if(!ready||failed||disposed)return false;
      try{
      const cap=phone?640:900,density=Math.min(1.35,Math.max(1,finite(globalThis.devicePixelRatio,1)));
      const wanted=Math.max(3,finite(width,cap),finite(height,cap/1.5)*1.5)*(1+2*FIRE_PADDING);
      const w=Math.min(cap,Math.max(3,Math.round(wanted*density))),h=Math.round(w/1.5);
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
      gl.viewport(0,0,w,h);gl.useProgram(program);
      const seconds=Math.max(0,finite(time,0))%4096,level=clamp(finite(energy,1),0,1),sourceState=state&&typeof state==='object'?state:{};
      const shapeState={...sourceState,phone,energy:level,art:{...sourceState.art,width:Math.max(1,finite(sourceState.art?.width,finite(width,600))),height:Math.max(1,finite(sourceState.art?.height,finite(height,400)))}};
      latestShape=fireShape(shapeState,seconds);
      const reach=clamp(finite(sourceState.reach,1),0,1),front=samplePath(reach);
      gl.uniform1f(uniforms.u_maskFront,sourceState.p>.255&&reach<.9999?1:0);
      gl.uniform1f(uniforms.u_frontAngle,Math.atan2(front.y-.48,(front.x-.52)*1.5));
      const active=level>0;
      if(active||wasActive||!meshUploaded){
        const span=1+FIRE_PADDING*2;
        for(let i=0;i<grid.uvs.length;i+=2){
          const x=grid.uvs[i],y=grid.uvs[i+1],point=active&&x>.28?latestShape.warp({x,y}):{x,y};
          const px=clamp(finite(point?.x,x),-FIRE_PADDING,1+FIRE_PADDING),py=clamp(finite(point?.y,y),-FIRE_PADDING,1+FIRE_PADDING);
          grid.positions[i]=(px+FIRE_PADDING)/span*2-1;grid.positions[i+1]=1-(py+FIRE_PADDING)/span*2;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER,positionBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,grid.positions);
        meshUploaded=true;canvas.dataset.positionUploads=String(++positionUploads);
      }
      wasActive=active;canvas.dataset.meshVertices=String(vertexCount);canvas.dataset.meshPositionBytes=String(grid.positions.byteLength);
      canvas.dataset.shape=active?'moving':'identity';
      gl.uniform1f(uniforms.u_time,seconds);gl.uniform1f(uniforms.u_energy,level);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
      gl.clear(gl.COLOR_BUFFER_BIT);gl.drawElements(gl.TRIANGLES,grid.indices.length,gl.UNSIGNED_SHORT,0);return true;
      }catch(error){fail(error);return false;}
    },
    dispose(){
      if(disposed)return;disposed=true;ready=false;image.onload=null;image.onerror=null;
      canvas.removeEventListener('webglcontextlost',contextLost);release();canvas.width=3;canvas.height=2;
    },
  };
}
