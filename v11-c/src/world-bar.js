// World 3: a tablet of dark chocolate seen across its surface, every square moulded with the TRAYN mark.
// A ripple runs through it and squares snap free. An illustration of the flavour; the product is a powder.
import * as THREE from 'three';
import { noise, screenVertex, ss, mix, clamp01 } from './glsl.js';

const NX = 18, NZ = 17, SLAB = 0.24, RISE = 0.20, FX = 9, FZ = 10; // grid, thickness, moulding, and the square that is offered up
const HEIGHT = /* glsl */`
uniform sampler2D mark;
float edge(vec2 p){ vec2 q=pow(abs(p)/.485,vec2(9.)); return .485*(1.-pow(q.x+q.y,1./9.)); }        // corners rounded, as they leave a mould
float relief(vec2 p){
  float d=edge(p), t=clamp((d-.012)/.125,0.,1.);
  float h=${RISE.toFixed(2)}*mix(t,t*t*(3.-2.*t),.55);              // the slope of the mould, softened at both ends
  h-=.013*smoothstep(.155,.195,d);                                   // a shallow tray for the mark
  return h+.042*texture2D(mark,vec2(p.x,-p.y)/.80+.5).r;
}`;

export function barWorld({ small, markImage }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const mark = new THREE.Texture(markImage); Object.assign(mark, { minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, needsUpdate: true });
  const u = { mark: { value: mark }, time: { value: 0 }, sway: { value: new THREE.Vector2() }, far: { value: 9 }, eye: { value: new THREE.Vector2(1, 1) }, dim: { value: 0 } };
  const back = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: {}, vertexShader: screenVertex, fragmentShader: 'void main(){ gl_FragColor=vec4(.0030,.0014,.0010,1.); }' }));
  back.renderOrder = -10; back.frustumCulled = false; scene.add(back);

  // One square: a moulded top, and four plain walls that only show once it has been broken out.
  const n = small ? 16 : 24, top = new THREE.PlaneGeometry(1, 1, n, n).rotateX(-Math.PI / 2), pos = [], side = [], idx = [];
  { const p = top.attributes.position; for (let i = 0; i < p.count; i++) { const warp = (v) => Math.sign(v) * 0.5 * (1 - (1 - Math.abs(v) * 2) ** 1.6); pos.push(warp(p.getX(i)), 0, warp(p.getZ(i))); side.push(0, 0, 0); } idx.push(...top.index.array); }
  for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const b = pos.length / 3; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x * 0.485 + (x ? 0 : s * 0.485), y, z * 0.485 + (z ? 0 : s * 0.485)); side.push(x, 1, z); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('side', new THREE.Float32BufferAttribute(side, 3)); g.setIndex(idx);
  const N = NX * NZ, near = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), seedA = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  const rnd = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < N; i++) seedA.setX(i, rnd(i, 5));
  g.setAttribute('near', near); g.setAttribute('seed', seedA);
  const LIGHT = /* glsl */`
    uniform vec2 sway,eye; uniform float far,dim;
    float box(vec3 r,vec3 d,vec2 s,float e){
      d=normalize(d+vec3(sway.x,0.,sway.y)); vec3 U=normalize(cross(vec3(0.,1.,.001),d)), V=cross(d,U); float k0=dot(r,d), k=max(k0,.02);
      vec2 q=vec2(dot(r,U),dot(r,V))/k; e+=min(length(fwidth(q))*.9,.5); q=abs(q); vec2 m=smoothstep(s+e,s-e,q); return k0<=.02?0.:m.x*m.y;
    }
    // Tempered chocolate: a soft satin bloom from each lamp and a tighter glint inside it.
    vec3 chocolate(vec3 n,vec3 v,vec3 P,float ao,float matt){
      vec3 r=reflect(-v,n); float nv=max(dot(n,v),0.), f=.045+.55*pow(1.-nv,5.);
      float k=max((dot(n,normalize(vec3(-.55,.62,-.55)))+.25)/1.25,0.), l=max(dot(n,normalize(vec3(.75,.35,.55))),0.);
      vec3 c=mix(vec3(.066,.0190,.0074),vec3(.100,.036,.016),max(matt,0.))*(.10+1.15*k*k+.22*l)*ao;
      vec3 A=vec3(-.62,.62,-.95), B=vec3(.95,.30,-.45), C=vec3(-.16,.80,.66);
      vec3 e=vec3(1.,.62,.40)*box(r,A,vec2(.40,.14),.36)*2.1+vec3(1.,.80,.62)*box(r,A,vec2(.26,.045),.07)*8.;
      e+=vec3(1.,.09,.06)*(box(r,B,vec2(.30,.45),.45)*3.6+box(r,B,vec2(.08,.40),.09)*6.);
      e+=vec3(1.,.74,.54)*(box(r,C,vec2(.60,.20),.45)*1.3+box(r,C,vec2(.50,.030),.09)*6.)+vec3(.05,.03,.024);
      c+=e*f*mix(1.,.16,matt)*mix(.25,1.,ao);
      return mix(c*1.42,vec3(.0030,.0014,.0010),smoothstep(far-1.2,far+5.2,length(cameraPosition-P)));
    }`;
  const tiles = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({
    uniforms: u, side: THREE.DoubleSide,
    vertexShader: /* glsl */`
    attribute vec3 side; attribute vec4 near; attribute float seed; varying vec3 vP,vSide; varying vec2 vQ; varying vec4 vNear; varying float vY,vSeed; varying mat3 vM; ${HEIGHT}
    void main(){
      vec3 p=position; vQ=p.xz; vSide=side; vNear=near; vSeed=seed;
      p.y=side.y>.5?position.y*${SLAB.toFixed(2)}:${SLAB.toFixed(2)}+relief(p.xz)*step(.0001,edge(p.xz)); vY=p.y;
      vM=mat3(modelMatrix)*mat3(instanceMatrix); vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: /* glsl */`
    varying vec3 vP,vSide; varying vec2 vQ; varying vec4 vNear; varying float vY,vSeed; varying mat3 vM; ${noise} ${HEIGHT} ${LIGHT}
    void main(){
      vec3 v=normalize(cameraPosition-vP), n; float ao=1., matt=0.;
      if(vSide.y>.5){                                               // a broken face: dull, crumbly, a little paler
        vec2 q=vec2(dot(vQ,vec2(vSide.z,vSide.x)),vY)*vec2(9.,13.)+vSeed*40.; float e=.12;
        float a=fbm(q), bx=fbm(q+vec2(e,0.)), by=fbm(q+vec2(0.,e));
        n=normalize(vec3(vSide.x,0.,vSide.z)+vec3(vSide.z,0.,vSide.x)*(a-bx)*3.2+vec3(0.,1.,0.)*(a-by)*3.2); ao=.45+.75*a; ao*=smoothstep(-.10,.24,vY); matt=1.;
      } else {
        float e=.00105*length(cameraPosition-vP), h=relief(vQ); n=normalize(vec3((h-relief(vQ+vec2(e,0.)))/e,1.,(h-relief(vQ+vec2(0.,e)))/e));
        // Moulded chocolate is never quite flat.
        vec2 w=vQ*3.+vSeed*50.; n.xz+=(vec2(vnoise(w),vnoise(w+9.))-.5)*.035; n=normalize(n);
        ao=mix(.22,1.,smoothstep(-.005,.15,edge(vQ))); matt=-.45*texture2D(mark,vec2(vQ.x,-vQ.y)/.80+.5).r; // the raised mark takes the best polish
      }
      // Neighbours standing higher hold the light off.
      vec4 d=vec4(.5-vQ.x,.5+vQ.x,.5-vQ.y,.5+vQ.y), s=clamp(vNear*1.5,0.,1.)*exp(-d*2.6);
      ao*=(1.-.80*s.x)*(1.-.45*s.y)*(1.-.45*s.z)*(1.-.80*s.w);
      n=normalize(vM*n); if(dot(n,v)<0.) n=-n;
      gl_FragColor=vec4(chocolate(n,v,vP,ao,matt),1.);
    }`,
  }), N);
  tiles.frustumCulled = false;
  const slab = new THREE.Group(); slab.add(tiles); scene.add(slab);

  // Splinters where it broke.
  const chip = new THREE.IcosahedronGeometry(1, 1); { const p = chip.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.6 * rnd(Math.round(p.getX(i) * 9) + Math.round(p.getY(i) * 9) * 7 + Math.round(p.getZ(i) * 9) * 31, 2); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.6, p.getZ(i) * k); } chip.computeVertexNormals(); }
  const C = small ? 40 : 90, chips = new THREE.InstancedMesh(chip, new THREE.ShaderMaterial({ uniforms: u,
    vertexShader: 'varying vec3 vP,vN; void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP,vN; ${LIGHT} void main(){ vec3 v=normalize(cameraPosition-vP); gl_FragColor=vec4(chocolate(normalize(vN),v,vP,1.,.55),1.); }` }), C);
  chips.frustumCulled = false; slab.add(chips);

  const lifts = new Float32Array(N), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), YAW = -0.50;
  const get = (x, z) => (x < 0 || z < 0 || x >= NX || z >= NZ ? 0 : lifts[z * NX + x]);
  let aspect = 1, portrait = false, room = 0.6;
  return {
    scene, camera,
    setRoom(r) { room = r; },
    resize(w, h) { aspect = w / h; portrait = aspect < 0.95; camera.aspect = aspect; camera.updateProjectionMatrix(); },
    // local: 0 as the cut opens, 1 at rest, 2 as the next cut closes.
    update({ time, local, pointer }) {
      const open = ss(0.30, 1.0, local), go = ss(1.05, 2.0, local), front = mix(-9, 11, clamp01(local / 1.05)), front2 = mix(-9, 11, clamp01((local - 0.95) / 0.95));
      for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        const i = z * NX + x, dx = x - FX, dz = z - FZ, d2 = dx * dx + dz * dz, r = rnd(i, 1), along = dx * 0.86 + dz * 0.5 + (r - 0.5) * 1.6;
        const loose = Math.exp(-d2 / 5.5) * (r > 0.42 ? 1 : 0.12) * (0.25 + 0.75 * rnd(i, 3));
        let l = loose * open * 0.85 + Math.exp(-((along - front) ** 2) / 1.7) * 0.34 + Math.exp(-((along - front2) ** 2) / 2.2) * 0.5 * go + go * loose * 2.2;
        l += Math.sin(time * 0.7 + r * 30) * 0.035 * loose * open;
        if (!d2) l = open * 1.34 + go * 1.4 + Math.sin(time * 0.6) * 0.035 * open;
        lifts[i] = l;
      }
      for (let z = 0; z < NZ; z++) for (let x = 0; x < NX; x++) {
        const i = z * NX + x, l = lifts[i], hero = x === FX && z === FZ, t = Math.min(1, l) * 0.30;
        near.setXYZW(i, get(x + 1, z) - l, get(x - 1, z) - l, get(x, z + 1) - l, get(x, z - 1) - l);
        if (hero) e.set(0.62 * open + pointer.y * -0.10 + Math.sin(time * 0.5) * 0.03, (-YAW * 0.75 + Math.sin(time * 0.37) * 0.09 + pointer.x * 0.25 + pointer.spin) * open + go * 0.9, -0.10 * open, 'YXZ');
        else e.set((rnd(i, 7) - 0.5) * (0.035 + t * 1.6), (rnd(i, 8) - 0.5) * t, (rnd(i, 9) - 0.5) * (0.035 + t * 1.6), 'XYZ');
        tiles.setMatrixAt(i, m.compose(v.set(x - FX, l, z - FZ), q.setFromEuler(e), one));
      }
      tiles.instanceMatrix.needsUpdate = true; near.needsUpdate = true;
      for (let i = 0; i < C; i++) {
        const a = rnd(i, 11) * 6.283, r = 0.45 + 2.3 * rnd(i, 12) ** 1.4, s = (0.012 + 0.055 * rnd(i, 13) ** 3) * open, h = (0.35 + 1.75 * rnd(i, 14)) * open + go * 2.2 * rnd(i, 15) + Math.sin(time * 0.5 + i) * 0.03;
        e.set(time * 0.12 * (rnd(i, 16) - 0.5) + i, i * 2.1 + local * 2, time * 0.1 * (rnd(i, 17) - 0.5), 'XYZ'); chips.setMatrixAt(i, m.compose(v.set(Math.cos(a) * r, h, Math.sin(a) * r), q.setFromEuler(e), new THREE.Vector3(s, s, s)));
      }
      chips.instanceMatrix.needsUpdate = true;
      const dist = portrait ? mix(8.6, 7.7, open) : mix(8.9, 8.2, open), tilt = portrait ? 0.80 : 0.66, vh = 2 * dist * Math.tan((camera.fov * Math.PI) / 360);
      slab.rotation.y = YAW + (local - 1) * 0.07 + pointer.x * 0.03;
      // The offered square sits in the right half, or on a phone in the upper half.
      const ox = portrait ? 0 : vh * aspect * 0.205, oy = portrait ? vh * (0.5 - (room + 0.12) / 2) : 0.02 * vh;
      camera.position.set(pointer.x * 0.2, Math.sin(tilt) * dist, Math.cos(tilt) * dist); camera.lookAt(0, 0, 0);
      slab.position.set(ox, 0, 0).addScaledVector(v.set(0, Math.cos(tilt), -Math.sin(tilt)), oy - 0.62);
      u.time.value = time; u.far.value = dist + 0.6; u.sway.value.set(pointer.x * 0.16 + Math.sin(time * 0.22) * 0.05, pointer.y * 0.12);
    },
  };
}
