// The pack in red haze, with the printed sweep running out behind it. One continuous shot carries the
// second half of the lap: label, buy, contact, and round to the opening again.
import * as THREE from 'three';
import { noise, screenVertex, ss, mix } from './glsl.js';
import { createPouch } from './pouch.js';
import { createStrands } from './strands.js';
import { createDust } from './dust.js';

const map = (img, srgb = true) => { const t = new THREE.Texture(img); Object.assign(t, { flipY: false, colorSpace: srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace, minFilter: THREE.LinearMipmapLinearFilter, needsUpdate: true }); return t; };

// Drawn before the pack: three.js sorts anything flagged `transparent` after opaque meshes.
const BEHIND = { transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, depthWrite: false, depthTest: false };

export function packWorld({ images, anisotropy, small }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

  const back = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false,
    uniforms: { foil: { value: map(images.foil) }, time: { value: 0 }, aspect: { value: 1 }, focus: { value: new THREE.Vector2(0.5, 0.5) }, turn: { value: 0 } },
    vertexShader: screenVertex,
    fragmentShader: /* glsl */`
    uniform sampler2D foil; uniform float time,aspect,turn; uniform vec2 focus; varying vec2 vUv; ${noise}
    void main(){
      vec2 p=(vUv-focus)*vec2(aspect,1.);
      // The foil is thrown far out of focus so it reads as a room, not as a picture.
      vec2 f=(vUv-.5)*vec2(min(1.,aspect/1.78),1.)*.8+.5+vec2(turn*.06,0.);
      float sheet=dot(textureLod(foil,vec2(f.x,1.-f.y),4.6).rgb,vec3(.4));
      float smoke=fbm(p*1.5+vec2(time*.02,-time*.035)+fbm(p*2.3-time*.02)*1.2);
      float red=exp(-dot(p-vec2(.34,.12),p-vec2(.34,.12))*2.6);
      float steel=exp(-dot(p-vec2(-.62,.3),p-vec2(-.62,.3))*2.2);
      vec3 c=vec3(.0022,.0020,.0024);
      c+=vec3(.20,.004,.008)*red*(.03+1.5*smoke*smoke*smoke);
      c+=vec3(.011,.014,.019)*steel*smoke;
      c+=mix(vec3(.07,.07,.08),vec3(.55,.02,.02),smoothstep(-.3,.5,p.x))*sheet*sheet*3.;
      gl_FragColor=vec4(c*smoothstep(-.12,.35,vUv.y),1.);
    }`,
  });
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back);
  backMesh.renderOrder = -10; backMesh.frustumCulled = false; scene.add(backMesh);

  // The solid half of the headline stands behind the pack. The outline of the same letters,
  // which is the real <h1>, sits in front of it.
  const title = new THREE.ShaderMaterial({
    ...BEHIND,
    uniforms: { map: { value: null }, shift: { value: 0 }, fade: { value: 1 } }, vertexShader: screenVertex,
    fragmentShader: /* glsl */`uniform sampler2D map; uniform float shift,fade; varying vec2 vUv;
    void main(){ vec4 t=texture2D(map,vec2(vUv.x,vUv.y-shift)); if(vUv.y-shift<0.||vUv.y-shift>1.) t=vec4(0.); gl_FragColor=vec4(t.rgb,t.a*fade); }`,
  });
  const titleMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), title);
  titleMesh.renderOrder = -5; titleMesh.frustumCulled = false; titleMesh.visible = false; scene.add(titleMesh);

  // The sweep, path traced for V10 from the outlines printed on the pack.
  const sweep = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    ...BEHIND,
    uniforms: { map: { value: map(images.sweep) }, draw: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`uniform sampler2D map; uniform float draw; varying vec2 vUv;
    void main(){ vec4 t=texture2D(map,vec2(vUv.x,1.-vUv.y)); float a=t.a*smoothstep(0.,.12,draw*1.15-vUv.x)*smoothstep(0.,.13,vUv.y)*smoothstep(1.,.93,vUv.y); gl_FragColor=vec4(t.rgb,a); }`,
  }));
  sweep.renderOrder = -3; scene.add(sweep);

  const pouch = createPouch(images.front, anisotropy);
  const pack = new THREE.Group(); pack.add(pouch.group); scene.add(pack);

  // Loose filaments follow the sweep behind the pack. They never cross the print.
  const strands = createStrands({
    count: small ? 90 : 170, segments: small ? 70 : 110, width: 0.85, uniforms: { grow: { value: 1 } },
    path: /* glsl */`vec3 path(float t, vec4 s){
      float a=-3.35+t*3.3+(s.y-.5)*.25, r=1.25+.75*s.z+.12*sin(t*9.+s.x*6.28+time*.4);
      float y=-1.0+t*t*2.3*(.6+.7*s.x)+(s.y-.5)*.34+.05*sin(t*14.+s.z*20.+time*.6);
      return vec3(cos(a)*r,y,-.45-abs(sin(a))*r*.5); }`,
    colour: /* glsl */`uniform float grow; vec4 colour(float t, vec4 s, float d){
      float ends=smoothstep(0.,.25,t)*smoothstep(1.,.55,t), run=pow(fract(t*1.3-time*.09+s.x),14.);
      vec3 c=mix(vec3(.75,.018,.03),vec3(.55,.56,.6),step(.86,s.y));
      return vec4(c+vec3(1.,.45,.25)*run*1.6,ends*grow*(.16+.3*s.z)); }`,
  });
  scene.add(strands);
  const dust = createDust(small ? 90 : 200, '#ff5a48', [8, 5, 6], 0.9); scene.add(dust);

  let portrait = false, aspect = 1, H = 900, room = { buy: 0.5, contact: 0.5, from: 0.3, to: 0.8 };
  return {
    scene, camera, title, titleMesh, pouch,
    setRoom(r) { room = r; },
    resize(w, h, dpr) {
      H = h; aspect = w / h; portrait = aspect < 0.95; camera.aspect = aspect; camera.updateProjectionMatrix();
      back.uniforms.aspect.value = aspect;
      strands.material.uniforms.res.value.set(w * dpr, h * dpr); strands.material.uniforms.width.value = (small ? 1.2 : 0.85) * dpr;
      dust.material.uniforms.px.value = dpr;
    },
    // q: 0 at rest in the opening, 1 a stop later. Before it, -3 label, -2 buy, -1 contact.
    update({ time, q, pointer, intro }) {
      const rise = portrait ? 0.07 : 0.5; // on a phone the copy stands right under the pack
      const dist = portrait ? 8.2 : 6.1, out = ss(0.08, 0.86, q);
      const viewH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360), viewW = viewH * aspect;
      const turn = ss(-2.94, -2.06, q), leave = ss(-1.95, -1.1, q), home = ss(-0.92, -0.04, q);
      // Resting places. On a phone the pack at Buy takes exactly the room the copy leaves above it.
      const top = 64 / H, free = Math.max(0.1, room.buy - top), gap = room.to - room.from + 0.045;
      const hero = { x: 0, y: (portrait ? 0.5 - (room.from - 0.035 + gap / 2) : -0.05) * viewH, s: portrait ? Math.min(viewW * 0.40 / pouch.halfW, viewH * gap * 0.47) : 1.06 };
      const buy = { x: portrait ? 0 : viewW * 0.2, y: portrait ? viewH * (0.5 - top - free / 2) : -0.01 * viewH, s: portrait ? Math.min(viewW * 0.36 / pouch.halfW, viewH * free * 0.47) : 1.06 };
      const label = { x: portrait ? viewW * 0.12 : -viewW * 0.255, y: portrait ? viewH * 0.12 : -0.035 * viewH, s: portrait ? hero.s * 1.5 : 1.12 };
      const at = (k) => mix(mix(label[k], buy[k], turn), hero[k], home);
      const s = at('s'), x = at('x'), base = at('y');
      // It shows its label, turns to face the buyer, leaves upwards, and comes back from below.
      let y = base + leave * (1 - (home > 0 ? 1 : 0)) * 1.3 * viewH - (home > 0 ? (1 - home) * 1.3 * viewH : 0), ry, rx = 0, rz = -0.05 + 0.03 * out;
      if (q < -1) ry = mix(-Math.PI + 0.24 - 0.5 * ss(-3, -3.64, q), -0.2, turn) + leave * 1.5; else ry = mix(-1.7, -0.16, home) + 0.5 * out;
      y += out * 0.35 - (1 - intro) * rise; ry -= (1 - intro) * 1.1;
      if (pouch.group.parent !== pack) pack.add(pouch.group); // the 0 g scene borrows it
      const drift = Math.sin(time * 0.55) * 0.02;
      pack.position.set(x, y + drift, 0); pack.scale.setScalar(s);
      pack.rotation.set(rx - pointer.y * 0.06, ry + pointer.x * 0.16 + pointer.spin, rz);
      pouch.shared.rig.value.set(pointer.x * 0.35 + Math.sin(time * 0.3) * 0.08, pointer.y * 0.2);
      camera.position.set(pointer.x * 0.12, pointer.y * 0.08, dist - out * 1.1); camera.lookAt(0, 0, 0);

      // The sweep's own bend, at 52% across and 68% down its frame, is pinned to the pack's foot. It stays when the pack goes.
      const shown = ss(-2.62, -2, q), grow = 1 + 0.22 * leave * (1 - home), sw = (portrait ? 3.5 : 5.6) * s * grow, sh = sw * (images.sweep.height / images.sweep.width);
      const stay = leave * (1 - home), lift = stay * viewH * (portrait ? 0.03 : 0.42), aside = portrait ? 0 : stay * viewW * 0.10; // above the links of the last stop
      const follow = q > -0.5 ? out * 0.35 - (1 - intro) * rise : 0;
      sweep.scale.set(sw, sh, 1); sweep.position.set(x + 0.02 * s + aside, base + follow + 0.30 * s + drift + lift, -0.6);
      sweep.material.uniforms.draw.value = shown * intro;
      strands.position.set(x + aside, base + follow + drift + lift, 0); strands.scale.setScalar(s * grow); strands.rotation.y = pointer.x * 0.1 + out * 0.8;
      strands.material.uniforms.time.value = time;
      strands.material.uniforms.grow.value = shown * intro * mix(0.7, 1, home) * (1 + out * 1.5);
      dust.material.uniforms.time.value = time; dust.material.uniforms.rise.value = (q + 4) * 1.2;
      back.uniforms.time.value = time; back.uniforms.turn.value = pointer.x + out;
      back.uniforms.focus.value.set(0.5 + x / viewW, 0.5 + base / viewH);
      titleMesh.visible = q > -0.6 && !!title.uniforms.map.value; pack.visible = Math.abs(q + 1) > 0.02;
    },
  };
}
