// World 4, option B: 0 g added sugar. The nought is the headline font's own, cut from solid metal as tall as the
// screen, and the sweep from the pack passes through its opening: behind the left stem, in front of the right.
import * as THREE from 'three';
import { noise, screenVertex, ss, mix } from './glsl.js';
import { createDust } from './dust.js';

// Barlow 800's zero, from the font file: 1000 units to the em.
const OUT = [[23, 199], [23, 501], [23, 596, 79, 654], [135, 712, 228, 712], [321, 712, 377, 654], [433, 596, 433, 501], [433, 199], [433, 104, 377, 46], [321, -12, 228, -12], [135, -12, 79, 46], [23, 104, 23, 199]];
const IN = [[267, 189], [267, 511], [267, 537, 256.5, 553], [246, 569, 228, 569], [210, 569, 199.5, 553], [189, 537, 189, 511], [189, 189], [189, 163, 199.5, 147], [210, 131, 228, 131], [246, 131, 256.5, 147], [267, 163, 267, 189]];
const U = 1 / 362, X = (v) => (v - 228) * U, Y = (v) => (v - 350) * U; // 2 high, centred
const trace = (path, pts) => { pts.forEach((p, i) => (i === 0 ? path.moveTo(X(p[0]), Y(p[1])) : p.length === 2 ? path.lineTo(X(p[0]), Y(p[1])) : path.quadraticCurveTo(X(p[0]), Y(p[1]), X(p[2]), Y(p[3])))); return path; };

export function noughtWorld({ small, sweep: art }) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const back = new THREE.ShaderMaterial({
    depthWrite: false, depthTest: false, uniforms: { time: { value: 0 }, aspect: { value: 1 }, focus: { value: new THREE.Vector2(0.7, 0.5) } }, vertexShader: screenVertex,
    fragmentShader: /* glsl */`
    uniform float time,aspect; uniform vec2 focus; varying vec2 vUv; ${noise}
    void main(){
      vec2 p=(vUv-focus)*vec2(aspect,1.); float s=fbm(p*1.3+vec2(time*.02,-time*.03)+fbm(p*2.2+time*.02)), d=length(p*vec2(1.,.72));
      vec3 c=vec3(.0024,.0022,.0026)+vec3(.30,.006,.011)*exp(-d*d*3.4)*(.10+1.5*s*s)+vec3(.012,.014,.019)*exp(-dot(p-vec2(-.7,.4),p-vec2(-.7,.4))*2.4)*(.3+s);
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const backMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), back); backMesh.renderOrder = -10; backMesh.frustumCulled = false; scene.add(backMesh);

  const shape = trace(new THREE.Shape(), OUT); shape.holes.push(trace(new THREE.Path(), IN));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.30, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.028, bevelOffset: -0.028, bevelSegments: 5, curveSegments: small ? 18 : 32 }); geometry.translate(0, 0, -0.15);
  const rig = { value: new THREE.Vector2() };
  const metal = new THREE.ShaderMaterial({
    uniforms: { rig, time: { value: 0 } },
    vertexShader: 'varying vec3 vN,vP,vO,vM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vO=position; vM=normal; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`
    uniform vec2 rig; uniform float time; varying vec3 vN,vP,vO,vM; ${noise}
    float box(vec3 r,vec3 d,float a,float b){ return smoothstep(a,b,dot(r,normalize(d+vec3(rig,0.)))); }
    void main(){
      vec3 n=normalize(vN), v=normalize(cameraPosition-vP); float face=smoothstep(.9,.995,abs(vM.z));
      // Brushed upright, with the worn patches of the silver lettering on the pack.
      float brush=vnoise(vec2(vO.x*190.,vO.y*5.))*.6+vnoise(vec2(vO.x*430.,vO.y*11.))*.4, worn=fbm(vO.xy*vec2(5.,2.4)+3.);
      n=normalize(n+face*vec3((brush-.5)*.16,(worn-.5)*.10,0.));
      vec3 r=reflect(-v,n); float f=pow(1.-max(dot(n,v),0.),5.);
      float key=box(r,vec3(.35,.62,.70),.55,.98), side=box(r,vec3(.95,.10,.25),.80,.98), warm=box(r,vec3(-.92,-.12,.30),.62,.97), top=box(r,vec3(0.,1.,.05),.55,.95);
      vec3 c=vec3(.060,.062,.068)+vec3(.62,.62,.64)*key*(.55+.75*worn)+vec3(.62,.66,.74)*side*.75+vec3(.62,.64,.70)*top*.55+vec3(.95,.045,.04)*warm*.62+vec3(.35,.05,.05)*f;
      // Light falls off down the face; the sweep in front leaves its colour on the metal.
      c*=mix(1.,.42+.72*smoothstep(-1.05,.95,vO.y),face); c*=.80+.40*brush*face+.20*(1.-face);
      float band=vO.y-(-.12+vO.x*.62); float near=face*smoothstep(-.02,.30,vO.x); c*=1.-near*.62*exp(-pow((band+.16)*4.2,2.)); c+=vec3(.16,.003,.005)*near*exp(-band*band*7.);
      gl_FragColor=vec4(c,1.);
    }`,
  });
  const nought = new THREE.Mesh(geometry, metal); scene.add(nought);

  const map = new THREE.Texture(art); Object.assign(map, { flipY: false, colorSpace: THREE.SRGBColorSpace, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, needsUpdate: true });
  const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1, art.height / art.width), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: map }, draw: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: /* glsl */`uniform sampler2D map; uniform float draw; varying vec2 vUv;
    void main(){ vec4 t=texture2D(map,vec2(vUv.x,1.-vUv.y)); float a=t.a*smoothstep(0.,.12,draw*1.15-vUv.x)*smoothstep(0.,.13,vUv.y)*smoothstep(1.,.93,vUv.y); if(a<.004) discard; gl_FragColor=vec4(t.rgb,a); }`,
  })); ribbon.renderOrder = 4; scene.add(ribbon);
  const dust = createDust(small ? 70 : 150, '#ff6a58', [8, 5, 6], 0.8); scene.add(dust);

  let aspect = 1, portrait = false, room = 0.5, under = 0; // under: the share of a low screen that the menu takes
  return {
    scene, camera,
    setRoom(r) { room = r; },
    resize(w, h, dpr) { aspect = w / h; portrait = aspect < 0.95; under = portrait ? 0 : (62 / h) * Math.min(1, Math.max(0, (790 - h) / 230)); camera.aspect = aspect; camera.updateProjectionMatrix(); back.uniforms.aspect.value = aspect; dust.material.uniforms.px.value = dpr; },
    update({ time, local, pointer }) {
      const come = ss(0.05, 1.0, local), go = ss(1.05, 1.95, local), dist = 6.1, vh = 2 * dist * Math.tan((camera.fov * Math.PI) / 360), vw = vh * aspect;
      const s = portrait ? (room - 0.10) * vh * 0.52 : vh * (0.445 - under * 0.42), x = portrait ? 0 : vw * 0.235, y = (portrait ? vh * (0.5 - (room + 0.075) / 2) : -vh * (0.03 + under * 0.36)) + Math.sin(time * 0.5) * 0.015;
      const turn = mix(1.3, 0.40, come) - go * 0.7 + pointer.x * 0.14 + pointer.spin;
      nought.position.set(x, y, 0); nought.scale.setScalar(s); nought.rotation.set(-pointer.y * 0.05 + 0.03, turn, 0);
      rig.value.set(pointer.x * 0.3 + Math.sin(time * 0.3) * 0.1, pointer.y * 0.2); metal.uniforms.time.value = time;
      ribbon.scale.setScalar(s * 3.5); ribbon.position.set(x + s * 0.12, y + s * 0.30, s * 0.13); ribbon.rotation.set(0, -0.42 + pointer.x * 0.06 - go * 0.2, 0);
      ribbon.material.uniforms.draw.value = ss(0.40, 1.02, local);
      camera.position.set(pointer.x * 0.12, pointer.y * 0.08, dist); camera.lookAt(0, 0, 0);
      dust.material.uniforms.time.value = time; dust.material.uniforms.rise.value = local * 0.8;
      back.uniforms.time.value = time; back.uniforms.focus.value.set(0.5 + x / vw, 0.5 + y / vh);
    },
  };
}
