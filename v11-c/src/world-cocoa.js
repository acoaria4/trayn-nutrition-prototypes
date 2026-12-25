// World 4: cocoa falling onto a growing heap. The powder is path traced in Blender
// (tools/cocoa_render.py) and scrubbed by scroll; the haze behind it and the last fine dust
// in front are live, so the scene never freezes while someone is reading.
import * as THREE from 'three';
import { noise, screenVertex } from './glsl.js';
import { createFilm } from './film.js';

export async function cocoaWorld({ small }) {
  const scene = new THREE.Scene(), camera = new THREE.Camera(), films = {};
  const u = { time: { value: 0 }, aspect: { value: 1 }, a: { value: null }, b: { value: null }, blend: { value: 0 }, on: { value: 0 }, fit: { value: new THREE.Vector4(1, 1, 0, 0) }, peak: { value: new THREE.Vector2(0.6, 0.5) } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: u, vertexShader: screenVertex,
    fragmentShader: /* glsl */`
    uniform float time,aspect,blend,on; uniform sampler2D a,b; uniform vec4 fit; uniform vec2 peak; varying vec2 vUv; ${noise}
    void main(){
      vec2 p=(vUv-peak)*vec2(aspect,1.);
      float s=fbm(p*1.6+vec2(time*.025,fbm(p*2.2-time*.02)));
      vec3 c=vec3(.0050,.0024,.0017);
      c+=vec3(.105,.040,.016)*exp(-dot(p-vec2(-.42,-.05),p-vec2(-.42,-.05))*2.2)*(.06+1.3*s*s);
      c+=vec3(.120,.050,.022)*exp(-pow(abs(p.x)/.20,1.6))*smoothstep(-.35,.25,p.y)*s*s*.9;  // light caught in the dust around the stream
      vec2 q=(vUv-.5)*fit.xy+.5+fit.zw; q.y=1.-q.y;
      vec4 A=texture2D(a,q), B=texture2D(b,q); float al=mix(A.a,B.a,blend);
      vec3 col=mix(A.rgb*A.a,B.rgb*B.a,blend)*1.22;   // premultiplied, so soft edges blend cleanly
      gl_FragColor=vec4(mix(c,col+c*(1.-al),on),1.);
    }`,
  }));
  quad.frustumCulled = false; scene.add(quad);

  // Live fines: placed in screen space around the peak each rendered frame reports.
  const n = small ? 260 : 620, g = new THREE.BufferGeometry(), seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 4));
  const dust = new THREE.Points(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, uniforms: { ...u, unit: { value: 0.2 }, px: { value: 1 } },
    vertexShader: /* glsl */`attribute vec4 seed; uniform float time,aspect,unit,px; uniform vec2 peak; varying float vA,vH;
    void main(){
      float haze=step(.86,seed.w), t=fract(seed.x+time*mix(.42,.05,haze)*(.7+.6*seed.y));
      float w=(seed.z-.5); w=sign(w)*pow(abs(w)*2.,2.2)*.5;
      vec2 f=vec2(w*(.34+.30*t),3.*(1.-t*t)), h=vec2((seed.z-.5)*(.5+2.6*t),.05+.55*sin(t*3.1)*seed.y-.5*t*abs(seed.z-.5));
      vec2 p=peak+mix(f,h,haze)*unit*vec2(1./aspect,1.);
      gl_Position=vec4(p*2.-1.,0.,1.); vH=haze; vA=mix(.55*(.3+seed.y)*smoothstep(1.,.9,t),.035*smoothstep(0.,.2,t)*(1.-t),haze);
      gl_PointSize=px*mix(1.1+1.7*pow(seed.w,5.),60.+90.*t,haze); }`,
    fragmentShader: /* glsl */`varying float vA,vH; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard;
      gl_FragColor=vec4(mix(vec3(.30,.135,.070),vec3(.42,.20,.11),vH),vA*mix(smoothstep(1.,.4,r),exp(-r*r*3.5)*(1.-r),vH)); }`,
  }));
  dust.frustumCulled = false; dust.renderOrder = 2; scene.add(dust);

  let portrait = false, aspect = 1;
  const url = (k) => new URL(`../assets/cocoa/${k}`, import.meta.url).href;
  const use = async (k) => { if (!films[k]) { films[k] = createFilm(url(k)); (await films[k]).load(); } return films[k]; };
  let film = null, wanted = '', at = -1, before = -1, calm = 0, clock = 0;
  return {
    scene, camera,
    resize(w, h, dpr) {
      aspect = w / h; portrait = aspect < 0.95; u.aspect.value = aspect; dust.material.uniforms.px.value = dpr;
      const k = portrait ? 'tall' : 'wide'; if (k !== wanted) { wanted = k; use(k).then((f) => { if (wanted === k) film = f; }, (e) => console.warn('Cocoa frames unavailable', e)); }
    },
    // local 0..2, 1 at rest, 2 as the next cut closes.
    update({ time, local }) {
      u.time.value = time; if (!film) return;
      // Two frames are blended while scrolling. Once it stops, the shot settles on one, so every grain is sharp.
      const last = film.info.at.length - 1, x = (local / 2) * last, dt = Math.min(0.1, Math.max(0, time - clock)); clock = time;
      calm = Math.abs(x - before) < 0.004 ? calm + dt : 0; before = x;
      const goal = calm > 0.08 ? Math.round(x) : x; at = at < 0 || Math.abs(goal - at) > 1.5 ? goal : at + (goal - at) * (1 - Math.exp(-dt * (calm > 0.08 ? 7 : 40)));
      if (calm > 0.08 && Math.abs(goal - at) < 0.01) at = goal;
      const now = film.seek(at / last); if (!now || !film.ready) return;
      const fa = film.info.width / film.info.height, sx = Math.min(1, aspect / fa), sy = Math.min(1, fa / aspect);
      // Fill the screen; when the sides must be cropped, keep the heap rather than the empty left.
      const room = (1 - sx) / 2, shift = portrait ? 0 : Math.min(room, room * 0.75);
      u.fit.value.set(sx, sy, shift, portrait ? 0 : -(1 - sy) * 0.1);
      u.a.value = film.a; u.b.value = film.b; u.blend.value = now.blend; u.on.value = 1;
      const [px, py, unit] = now.peak; u.peak.value.set((px - 0.5 - u.fit.value.z) / sx + 0.5, (py - 0.5 - u.fit.value.w) / sy + 0.5); dust.material.uniforms.unit.value = unit / sy;
    },
  };
}
