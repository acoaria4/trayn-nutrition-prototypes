// Worlds 2 and 3, one continuous shot: a coil of protein strands loosens, burns off,
// and leaves the seventeen amino acids on the label strung along the same coil.
import * as THREE from 'three';
import { noise, screenVertex, ss, mix, clamp01 } from './glsl.js';
import { createStrands } from './strands.js';
import { createDust } from './dust.js';
import { AMINOS } from './aminos.js';

const TURNS = 2.6, HEIGHT = 7.6;
// The same coil in GLSL (strands) and in JS (beads). Keep the two in step.
const COIL = /* glsl */`
uniform float loosen,spin;
vec3 coil(float t){
  float a=t*${(TURNS * Math.PI * 2).toFixed(5)}+spin;
  float r=mix(.86,1.42,loosen)*(1.+.16*sin(t*7.+.6));
  return vec3(cos(a)*r+.22*sin(t*5.),(.5-t)*${HEIGHT.toFixed(2)},sin(a)*r);
}`;
const coil = (t, loosen, spin, out) => {
  const a = t * TURNS * Math.PI * 2 + spin, r = mix(0.86, 1.42, loosen) * (1 + 0.16 * Math.sin(t * 7 + 0.6));
  return out.set(Math.cos(a) * r + 0.22 * Math.sin(t * 5), (0.5 - t) * HEIGHT, Math.sin(a) * r);
};

export function chainWorld({ small }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
  const back = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { time: { value: 0 }, aspect: { value: 1 }, focus: { value: new THREE.Vector2(0.6, 0.5) }, cool: { value: 0 } },
    vertexShader: screenVertex,
    fragmentShader: /* glsl */`
    uniform float time,aspect,cool; uniform vec2 focus; varying vec2 vUv; ${noise}
    void main(){
      vec2 p=(vUv-focus)*vec2(aspect,1.);
      float s=fbm(p*1.3+fbm(p*2.+time*.03)+vec2(0.,time*.03)), d=length(p*vec2(1.,.6));
      vec3 hot=mix(vec3(.010,.0015,.002),vec3(.085,.005,.006),exp(-d*d*4.2)*(.1+s*1.2));
      hot+=vec3(.030,.008,.003)*smoothstep(.45,.9,s)*exp(-d*2.);
      vec3 cold=mix(vec3(.0025,.003,.004),vec3(.022,.026,.034),exp(-d*d*1.9)*(.3+s));
      cold+=vec3(.06,.002,.004)*exp(-dot(p-vec2(.5,-.55),p-vec2(.5,-.55))*2.5)*s;
      gl_FragColor=vec4(mix(hot,cold,cool),1.);
    }`,
  });
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back);
  backMesh.renderOrder = -10; backMesh.frustumCulled = false; scene.add(backMesh);

  const rig = new THREE.Group(); scene.add(rig);
  const u = { loosen: { value: 0 }, spin: { value: 0 }, burn: { value: 0 } };
  const path = /* glsl */`${COIL}
    uniform float burn;
    vec3 path(float t, vec4 s){
      vec3 c=coil(t), n=normalize(vec3(c.x,0.,c.z)+1e-4);
      float phi=s.x*6.2832+t*(9.+5.*s.y)+time*.12;
      // The bundle pinches and opens along its length, like a plait.
      float open=.10+.30*pow(.5+.5*sin(t*23.+spin*.6),1.5);
      float r=(.03+open*sqrt(s.z))*mix(1.+loosen*.5,.16,step(s.y,.05)*burn); // the few that stay draw tight into a thread
      vec3 p=c+n*cos(phi)*r+vec3(0.,1.,0.)*sin(phi)*r*1.35;
      // Burning off: strands drift up and apart before they vanish.
      float b=smoothstep(t*.55,t*.55+.45,burn)*step(.05,s.y);
      p+=vec3(sin(t*31.+s.x*40.),1.3+s.x,cos(t*27.+s.z*40.))*b*.55;
      return p;
    }`;
  const strands = createStrands({
    count: small ? 230 : 460, segments: small ? 190 : 300, width: 1.05, uniforms: u, path, depthTest: true,
    colour: /* glsl */`uniform float burn; vec4 colour(float t, vec4 s, float d){
      float silver=step(.87,s.x), hot=pow(s.z<.18?1.:.35,1.);
      vec3 c=mix(mix(vec3(.62,.010,.016),vec3(1.,.085,.03),hot),vec3(.62,.64,.70),silver);
      float run=pow(fract(t*2.2-time*.10+s.y*3.),22.);
      c+=vec3(1.,.55,.32)*run*1.5;
      float near=smoothstep(10.2,6.4,d);
      float b=smoothstep(t*.55,t*.55+.45,burn), keep=step(s.y,.05);
      float a=mix(1.-b,1.+2.2*b,keep);
      return vec4(c+vec3(1.,.4,.1)*b*(1.-b)*4.,a*(.05+.34*near)*(.35+s.z*.65)); }`,
  });
  rig.add(strands);

  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, small ? 28 : 40, small ? 20 : 28), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: /* glsl */`
    attribute vec2 look; varying vec3 vN,vP; varying vec2 vLook;
    void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(m)*normal); vLook=look; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`
    varying vec3 vN,vP; varying vec2 vLook;
    float box(vec3 r,vec3 d,float w){ return smoothstep(1.-w,1.-w*.45,dot(r,normalize(d))); }
    void main(){
      vec3 n=normalize(vN), v=normalize(cameraPosition-vP), r=reflect(-v,n);
      float f=pow(1.-max(dot(n,v),0.),4.), top=.5+.5*n.y;
      float key=box(r,vec3(-.5,.75,.55),.17), strip=box(r,vec3(.9,.1,.35),.09), low=smoothstep(-.1,-.9,r.y);
      vec3 red=vec3(.50,.006,.014)*(.16+.85*top*top)+vec3(1.,.72,.66)*key*.95+vec3(1.,.25,.2)*strip*.7+vec3(.6,.01,.02)*low*.25+vec3(1.,.10,.07)*f*.7;
      float sky=mix(.025,.62,smoothstep(-.25,.8,r.y));
      vec3 steel=vec3(.86,.88,.93)*sky+vec3(1.)*key*1.1+vec3(.9)*strip*.6+vec3(.55,.012,.02)*low*.8+vec3(.7,.75,.85)*f*.4;
      vec3 dark=vec3(.030,.031,.036)*(.3+top)+vec3(.9)*key*.7+vec3(.8,.82,.9)*strip*.5+vec3(.55,.012,.02)*low*.4+vec3(.7,.75,.85)*f*.45;
      vec3 c=vLook.x<.5?red:(vLook.x<1.5?steel:dark);
      c+=vec3(1.,.25,.2)*vLook.y*(f*1.6+.06);
      float fog=smoothstep(11.5,7.,length(cameraPosition-vP));
      gl_FragColor=vec4(c*mix(.30,1.,fog),1.);
    }`,
  }), AMINOS.length);
  const look = new THREE.InstancedBufferAttribute(new Float32Array(AMINOS.length * 2), 2);
  AMINOS.forEach((a, i) => look.setXY(i, a.kind, 0)); beads.geometry.setAttribute('look', look);
  beads.frustumCulled = false; rig.add(beads);
  const dust = createDust(small ? 120 : 260, '#ff7a55', [8, 8, 7], 0.95); scene.add(dust);

  const v = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3();
  const size = AMINOS.map((a) => 0.158 * Math.cbrt(a.grams)); // volume follows grams
  const glow = new Float32Array(AMINOS.length);
  const screen = AMINOS.map(() => ({ x: 0, y: 0, r: 0, depth: 0 }));
  let aspect = 1, portrait = false, W = 1, H = 1;
  return {
    scene, camera, screen,
    resize(w, h, dpr) {
      W = w; H = h; aspect = w / h; portrait = aspect < 0.95; camera.aspect = aspect; camera.updateProjectionMatrix();
      back.uniforms.aspect.value = aspect;
      strands.material.uniforms.res.value.set(w * dpr, h * dpr); strands.material.uniforms.width.value = (small ? 1.7 : 1.05) * dpr;
      dust.material.uniforms.px.value = dpr;
    },
    // local: 0 as the cut opens, 1 strands at rest, 2 beads at rest, 2.6 leaving
    update({ time, local, pointer, active }) {
      const chain = ss(1.12, 1.85, local), leave = clamp01((local - 2.3) / 0.6);
      const dist = mix(portrait ? 9.4 : 8.2, portrait ? 10.6 : 8.9, chain);
      const viewH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360), viewW = viewH * aspect;
      const cx = portrait ? 0 : viewW * mix(0.12, 0.19, chain), cy = portrait ? viewH * mix(0.10, 0.19, chain) : 0;
      const squash = portrait ? mix(1, 0.40, chain) : mix(1.05, 0.60, chain);
      rig.position.set(cx, cy + (1 - local) * 0.9 * (local < 1 ? 1 : 0), 0);
      rig.scale.set(portrait ? mix(0.86, 0.64, chain) : 1.06, squash, portrait ? 0.86 : 1.06);
      rig.rotation.z = mix(-0.2, -0.1, chain) + pointer.x * 0.03;
      u.loosen.value = chain; u.burn.value = ss(1.1, 1.95, local);
      const spin = time * 0.07 + local * 1.25 + pointer.x * 0.25; u.spin.value = spin;
      camera.position.set(pointer.x * 0.25, pointer.y * 0.2, dist); camera.lookAt(0, 0, 0);
      rig.updateMatrixWorld(); camera.updateMatrixWorld();

      AMINOS.forEach((a, i) => {
        const t = 0.05 + (i / (AMINOS.length - 1)) * 0.9;
        coil(t, chain, spin, v);
        const born = ss(1.15 + t * 0.45, 1.5 + t * 0.45, local), drop = Math.max(0, leave * 1.5 - (1 - t) * 0.5) ** 2;
        v.y -= drop * 7;
        glow[i] += ((active === i ? 1 : 0) - glow[i]) * 0.14;
        const s = Math.max(1e-4, size[i] * born * (1 + glow[i] * 0.22));
        sc.set(s / rig.scale.x, s / rig.scale.y, s / rig.scale.z);
        beads.setMatrixAt(i, m.compose(v, q, sc)); look.setY(i, glow[i]);
        const o = screen[i]; v.applyMatrix4(rig.matrixWorld); o.depth = camera.position.distanceTo(v);
        o.r = (s / o.depth) * (H / (2 * Math.tan((camera.fov * Math.PI) / 360)));
        v.project(camera); o.x = (v.x * 0.5 + 0.5) * W; o.y = (0.5 - v.y * 0.5) * H;
      });
      beads.instanceMatrix.needsUpdate = true; look.needsUpdate = true; beads.visible = local > 1.1;
      strands.material.uniforms.time.value = time;
      dust.material.uniforms.time.value = time; dust.material.uniforms.rise.value = local * 0.9;
      back.uniforms.time.value = time; back.uniforms.cool.value = chain * 0.92;
      back.uniforms.focus.value.set(0.5 + cx / viewW, 0.5 + cy / viewH);
    },
  };
}
