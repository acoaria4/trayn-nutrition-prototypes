// World 4: 0 g added sugar. The nought is turned from steel with a red band let into it, and the pack stands
// inside. The protein strands wind round it. The pack is the same one the other scenes use, lent for the shot.
import * as THREE from 'three';
import { noise, screenVertex, ss, mix, clamp01 } from './glsl.js';
import { createStrands } from './strands.js';
import { createDust } from './dust.js';

const v2 = (p) => p.map(([r, y]) => new THREE.Vector2(r, y));
const NARROW = 0.80; // a nought is taller than it is wide
const sharp = (points, seg) => { const g = new THREE.LatheGeometry(points, seg).toNonIndexed(); g.deleteAttribute('normal'); g.computeVertexNormals(); return smoothRound(g); };
// Flat across each facet of the profile, smooth around the turn: how a lathe leaves metal.
function smoothRound(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i += 3) {
    const nr = Math.hypot((n.getX(i)), n.getZ(i)), ny = n.getY(i), cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)), cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)), out = Math.sign(n.getX(i) * cx + n.getZ(i) * cz) || 1;
    for (let k = i; k < i + 3; k++) { const r = Math.hypot(p.getX(k), p.getZ(k)) || 1; n.setXYZ(k, (p.getX(k) / r) * nr * out / NARROW, ny, (p.getZ(k) / r) * nr * out); }
  }
  for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * NARROW);
  return g;
}

export function zeroWorld({ small, pouch }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const back = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { time: { value: 0 }, aspect: { value: 1 }, focus: { value: new THREE.Vector2(0.66, 0.5) }, ground: { value: 0.2 }, heat: { value: 0 } },
    vertexShader: screenVertex,
    fragmentShader: /* glsl */`
    uniform float time,aspect,ground,heat; uniform vec2 focus; varying vec2 vUv; ${noise}
    void main(){
      vec2 p=(vUv-focus)*vec2(aspect,1.);
      float s=fbm(p*1.4+vec2(time*.02,-time*.03)+fbm(p*2.1+time*.02)), d=length(p*vec2(.8,1.));
      vec3 c=vec3(.0024,.0024,.0030)+vec3(.013,.015,.020)*exp(-dot(p-vec2(-.25,.42),p-vec2(-.25,.42))*3.2)*(.25+s);
      c+=vec3(.24,.006,.010)*exp(-d*d*2.6)*(.05+s*s*1.5)*mix(.35,1.0,heat);
      // The floor takes the light and loses it quickly.
      float f=smoothstep(ground+.012,ground-.02,vUv.y);
      vec3 g=vec3(.0045,.0040,.0045)+vec3(.055,.006,.008)*exp(-pow(abs(p.x)/.75,2.))*exp((vUv.y-ground)*7.)*(.7+.5*vnoise(vUv*vec2(aspect*220.,520.)))*mix(1.1,.65,heat);
      gl_FragColor=vec4(mix(c,g,f),1.);
    }`,
  });
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back); backMesh.renderOrder = -10; backMesh.frustumCulled = false; scene.add(backMesh);

  const centre = new THREE.Vector3(), heat = { value: 0 }, rig = { value: new THREE.Vector2() };
  const metal = (base, gloss, grain, glow = 0) => new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { base: { value: new THREE.Color(...base) }, heat, rig, modelC: { value: centre } },
    vertexShader: 'varying vec3 vN,vP,vO,vA; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vO=position; vN=mat3(modelMatrix)*normal; vA=mat3(modelMatrix)*vec3(0.,1.,0.); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`
    uniform vec3 base,modelC; uniform float heat; uniform vec2 rig; varying vec3 vN,vP,vO,vA; ${noise}
    float box(vec3 r,vec3 d,float a,float b){ return smoothstep(a,b,dot(r,normalize(d+vec3(rig,0.)))); }
    void main(){
      vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n;
      vec2 o=vO.xz/vec2(.80,1.); float R=length(o), a=atan(o.y,o.x);
      vec3 r=reflect(-v,n); float f=pow(1.-max(dot(n,v),0.),4.);
      float key=box(r,vec3(-.55,.75,.62),.72,.99), strip=box(r,vec3(.95,.15,.30),.90,.985), rim=box(r,vec3(-.2,.35,-1.),.55,.95), low=smoothstep(.1,-.9,r.y);
      vec3 c=base*(.10+.75*max(dot(n,normalize(vec3(-.45,.8,.55))),0.)+.18*max(dot(n,vec3(.9,.1,.4)),0.));
      c+=${gloss.toFixed(3)}*(vec3(1.,.97,.95)*key*.75+vec3(.9,.93,1.)*strip*.65+vec3(1.,.12,.10)*(rim*.45+low*.16)*mix(.5,1.,heat)+vec3(.55,.6,.7)*f*.35);
      // Turned faces: marks run round the centre, so a lamp shows as a wedge of light, not as a spot.
      vec3 A=normalize(vA), T=normalize(cross(A,vP-dot(vP-(modelC),A)*A-modelC)+1e-5); float flatFace=smoothstep(.80,.97,abs(dot(n,A)));
      float marks=${grain.toFixed(3)}*(vnoise(vec2(R*150.,a*2.))+.6*vnoise(vec2(R*420.,a*5.)));
      vec3 h1=normalize(normalize(vec3(-.55,.85,.45)+vec3(rig,0.))+v), h2=normalize(normalize(vec3(.9,-.25,.35))+v);
      float w1=pow(max(1.-pow(dot(T,h1),2.),0.),70.), w2=pow(max(1.-pow(dot(T,h2),2.),0.),240.);
      vec3 turned=base*(.17+.30*max(dot(n,normalize(vec3(-.3,.7,.6))),0.))+${gloss.toFixed(3)}*(.35+marks)*(vec3(1.,.96,.93)*w1*.62+vec3(1.,.13,.10)*w2*.50*mix(.4,1.,heat))+base*w1*.8;
      c=mix(c,turned,flatFace);
      c+=vec3(1.,.05,.03)*${glow.toFixed(3)}*(.25+heat);
      c*=mix(1.,.16,smoothstep(7.,10.6,length(cameraPosition-vP)));      // the far end falls into the dark
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const rubber = metal([0.012, 0.0115, 0.013], 0.30, 0.8), red = metal([0.56, 0.008, 0.016], 0.36, 0.6, 0.012), steel = metal([0.15, 0.155, 0.17], 0.95, 0.8);
  const seg = small ? 120 : 220, nought = new THREE.Group(), pack = new THREE.Group(); scene.add(nought, pack);
  const add = (points, mat) => nought.add(new THREE.Mesh(sharp(points, seg), mat));
  add(v2([[1.29, -0.17], [1.33, -0.22], [1.415, -0.22], [1.43, -0.19], [1.43, 0.19], [1.415, 0.22], [1.33, 0.22], [1.29, 0.17], [1.29, -0.17]]), steel);
  add(v2([[1.43, -0.185], [1.635, -0.185], [1.635, 0.185], [1.43, 0.185]]), red);
  add(v2([[1.635, -0.19], [1.65, -0.23], [1.705, -0.23], [1.72, -0.21], [1.72, 0.21], [1.705, 0.23], [1.65, 0.23], [1.635, 0.19]]), steel);
  add(v2([[1.72, -0.15], [1.80, -0.13], [1.80, 0.13], [1.72, 0.15]]), rubber);

  // Strands wound round the plates, thrown wider as the bar goes up.
  const strands = createStrands({
    count: small ? 150 : 300, segments: small ? 110 : 170, width: 1, uniforms: { heat, spin: { value: 0 } }, depthTest: true,
    path: /* glsl */`uniform float heat,spin; vec3 path(float t, vec4 s){
      float a=s.x*6.2832+t*(5.+4.*s.z)+spin*(1.+s.y*.6), along=(fract(s.y*17.7)-.5)*1.1;
      along+=(t-.5)*1.5*(s.z-.5)+.10*sin(t*9.+s.x*20.);
      float R=1.84+.05*s.z+heat*(.06+.62*s.z*s.z)*(.5+.5*sin(t*3.1416))+.04*sin(t*13.+s.y*30.+time*.7);
      return vec3(cos(a)*R*.84,along,sin(a)*R); }`,
    colour: /* glsl */`uniform float heat; vec4 colour(float t, vec4 s, float d){
      float ends=smoothstep(0.,.3,t)*smoothstep(1.,.6,t), run=pow(fract(t*1.4-time*.14+s.x*3.),18.);
      vec3 c=mix(mix(vec3(.62,.010,.016),vec3(1.,.085,.03),s.z<.25?1.:.3),vec3(.62,.64,.70),step(.86,s.x));
      return vec4(c+vec3(1.,.5,.3)*run*1.6,ends*(.03+.42*heat)*(.3+.7*s.w)*smoothstep(11.5,5.,d)); }`,
  });
  nought.add(strands);
  const chalk = createDust(small ? 130 : 300, '#a8928a', [8, 6, 8], 0.62); scene.add(chalk);

  let aspect = 1, portrait = false, room = 0.5;
  return {
    scene, camera,
    setRoom(r) { room = r; },
    resize(w, h, dpr) {
      aspect = w / h; portrait = aspect < 0.95; camera.aspect = aspect; camera.updateProjectionMatrix(); back.uniforms.aspect.value = aspect;
      strands.material.uniforms.res.value.set(w * dpr, h * dpr); strands.material.uniforms.width.value = (small ? 1.5 : 1.05) * dpr; chalk.material.uniforms.px.value = dpr;
    },
    // local: 0 as the cut opens, 1 at rest, 2 as the next cut closes.
    update({ time, local, pointer }) {
      const come = ss(0.1, 1.0, local), go = ss(1.0, 2.0, local), dist = portrait ? 9.4 : 8.6;
      heat.value = clamp01(ss(0.35, 1, local) * 0.7 + go * 0.3); rig.value.set(pointer.x * 0.3, pointer.y * 0.2);
      const vh = 2 * dist * Math.tan((camera.fov * Math.PI) / 360), vw = vh * aspect, k = portrait ? Math.min(vw * 0.44 / 1.62, (room - 0.02) * vh / 3.96) : 1.0;
      const x = portrait ? 0 : vw * 0.20, y = portrait ? vh * (0.5 - (room + 0.02) / 2) : 0, drift = Math.sin(time * 0.6) * 0.02;
      // It swings round from its edge, as a coin does, and the pack turns to meet the reader.
      nought.position.set(x, y + drift, 0); nought.scale.setScalar(k); nought.rotation.order = 'YXZ';
      nought.rotation.set(Math.PI / 2 - 0.04 - pointer.y * 0.05, mix(-1.45, -0.46, come) + go * 0.55 + pointer.x * 0.12, 0);
      if (pouch.group.parent !== pack) pack.add(pouch.group);
      pack.position.set(x, y - 0.02 + drift * 1.8, 0.05); pack.scale.setScalar(k * 1.06);
      pack.rotation.set(-pointer.y * 0.06, mix(1.1, 0.10, come) - go * 0.35 + pointer.x * 0.16 + pointer.spin, -0.05);
      pouch.shared.rig.value.set(pointer.x * 0.35 + Math.sin(time * 0.3) * 0.08, pointer.y * 0.2);
      centre.copy(nought.position);
      strands.material.uniforms.spin.value = time * 0.16 + local * 1.4; strands.material.uniforms.time.value = time;
      camera.position.set(pointer.x * 0.15, pointer.y * 0.1, dist); camera.lookAt(0, 0, 0);
      chalk.material.uniforms.time.value = time; chalk.material.uniforms.rise.value = local * 0.8;
      back.uniforms.time.value = time; back.uniforms.focus.value.set(0.5 + x / vw, 0.5 + y / vh); back.uniforms.ground.value = portrait ? -1 : 0.5 - (1.98 * k) / vh;
    },
  };
}
