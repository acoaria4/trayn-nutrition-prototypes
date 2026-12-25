// Joins two worlds along the curve printed on the pack: thin at the left, sweeping up
// and thickening to the right, with a scarlet band and a silver line riding on it.
import * as THREE from 'three';
import { noise } from './glsl.js';

export function createCut() {
  const scene = new THREE.Scene(), camera = new THREE.Camera();
  const m = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { a: { value: null }, b: { value: null }, cut: { value: 0 }, aspect: { value: 1 }, time: { value: 0 }, dark: { value: 0 }, left: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader: /* glsl */`
    uniform sampler2D a,b; uniform float cut,aspect,time; varying vec2 vUv; ${noise}
    vec3 encode(vec3 c){ return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }
    // Rolls off only what is brighter than print white, so the pack artwork passes through untouched.
    vec3 shoulder(vec3 c){ vec3 o=max(c-.82,0.); return min(c,.82)+.18*(1.-exp(-o/.18)); }
    float curve(float x){ return .46*pow(max(x,0.),2.1)+.05*sin(x*4.2+.3); }
    void main(){
      vec3 c;
      if(cut<=0.) c=texture2D(a,vUv).rgb;
      else {
        float k=min(1.,.55+.45*aspect/1.6);
        float base=mix(-.72*k-.06,1.10,cut), y=base+curve(vUv.x)*k, d=vUv.y-y;
        float slope=(curve(vUv.x+.01)-curve(vUv.x-.01))*k/.02/aspect; d/=sqrt(1.+slope*slope);
        float grow=pow(vUv.x,1.5), px=1.5*fwidth(vUv.y);
        float red=.004+.074*grow*k, gap=red+.004+.016*grow, silver=gap+.0016+.010*grow*grow;
        vec3 A=texture2D(a,vec2(vUv.x,vUv.y-cut*.10)).rgb, B=texture2D(b,vec2(vUv.x,min(.999,vUv.y+(1.-cut)*.16))).rgb;
        A*=1.-.75*exp(-max(d-silver,0.)*7.);                    // the edge throws a shadow on the world behind
        float h=clamp(d/red,0.,1.);
        float fold=.5+.5*sin(h*7.+vUv.x*5.+.8), streak=vnoise(vec2(h*46.,vUv.x*2.5));
        vec3 R=mix(vec3(.20,.002,.006),vec3(.86,.018,.034),pow(1.-abs(h-.62)*1.5,1.)*.75+.25*fold)*(.80+.3*streak);
        R+=vec3(1.,.42,.36)*exp(-pow((h-.74-.08*sin(vUv.x*6.))/.055,2.))*.55*grow;
        vec3 S=mix(vec3(.16),vec3(.95),smoothstep(0.,1.,(d-gap)/(silver-gap)))*(.55+.45*sin(vUv.x*7.+1.));
        c=B;
        c=mix(c,R,smoothstep(-px,px,d));
        c=mix(c,vec3(.004),smoothstep(-px,px,d-red));
        c=mix(c,S,smoothstep(-px,px,d-gap));
        c=mix(c,A,smoothstep(-px,px,d-silver));
      }
      vec2 q=vUv-.5; c*=1.-.30*smoothstep(.45,.95,length(q*vec2(1.,.9))*1.25);
      c=encode(shoulder(c));
      c+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*(.022*(1.-smoothstep(.5,1.,c.r))+.004);
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); quad.frustumCulled = false; scene.add(quad);
  return { scene, camera, u: m.uniforms };
}
