// Drifting motes, some far out of focus. Used by the pack and strand worlds.
import * as THREE from 'three';
export function createDust(count, colour, box = [9, 7, 7], size = 1) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(count * 3), s = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) p[i * 3 + k] = (Math.random() - 0.5) * box[k]; s[i * 2] = Math.random(); s[i * 2 + 1] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 2));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, px: { value: 1 }, rise: { value: 0 }, colour: { value: new THREE.Color(colour) }, box: { value: new THREE.Vector3(...box) } },
    vertexShader: /* glsl */`
    attribute vec2 seed; uniform float time,px,rise; uniform vec3 box; varying float vA,vSoft;
    void main(){
      vec3 p=position; p.y+=time*(.03+.08*seed.x)+rise*(1.+seed.y); p.x+=sin(time*.2+seed.y*40.)*.12;
      p.y=mod(p.y+box.y*.5,box.y)-box.y*.5;
      vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
      float d=-v.z; vSoft=smoothstep(.9,1.,seed.x);
      gl_PointSize=px*${size.toFixed(2)}*mix(1.6+2.5*seed.y,26.*seed.y+8.,vSoft)*6./d;
      vA=mix(.65,.09,vSoft)*(.5+.5*sin(time*(.4+seed.y)+seed.x*50.))*smoothstep(.3,1.2,d);
    }`,
    fragmentShader: /* glsl */`
    uniform vec3 colour; varying float vA,vSoft;
    void main(){ float r=length(gl_PointCoord-.5)*2.; float a=mix(exp(-r*r*5.)*(1.-r),smoothstep(1.,.75,r)*(.6+.4*r),vSoft); if(r>1.) discard; gl_FragColor=vec4(colour*a*vA,1.); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return pts;
}
