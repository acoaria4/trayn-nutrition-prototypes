// World 5: looking down into the shaker. Scrolling stirs it: cocoa folds into milk.
import * as THREE from 'three';
import { noise, screenVertex, mix, ss } from './glsl.js';

export function mixWorld() {
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  const m = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { time: { value: 0 }, aspect: { value: 1 }, centre: { value: new THREE.Vector2(0.64, 0.5) }, stir: { value: 0 }, blend: { value: 0 }, zoom: { value: 1 }, tilt: { value: new THREE.Vector2() } },
    vertexShader: screenVertex,
    fragmentShader: /* glsl */`
    uniform float time,aspect,stir,blend,zoom; const float shade=.45; uniform vec2 centre,tilt; varying vec2 vUv; ${noise}
    vec2 spinAt(vec2 p){ float r=length(p), a=stir/(r*1.5+.24)+time*.10; float c=cos(a), s=sin(a); return mat2(c,-s,s,c)*p; }
    // x: how much cocoa is here, y: surface height
    vec2 field(vec2 p){
      float r=length(p); vec2 q=spinAt(p);
      vec2 w=q*1.55; float a=fbm(w+3.), b=fbm(w*1.3+vec2(5.2,1.3)+a*1.7);
      float s=fbm(w+vec2(a,b)*2.1);
      float cocoa=smoothstep(.30,.56,s+.10*b);
      float fun=-.42/(1.+r*r*9.);
      return vec2(cocoa,fun+.070*s+.02*b);
    }
    float soft(vec3 r,vec3 d,float a,float b){ return smoothstep(a,b,dot(r,normalize(d))); }
    void main(){
      vec2 p=(vUv-centre)*vec2(aspect,1.)*zoom; p.y*=1.32; p+=tilt*.03;
      float e=.006; vec2 f=field(p), fx=field(p+vec2(e,0.)), fy=field(p+vec2(0.,e));
      vec3 n=normalize(vec3((f.y-fx.y)/e,(f.y-fy.y)/e,1.15)), v=vec3(0.,-.32,.947), r=reflect(-v,n);
      vec3 milk=vec3(.46,.27,.165), choc=vec3(.040,.0125,.0055), done=vec3(.17,.074,.036);
      vec3 c=mix(milk,choc,f.x); c=mix(c,mix(done*1.25,done*.72,f.x),blend);
      float R=length(p);
      c*=.42+.62*max(dot(n,normalize(vec3(-.5,.62,.75))),0.);
      c*=mix(.22,1.,smoothstep(.0,.42,R));                       // the throat of the vortex
      vec3 spec=vec3(1.,.93,.86)*(soft(r,vec3(-.55,.62,.6),.90,.985)*.62+soft(r,vec3(.75,.2,.55),.95,.99)*.28);
      c+=spec*(.55+.45*f.x)+vec3(.35,.16,.08)*pow(1.-max(n.z,0.),3.)*.5;
      // Undissolved powder riding the surface.
      vec2 q=spinAt(p)*46.; float g=vnoise(q)*vnoise(q*2.3+4.); c=mix(c,vec3(.13,.05,.02),smoothstep(.62,.72,g)*(1.-blend)*.35);
      c*=mix(1.,.05,smoothstep(.50,1.35,R)); c*=mix(1.,shade,smoothstep(.55,.0,vUv.x)*step(.95,aspect));
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; scene.add(quad);
  let portrait = false;
  return {
    scene, camera,
    resize(w, h) { m.uniforms.aspect.value = w / h; portrait = w / h < 0.95; },
    update({ time, local, pointer }) {
      const u = m.uniforms; u.time.value = time; u.stir.value = 0.35 + local * 1.15; u.blend.value = ss(0.5, 2, local) * 0.75;
      u.zoom.value = mix(1.25, 0.85, local / 2) * (portrait ? 1.12 : 1); u.centre.value.set(portrait ? 0.5 : 0.66, portrait ? 0.66 : 0.5);
      u.tilt.value.set(pointer.x, pointer.y);
    },
  };
}
