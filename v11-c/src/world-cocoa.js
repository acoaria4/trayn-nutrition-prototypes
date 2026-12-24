// World 4: a landscape of cocoa powder under one low, warm light. A real height field,
// with its shadows worked out once at start-up, so moving through it is cheap.
import * as THREE from 'three';
import { noise, screenVertex, ss, mix } from './glsl.js';

const fract = (x) => x - Math.floor(x);
const h2 = (x, y) => fract(Math.sin(x * 127.1 + y * 311.7) * 43758.5453);
const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g);
  return mix(mix(h2(i, j), h2(i + 1, j), u), mix(h2(i, j + 1), h2(i + 1, j + 1), u), w); };
const fb = (x, y, o = 4) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vn(x, y); [x, y] = [x * 1.62 + y * 1.2 + 3.1, y * 1.62 - x * 1.2 + 1.7]; a *= 0.5; } return s; };
const PEAK = [1.15, -0.6];
export const height = (x, z) => {
  const dx = x - PEAK[0], dz = z - PEAK[1], wob = 0.75 + 0.55 * fb(Math.atan2(dz, dx) * 1.3 + 5, 2.2);
  const r = Math.hypot(dx, dz * 0.92) / wob;
  const heap = 1.75 * Math.exp(-Math.pow(r * 0.62, 1.45));
  const dunes = 0.34 * Math.pow(1 - Math.abs(2 * fb(x * 0.3 + 9, z * 0.4 + 4, 3) - 0.95), 2) * ss(0.6, 3.4, r);
  // Avalanche tongues run down the heap; crumbs sit everywhere.
  const slip = 0.13 * (fb(Math.atan2(dz, dx) * 5, r * 1.1, 3) - 0.45) * ss(0.1, 0.9, r) * ss(3.2, 1.2, r);
  return heap + dunes + slip + 0.10 * (fb(x * 2.4, z * 2.4) - 0.5) + 0.028 * (fb(x * 9, z * 9, 3) - 0.5);
};

export function cocoaWorld({ small }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  const N = small ? 230 : 380, SX = 13, SZ = 11, light = new THREE.Vector3(-0.80, 0.36, -0.48).normalize();
  const pos = new Float32Array((N + 1) ** 2 * 3), lit = new Float32Array((N + 1) ** 2 * 2), idx = [], H = new Float32Array((N + 1) ** 2);
  const X = (i) => (i / N - 0.5) * SX + 0.6, Z = (j) => (j / N - 0.5) * SZ - 1.2;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const k = j * (N + 1) + i; H[k] = height(X(i), Z(j)); pos.set([X(i), H[k], Z(j)], k * 3); }
  const at = (x, z) => {
    const u = ((x - 0.6) / SX + 0.5) * N, v = ((z + 1.2) / SZ + 0.5) * N;
    if (u < 0 || v < 0 || u >= N || v >= N) return -9;
    const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, k = j * (N + 1) + i;
    return (H[k] * (1 - f) + H[k + 1] * f) * (1 - g) + (H[k + N + 1] * (1 - f) + H[k + N + 2] * f) * g;
  };
  for (let k = 0; k < H.length; k++) {
    const x = pos[k * 3], y = H[k], z = pos[k * 3 + 2]; let shade = 1, open = 0;
    for (let s = 1; s <= 22; s++) { const d = 0.035 * s * (1 + s * 0.09); shade = Math.min(shade, 1 - (at(x + light.x * d, z + light.z * d) - y - light.y * d) * (3.2 / d) * 0.5); }
    for (let a = 0; a < 6; a++) open += Math.max(0, at(x + Math.cos(a * 1.047) * 0.16, z + Math.sin(a * 1.047) * 0.16) - y);
    lit[k * 2] = Math.min(1, Math.max(0, shade)); lit[k * 2 + 1] = 1 / (1 + open * 3.2);
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + 1, c = a + N + 1; idx.push(a, c, b, b, c, c + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('lit', new THREE.BufferAttribute(lit, 2));
  g.setIndex(idx); g.computeVertexNormals();

  const shade = /* glsl */`
  uniform vec3 light; uniform float time;
  vec3 powder(vec3 n, vec3 v, float sh, float ao, float grain){
    vec3 base=mix(vec3(.050,.0215,.0120),vec3(.128,.060,.0345),grain);
    float d=max(dot(n,light),0.), wrap=max((dot(n,light)+.35)/1.35,0.);
    float back=pow(max(dot(-v,light),0.),3.);
    vec3 c=base*(vec3(3.3,2.65,2.05)*d*sh*1.5+vec3(.34,.15,.08)*wrap*(.35+.65*sh)+vec3(.075,.06,.06)*ao*(.4+.6*n.y));
    c+=base*vec3(1.7,1.1,.7)*pow(1.-max(dot(n,v),0.),3.)*(.25+back)*sh;
    return c;
  }`;
  const uniforms = { light: { value: light }, time: { value: 0 } };
  const ground = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'attribute vec2 lit; varying vec3 vP,vN; varying vec2 vL; void main(){ vP=position; vN=normal; vL=lit; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`varying vec3 vP,vN; varying vec2 vL; ${noise} ${shade}
    float bump(vec2 p,float k){ return .55*vnoise(p*34.)+.3*vnoise(p*83.)*k+.22*vnoise(p*190.)*k*k; }
    void main(){
      vec3 v=normalize(cameraPosition-vP); float dist=length(cameraPosition-vP), k=smoothstep(7.,2.,dist);
      vec2 p=vP.xz+vP.y*vec2(.37,.61); float e=.004, b=bump(p,k);
      vec3 n=normalize(normalize(vN)-vec3(bump(p+vec2(e,0.),k)-b,0.,bump(p+vec2(0.,e),k)-b)*(.5+k*.75));
      vec3 c=powder(n,v,vL.x,vL.y,.25+.75*b);
      float fog=smoothstep(4.6,7.6,dist);
      c=mix(c,vec3(.0075,.0034,.0022)+vec3(.060,.024,.010)*exp(-pow((vP.x+3.)*.3,2.))*.5,fog);
      gl_FragColor=vec4(c,1.);
    }`,
  }));
  scene.add(ground);

  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: { time: uniforms.time, aspect: { value: 1 } }, vertexShader: screenVertex,
    fragmentShader: /* glsl */`uniform float time,aspect; varying vec2 vUv; ${noise}
    void main(){ vec2 p=(vUv-vec2(.16,.62))*vec2(aspect,1.);
      float s=fbm(p*1.7+vec2(time*.03,fbm(p*2.-time*.02)));
      vec3 c=vec3(.0050,.0024,.0018)+vec3(.155,.062,.026)*exp(-dot(p,p)*3.)*(.05+1.2*s*s)+vec3(.020,.007,.004)*exp(-length(p)*1.2)*s;
      gl_FragColor=vec4(c,1.); }`,
  }));
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky);

  // Crumbs resting on the surface.
  const crumb = new THREE.IcosahedronGeometry(1, 2), cp = crumb.attributes.position;
  for (let i = 0; i < cp.count; i++) { const x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), k = 0.62 + 0.75 * fb(x * 1.7 + z + 4, y * 1.7 - z + 8, 3); cp.setXYZ(i, x * k, y * k * 0.85, z * k); }
  crumb.computeVertexNormals();
  const count = small ? 420 : 1100;
  const crumbs = new THREE.InstancedMesh(crumb, new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'varying vec3 vP,vN,vO; void main(){ mat4 m=modelMatrix*instanceMatrix; vec4 w=m*vec4(position,1.); vP=w.xyz; vO=position*3.+m[3].xyz*9.; vN=normalize(mat3(m)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`varying vec3 vP,vN,vO; ${noise} ${shade}
    void main(){ float b=vnoise(vO.xy*5.+vO.z*3.); vec3 n=normalize(normalize(vN)+(b-.5)*.7);
      vec3 c=powder(n,normalize(cameraPosition-vP),1.,.8+.2*n.y,.55+.45*b); c+=vec3(.030,.0135,.007); float fog=smoothstep(4.6,7.6,length(cameraPosition-vP));
      gl_FragColor=vec4(mix(c,vec3(.012,.005,.003),fog),1.); }`,
  }), count);
  const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    const a = h2(i, 1) * 6.283, r = 0.15 + 4.6 * h2(i, 2) ** 0.8, x = PEAK[0] + Math.cos(a) * r, z = PEAK[1] + Math.sin(a) * r, s = 0.004 + 0.021 * h2(i, 3) ** 6;
    crumbs.setMatrixAt(i, M.compose(P.set(x, height(x, z) + s * 0.3, z), Q.setFromEuler(E.set(a, r * 9, a * 3)), S.setScalar(s)));
  }
  crumbs.frustumCulled = false; scene.add(crumbs);

  // Powder still falling onto the peak, and the fine haze it throws up.
  const fall = small ? 1500 : 4200, fg = new THREE.BufferGeometry(), seeds = new Float32Array(fall * 4), zero = new Float32Array(fall * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  fg.setAttribute('position', new THREE.BufferAttribute(zero, 3)); fg.setAttribute('seed', new THREE.BufferAttribute(seeds, 4));
  const grains = new THREE.Points(fg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...uniforms, px: { value: 1 }, peak: { value: new THREE.Vector3(PEAK[0], height(...PEAK), PEAK[1]) }, flow: { value: 1 } },
    vertexShader: /* glsl */`attribute vec4 seed; uniform float time,px,flow; uniform vec3 peak; varying float vA,vB,vF;
    void main(){
      float haze=step(.62,seed.w), t=fract(seed.x+time*mix(.30,.05,haze));
      float spread=.03+.055*seed.z*seed.z*3.;
      vec3 p=peak+vec3((seed.y-.5)*spread*(1.+t*1.4),3.4*(1.-t*t)-.02,(seed.z-.5)*spread*(1.+t));
      float a=seed.y*6.283, r=(.1+1.9*t)*(.3+seed.z);
      vec3 q=peak+vec3(cos(a)*r+t*.5,.02+.55*sin(t*3.1)*seed.z-t*.55*r,sin(a)*r);
      p=mix(p,q,haze); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v;
      vF=haze; vB=seed.y; vA=flow*mix(1.,.30*smoothstep(0.,.1,t)*(1.-t),haze);
      gl_PointSize=clamp(px*mix(5.+15.*pow(seed.w/.62,6.),70.+110.*t,haze)/-v.z,1.,160.);
    }`,
    fragmentShader: /* glsl */`varying float vA,vB,vF; void main(){ vec2 q=gl_PointCoord-.5; float r=length(q)*2.; if(r>1.) discard;
      float l=.35+.9*smoothstep(.45,-.45,q.x+q.y*.6); vec3 c=mix(vec3(.30,.155,.090)*l*(.5+vB),vec3(.34,.18,.11),vF);
      gl_FragColor=vec4(c,vA*mix(smoothstep(1.,.7,r),exp(-r*r*3.)*.07,vF)); }`,
  }));
  grains.frustumCulled = false; scene.add(grains);

  let portrait = false; const look = new THREE.Vector3();
  return {
    scene, camera,
    resize(w, h, dpr) { portrait = w / h < 0.95; camera.fov = portrait ? 40 : 30; camera.aspect = w / h; camera.updateProjectionMatrix(); sky.material.uniforms.aspect.value = w / h; grains.material.uniforms.px.value = dpr; },
    // local 0..2, 1 at rest. The camera skims the dunes and climbs to the heap.
    update({ time, local, pointer }) {
      uniforms.time.value = time; const t = local / 2;
      if (portrait) { camera.position.set(mix(0.5, 1.9, t) + pointer.x * 0.1, mix(1.15, 2.1, t), mix(5.9, 5.0, t)); look.set(PEAK[0], mix(0.1, 0.5, t), PEAK[1]); }
      else { camera.position.set(mix(-0.9, 1.5, t) + pointer.x * 0.12, mix(1.0, 1.95, t) + pointer.y * 0.08, mix(3.9, 3.2, t)); look.set(mix(0.1, 0.45, t), mix(1.15, 0.95, t), PEAK[1]); }
      camera.lookAt(look);
    },
  };
}
