// A's actual core is straightened once into a material atlas, then carried by
// the authored scene routes. The original artwork is never changed or drawn
// as a complete C here. This renderer owns no clock, scroll listener or RAF.
const ATLAS_W=1024,ATLAS_H=192,STRIDE=6,MAX_VERTICES=18_000;
const lanes=[-1,-.72,-.42,0,.42,.72,1];
const finite=(n,f=0)=>Number.isFinite(n)?n:f;
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const fract=n=>n-Math.floor(n);
const hash=n=>fract(Math.sin(n*127.1+311.7)*43758.5453);
const smooth=n=>{n=clamp(n);return n*n*(3-2*n);};
const noise=n=>{const i=Math.floor(n),f=smooth(n-i);return hash(i)*(1-f)+hash(i+1)*f;};

// Pixel-space normals matter: the source is 3:2, so UV normals would flatten
// its lower core. The last part deliberately follows A's upper scarlet fork.
const sourceCurve=[
  [.17,.863,.105],[.31,.858,.145],[.47,.837,.183],
  [.62,.790,.225],[.75,.714,.245],[.839,.620,.235],
  [.883,.514,.211],[.887,.444,.180],[.847,.367,.175],
  [.765,.317,.143],[.685,.284,.116],[.618,.245,.088],
];

function sourceFrame(t,width,height){
  const q=clamp(t)*(sourceCurve.length-1),i=Math.min(sourceCurve.length-2,Math.floor(q)),f=q-i;
  const a=sourceCurve[i],b=sourceCurve[i+1],previous=sourceCurve[Math.max(0,i-1)],next=sourceCurve[Math.min(sourceCurve.length-1,i+2)];
  const cubic=(p0,p1,p2,p3)=>.5*((2*p1)+(-p0+p2)*f+(2*p0-5*p1+4*p2-p3)*f*f+(-p0+3*p1-3*p2+p3)*f*f*f);
  const x=cubic(previous[0],a[0],b[0],next[0])*width,y=cubic(previous[1],a[1],b[1],next[1])*height;
  const dx=(b[0]-a[0])*width,dy=(b[1]-a[1])*height,length=Math.hypot(dx,dy)||1;
  return{x,y,nx:-dy/length,ny:dx/length,width:(a[2]*(1-f)+b[2]*f)*height};
}

// Neutral source overspray is atmosphere, not a silver strand. Remove every
// neutral sample from this disposable atlas, never from the original PNG.
export function classifyAAtlas(data,width,height){
  const raw=data.slice();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const at=(y*width+x)*4,r=raw[at]/255,g=raw[at+1]/255,b=raw[at+2]/255,a=raw[at+3]/255;
    const high=Math.max(r,g,b),low=Math.min(r,g,b),saturation=(high-low)/Math.max(.001,high);
    // A's incandescent ridges are saturated orange/red, even when green is
    // bright. Neutrality is low chroma, not merely a weak red-green ratio.
    const coloured=smooth((saturation-.12)/.24);
    const hot=smooth((r-.64)/.36)*coloured,red=r*(.58+.42*coloured);
    data[at]=Math.round(Math.min(1,red+hot*.045)*255);
    data[at+1]=Math.round(((red*.008+g*.015)*(1-coloured)+Math.min(g,.30)*coloured)*255);
    data[at+2]=Math.round(((red*.013+b*.018)*(1-coloured)+Math.min(b,.06)*coloured)*255);
    const alpha=smooth((a-.12)/.53);data[at+3]=alpha<.10?0:Math.round(alpha*255);
  }
  return data;
}

// A's original tapered fork contains genuine transparent spaces. Repeating
// that sample as a route would punch paper-shaped holes through its centre.
// Add mass only underneath missing alpha, over an irregular central 26–34%
// of the cross-section. Opaque source pixels and every hot ridge stay exact.
export function fillCoreGaps(data,width,height){
  for(let x=0;x<width;x++){
    const u=x/Math.max(1,width-1),centre=.5+(noise(u*9+2)-.5)*.016;
    const radius=.128+.032*noise(u*17+4)+.012*noise(u*43+11);
    for(let y=0;y<height;y++){
      const at=(y*width+x)*4;if(data[at+3]===255)continue;
      const v=y/Math.max(1,height-1),distance=Math.abs(v-centre)/radius;
      const coreAlpha=.92*(1-smooth((distance-.45)/.55));if(coreAlpha<=0)continue;
      const alpha=data[at+3]/255,under=coreAlpha*(1-alpha),combined=alpha+under;
      const charred=[.12+.075*noise(u*41+3)+.025*noise(u*113+v*13),.003+.003*noise(u*37+v*7),.004+.003*noise(u*53+v*9)];
      for(let c=0;c<3;c++)data[at+c]=Math.round((data[at+c]*alpha+charred[c]*255*under)/combined);
      data[at+3]=Math.round(combined*255);
    }
  }
  return data;
}

function wireAt(u,v){
  let t,centre;
  if(u>.24&&u<.325){t=(u-.24)/.085;centre=.43+.11*t*t;}
  else if(u>.64&&u<.695){t=(u-.64)/.055;centre=.57-.08*t*t;}
  else return 0;
  return(1-smooth((Math.abs(v-centre)-.003)/.003))*smooth(t/.10)*smooth((1-t)/.10);
}

// Two short fine wires recover A's silver identity without admitting source
// clouds. Their cross-section is <=.012 of full width and clips to opaque A.
export function addSilverWire(data,width,height){
  for(let x=0;x<width;x++)for(let y=0;y<height;y++){
    const at=(y*width+x)*4,wire=wireAt(x/(width-1),y/(height-1));
    if(wire<=0||data[at+3]<240||data[at]<31)continue;
    for(let c=0;c<3;c++)data[at+c]=Math.round(data[at+c]*(1-wire)+[209,209,201][c]*wire);
  }
  return data;
}

function makeAtlas(image){
  const source=document.createElement('canvas');source.width=image.width;source.height=image.height;
  const read=source.getContext('2d',{willReadFrequently:true});if(!read)throw new Error('A material sampling is unavailable');
  read.drawImage(image,0,0);const pixels=read.getImageData(0,0,source.width,source.height).data;
  const atlas=document.createElement('canvas');atlas.width=ATLAS_W;atlas.height=ATLAS_H;
  const context=atlas.getContext('2d');if(!context)throw new Error('A material atlas is unavailable');
  const output=context.createImageData(ATLAS_W,ATLAS_H);
  for(let x=0;x<ATLAS_W;x++){
    const frame=sourceFrame(x/(ATLAS_W-1),source.width,source.height);
    for(let y=0;y<ATLAS_H;y++){
      const across=(y/(ATLAS_H-1)-.5)*frame.width;
      const sx=clamp(frame.x+frame.nx*across,0,source.width-1.001),sy=clamp(frame.y+frame.ny*across,0,source.height-1.001);
      const ix=Math.floor(sx),iy=Math.floor(sy),fx=sx-ix,fy=sy-iy,at=(y*ATLAS_W+x)*4;
      const p=(iy*source.width+ix)*4;
      for(let c=0;c<4;c++)output.data[at+c]=(pixels[p+c]*(1-fx)+pixels[p+4+c]*fx)*(1-fy)+(pixels[p+source.width*4+c]*(1-fx)+pixels[p+source.width*4+4+c]*fx)*fy;
    }
  }
  classifyAAtlas(output.data,ATLAS_W,ATLAS_H);
  fillCoreGaps(output.data,ATLAS_W,ATLAS_H);
  addSilverWire(output.data,ATLAS_W,ATLAS_H);
  context.putImageData(output,0,0);source.width=source.height=1;
  return atlas;
}

function normal(points,index){
  const a=points[Math.max(0,index-1)],b=points[Math.min(points.length-1,index+1)],dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1;
  return{tx:dx/l,ty:dy/l,nx:-dy/l,ny:dx/l};
}

function safeRoutes(state,phone){
  const limit=phone?84:144;
  return(state?.routes||[]).slice(0,5).filter(route=>Array.isArray(route.points)&&route.points.length>1&&finite(route.opacity,1)>.001).map(route=>{
    const source=route.points,step=Math.max(1,Math.ceil((source.length-1)/(limit-1))),points=[];
    for(let i=0;i<source.length;i+=step)points.push(source[i]);if(points.at(-1)!==source.at(-1))points.push(source.at(-1));
    return{...route,opacity:clamp(finite(route.opacity,1)),points:points.map((p,i)=>({x:finite(p.x),y:finite(p.y),z:finite(p.z),u:finite(p.u,i/(points.length-1)),width:clamp(finite(p.width,60),.1,500)}))};
  });
}

/** A reusable, bounded triangle batch. Coordinates are CSS pixels. */
export function buildRouteMesh(state,time=0,phone=false,storage=new Float32Array(MAX_VERTICES*STRIDE)){
  let used=0,branches=0;const routes=safeRoutes(state,phone),seconds=finite(time);
  function vertex(p,u,v,alpha){if(used+STRIDE>storage.length)return;storage[used++]=p.x;storage[used++]=p.y;storage[used++]=u;storage[used++]=v;storage[used++]=p.z;storage[used++]=alpha;}
  function quad(a,b,c,d){if(used+STRIDE*6>storage.length)return;for(const p of[a,b,c,b,d,c])vertex(p,p.u,p.v,p.alpha);}
  for(const route of routes){
    const points=route.points,frames=points.map((_,i)=>normal(points,i));
    const rows=points.map((p,i)=>{
      const frame=frames[i],s=p.u*4.5;
      // Asymmetric changing width, not a uniform tube or sinusoidal wave.
      const body=.70+.12*noise(s*9+3)+.08*noise(s*23-seconds*.43);
      const centre=(noise(s*17-seconds*.26)-.5)*p.width*.035;
      return lanes.map(side=>{
        const edge=Math.abs(side)>.7?1+.12*Math.pow(noise(s*37+Math.sign(side)*19-seconds*.83),3):1;
        const offset=clamp((side*p.width*.5*body*edge)+centre,-p.width*.5,p.width*.5);
        return{x:p.x+frame.nx*offset,y:p.y+frame.ny*offset,z:p.z,u:s,v:(side+1)*.5,alpha:route.opacity};
      });
    });
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<lanes.length-1;j++)quad(rows[i][j],rows[i][j+1],rows[i+1][j],rows[i+1][j+1]);

    // Connected tongues use the same A material. They peel from the core and
    // taper along the direction of travel rather than becoming upright plumes.
    if(route.kind!=='fork')for(let i=2;i<points.length-3&&branches<16;i+=5){
      const p=points[i],frame=frames[i],seed=Math.floor(p.u*170),side=hash(seed)>.5?1:-1;
      const life=.40+.60*Math.pow(noise(seconds*.86+seed*1.71),1.6),length=p.width*(.80+.95*hash(seed+7))*life;
      const spread=p.width*(.14+.12*hash(seed+11))*life,base=p.width*.20,rows=[];
      for(let k=0;k<=6;k++){
        const t=k/6,taper=Math.pow(1-t,1.35),along=length*t,off=side*(base+spread*t*t),half=p.width*.14*taper;
        const cx=p.x+frame.tx*along+frame.nx*off,cy=p.y+frame.ty*along+frame.ny*off;
        rows.push([-1,1].map(sign=>({x:cx+frame.nx*half*sign,y:cy+frame.ny*half*sign,z:p.z,u:p.u*4.5+t*.17,v:(sign+1)*.5,alpha:route.opacity*(1-.12*t)})));
      }
      for(let k=0;k<rows.length-1;k++)quad(rows[k][0],rows[k][1],rows[k+1][0],rows[k+1][1]);branches++;
    }
  }
  return{data:storage.subarray(0,used),vertices:used/STRIDE,routes,branches};
}

const VERTEX=`
attribute vec2 a_position;
attribute vec2 a_material;
attribute float a_depth;
attribute float a_opacity;
uniform vec2 u_resolution;
varying vec2 v_material;
varying float v_depth;
varying float v_opacity;
void main(){
  gl_Position=vec4(a_position/u_resolution*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  v_material=a_material;v_depth=a_depth;v_opacity=a_opacity;
}`;
const FRAGMENT=`
precision mediump float;
uniform sampler2D u_atlas;
uniform float u_time;
uniform float u_front;
varying vec2 v_material;
varying float v_depth;
varying float v_opacity;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float wireAt(float u,float v){
  float t,centre;
  if(u>.24&&u<.325){t=(u-.24)/.085;centre=.43+.11*t*t;}
  else if(u>.64&&u<.695){t=(u-.64)/.055;centre=.57-.08*t*t;}
  else return 0.;
  return(1.-smoothstep(.003,.006,abs(v-centre)))*smoothstep(0.,.10,t)*(1.-smoothstep(.90,1.,t));
}
void main(){
  float depth=smoothstep(-.035,.035,v_depth);
  float pass=mix(1.-depth,depth,u_front);if(pass<.002)discard;
  float s=fract(v_material.x-u_time*.085),cross=clamp(v_material.y,0.,1.);
  vec4 material=texture2D(u_atlas,vec2(s,cross));
  // A short crossfade hides atlas wrapping without adding a painted stroke.
  float seam=1.-smoothstep(0.,.075,min(s,1.-s));
  material=mix(material,texture2D(u_atlas,vec2(fract(s+.5),cross)),seam);
  float edge=smoothstep(.52,.96,abs(cross-.5)*2.);
  float travel=noise(vec2(v_material.x*21.-u_time*1.9,cross*7.+u_time*.13));
  float renewal=smoothstep(.12,.52,travel);
  float thin=1.-smoothstep(.65,.92,material.a);
  float alpha=material.a*(1.-edge*thin*.45*(1.-renewal))*v_opacity*pass;
  if(alpha<.008)discard;
  float low=min(material.r,min(material.g,material.b)),high=max(material.r,max(material.g,material.b));
  // Texture filtering must not reintroduce broad neutral samples. Only the
  // explicitly bounded wire mask is allowed to become silver on the surface.
  float neutral=1.-smoothstep(.10,.28,(high-low)/max(.001,high));
  material.rgb=mix(material.rgb,vec3(material.r*.58,.006,.009),neutral);
  float silver=wireAt(s,cross)*smoothstep(.88,.99,material.a)*smoothstep(.12,.22,material.r);
  vec3 colour=material.rgb*mix(.94,1.04,travel);
  colour=mix(colour,vec3(.91,.008,.018),edge*.14*renewal*(1.-silver));
  colour=mix(colour,vec3(.82,.82,.79),silver);
  gl_FragColor=vec4(colour*alpha,alpha);
}`;

function gpu(canvas,front){
  const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
  if(!gl)return null;
  let program,buffer,texture;const shaders=[];
  function dispose(){for(const shader of shaders.splice(0))gl.deleteShader(shader);if(texture)gl.deleteTexture(texture);if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);texture=buffer=program=null;}
  try{
    function shader(type,source){const result=gl.createShader(type);if(!result)throw new Error('Route shader allocation failed');shaders.push(result);gl.shaderSource(result,source);gl.compileShader(result);if(!gl.getShaderParameter(result,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(result)||'Route shader compilation failed');return result;}
    const vertex=shader(gl.VERTEX_SHADER,VERTEX),fragment=shader(gl.FRAGMENT_SHADER,FRAGMENT);
    program=gl.createProgram();if(!program)throw new Error('Route program allocation failed');gl.attachShader(program,vertex);gl.attachShader(program,fragment);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program)||'Route shader link failed');
    for(const compiled of shaders.splice(0))gl.deleteShader(compiled);
    buffer=gl.createBuffer();texture=gl.createTexture();if(!buffer||!texture)throw new Error('Route GPU allocation failed');
    gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,MAX_VERTICES*STRIDE*4,gl.DYNAMIC_DRAW);
    for(const[name,size,offset]of[['a_position',2,0],['a_material',2,8],['a_depth',1,16],['a_opacity',1,20]]){const at=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(at);gl.vertexAttribPointer(at,size,gl.FLOAT,false,STRIDE*4,offset);}
    const uniforms=Object.fromEntries(['u_resolution','u_time','u_front','u_atlas'].map(name=>[name,gl.getUniformLocation(program,name)]));
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.disable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
    return{
      kind:'webgl-a-atlas',
      upload(atlas){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);gl.uniform1i(uniforms.u_atlas,0);},
      render(mesh,width,height,time){gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(program);gl.uniform2f(uniforms.u_resolution,width,height);gl.uniform1f(uniforms.u_time,time);gl.uniform1f(uniforms.u_front,front?1:0);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.data);gl.clear(gl.COLOR_BUFFER_BIT);if(mesh.vertices)gl.drawArrays(gl.TRIANGLES,0,mesh.vertices);},
      dispose,
    };
  }catch(error){dispose();throw error;}
}

function fallback(canvas,front){
  const context=canvas.getContext('2d');if(!context)return null;let atlas;
  return{kind:'2d-a-atlas-fallback',upload(source){atlas=source;},dispose(){atlas=null;},render(mesh,width,height,time){
    context.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);context.clearRect(0,0,width,height);
    for(const route of mesh.routes){const points=route.points,step=Math.max(1,Math.ceil((points.length-1)/48));for(let i=0;i<points.length-1;i+=step){
      const a=points[i],b=points[Math.min(points.length-1,i+step)],depth=smooth(((a.z+b.z)*.5+.035)/.07),pass=front?depth:1-depth;if(pass<.002)continue;
      const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy)+1,full=(a.width+b.width)*.5*.88;
      const x=fract(a.u*4.5-time*.085)*ATLAS_W,sw=Math.min(ATLAS_W-x,Math.max(1,Math.abs(b.u-a.u)*4.5*ATLAS_W));
      context.save();context.globalAlpha=route.opacity*pass;context.translate(a.x,a.y);context.rotate(Math.atan2(dy,dx));context.drawImage(atlas,x,0,sw,ATLAS_H,0,-full*.5,length,full);context.restore();
    }}
  }};
}

/** Back and foreground canvases occupy the same CSS-sized stage. */
export function createRouteFire(backCanvas,frontCanvas,{onReady,onError}={}){
  let ready=false,disposed=false,failed=false,atlas=null,mesh=null;const backends=[],listeners=[];
  const storage=new Float32Array(MAX_VERTICES*STRIDE),canvases=[backCanvas,frontCanvas];
  function release(){for(const backend of backends)backend?.dispose();backends.length=0;for(const[canvas,listener]of listeners)canvas.removeEventListener('webglcontextlost',listener);listeners.length=0;}
  function fail(error){if(failed||disposed)return;failed=true;ready=false;for(const canvas of canvases){canvas.dataset.ready='false';canvas.dataset.renderer='a-atlas-unavailable';}release();onError?.(error);}
  try{
    for(let i=0;i<canvases.length;i++){
      const canvas=canvases[i],backend=gpu(canvas,i===1)||fallback(canvas,i===1);if(!backend)throw new Error('Route canvas is unavailable');backends.push(backend);
      canvas.dataset.renderer=backend.kind;canvas.dataset.ready='false';canvas.dataset.passes=i===0?'back':'front';canvas.dataset.source='original-a-curvilinear';
      const lost=event=>{event.preventDefault();fail(new Error('Route fire context lost'));};canvas.addEventListener('webglcontextlost',lost);listeners.push([canvas,lost]);
    }
  }catch(error){fail(error);}
  const image=new Image();image.decoding='async';
  image.onload=()=>{if(disposed||failed||ready)return;try{atlas=makeAtlas(image);for(const backend of backends)backend.upload(atlas);ready=true;for(const canvas of canvases)canvas.dataset.ready='true';onReady?.();}catch(error){fail(error);}};
  image.onerror=()=>fail(new Error('Original A route material could not load'));
  if(!failed)image.src=new URL('../assets/fiery-slipstream.png',import.meta.url).href;
  return{
    get ready(){return ready;},
    render(state,width,height,time=0){
      if(!ready||failed||disposed)return false;
      try{
        const w=Math.max(1,finite(width,1)),h=Math.max(1,finite(height,1)),seconds=Math.max(0,finite(time))%4096;
        const phone=Boolean(state?.phone||w<700),density=Math.min(1.3,Math.max(1,finite(globalThis.devicePixelRatio,1))),areaScale=Math.min(1,Math.sqrt((phone?950_000:1_900_000)/(w*h*density*density))),scale=density*areaScale;
        for(const canvas of canvases){const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}}
        mesh=buildRouteMesh(state,seconds,phone,storage);
        for(let i=0;i<backends.length;i++){backends[i].render(mesh,w,h,seconds);canvases[i].dataset.vertices=String(mesh.vertices);canvases[i].dataset.branches=String(mesh.branches);canvases[i].dataset.uploadBytes=String(mesh.data.byteLength);}
        return true;
      }catch(error){fail(error);return false;}
    },
    dispose(){if(disposed)return;disposed=true;ready=false;image.onload=image.onerror=null;release();atlas=null;mesh=null;for(const canvas of canvases){canvas.width=canvas.height=1;canvas.dataset.ready='false';}},
  };
}
