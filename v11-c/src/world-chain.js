// World 2: a coil of protein strands, standing between the headline and the list of amino acids.
import * as THREE from 'three';
import { noise, screenVertex } from './glsl.js';
import { createStrands } from './strands.js';
import { createDust } from './dust.js';

const COIL = /* glsl */`
uniform float spin;
vec3 coil(float t){
  float a=t*${(2.6 * Math.PI * 2).toFixed(5)}+spin, r=.86*(1.+.16*sin(t*7.+.6));
  return vec3(cos(a)*r+.22*sin(t*5.),(.5-t)*7.6,sin(a)*r);
}`;

export function chainWorld({ small }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const back = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { time: { value: 0 }, aspect: { value: 1 }, focus: { value: new THREE.Vector2(0.6, 0.5) } },
    vertexShader: screenVertex,
    fragmentShader: /* glsl */`
    uniform float time,aspect; uniform vec2 focus; varying vec2 vUv; ${noise}
    void main(){
      vec2 p=(vUv-focus)*vec2(aspect,1.);
      float s=fbm(p*1.3+fbm(p*2.+time*.03)+vec2(0.,time*.03)), d=length(p*vec2(1.,.6));
      vec3 hot=mix(vec3(.010,.0015,.002),vec3(.085,.005,.006),exp(-d*d*4.2)*(.1+s*1.2));
      hot+=vec3(.030,.008,.003)*smoothstep(.45,.9,s)*exp(-d*2.);
      gl_FragColor=vec4(hot,1.);
    }`,
  });
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back);
  backMesh.renderOrder = -10; backMesh.frustumCulled = false; scene.add(backMesh);

  const rig = new THREE.Group(); scene.add(rig);
  const u = { spin: { value: 0 } };
  const strands = createStrands({
    count: small ? 230 : 460, segments: small ? 190 : 300, width: 1.05, uniforms: u, depthTest: true,
    path: /* glsl */`${COIL}
    vec3 path(float t, vec4 s){
      vec3 c=coil(t), n=normalize(vec3(c.x,0.,c.z)+1e-4);
      float phi=s.x*6.2832+t*(9.+5.*s.y)+time*.12;
      // The bundle pinches and opens along its length, like a plait.
      float open=.10+.30*pow(.5+.5*sin(t*23.+spin*.6),1.5); float r=.03+open*sqrt(s.z);
      return c+n*cos(phi)*r+vec3(0.,1.,0.)*sin(phi)*r*1.35;
    }`,
    colour: /* glsl */`vec4 colour(float t, vec4 s, float d){
      float silver=step(.87,s.x), hot=s.z<.18?1.:.35;
      vec3 c=mix(mix(vec3(.62,.010,.016),vec3(1.,.085,.03),hot),vec3(.62,.64,.70),silver);
      c+=vec3(1.,.55,.32)*pow(fract(t*2.2-time*.10+s.y*3.),22.)*1.5;
      float near=smoothstep(10.2,6.4,d);
      return vec4(c,(.05+.34*near)*(.35+s.z*.65)); }`,
  });
  rig.add(strands);

  const dust = createDust(small ? 120 : 260, '#ff7a55', [8, 8, 7], 0.95); scene.add(dust);

  let room = 0.4, aspect = 1, portrait = false;
  return {
    scene, camera,
    setRoom(r) { room = r; },
    resize(w, h, dpr) {
      aspect = w / h; portrait = aspect < 0.95; camera.aspect = aspect; camera.updateProjectionMatrix();
      back.uniforms.aspect.value = aspect;
      strands.material.uniforms.res.value.set(w * dpr, h * dpr); strands.material.uniforms.width.value = (small ? 1.7 : 1.05) * dpr;
      dust.material.uniforms.px.value = dpr;
    },
    // local: 0 as the cut opens, 1 at rest, about 1.85 as the next cut closes.
    update({ time, local, pointer }) {
      const dist = portrait ? 9.4 : 8.4, viewH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360), viewW = viewH * aspect;
      const cx = portrait ? 0 : viewW * -0.004, cy = portrait ? viewH * (0.5 - room * 0.56) : 0;
      rig.position.set(cx, cy + (local < 1 ? (1 - local) * 0.9 : 0), 0);
      rig.scale.set(portrait ? 0.80 : 0.92, portrait ? 0.80 : 1.06, portrait ? 0.80 : 0.92); rig.rotation.z = -0.2 + pointer.x * 0.03;
      u.spin.value = time * 0.07 + local * 1.25 + pointer.x * 0.25 + pointer.spin;
      camera.position.set(pointer.x * 0.25, pointer.y * 0.2, dist); camera.lookAt(0, 0, 0);
      strands.material.uniforms.time.value = time;
      dust.material.uniforms.time.value = time; dust.material.uniforms.rise.value = local * 0.9;
      back.uniforms.time.value = time; back.uniforms.focus.value.set(0.5 + cx / viewW, 0.5 + cy / viewH);
    },
  };
}
