// The pouch: a mesh whose outline is measured from the approved pack photographs.
// The print keeps its own studio lighting. Only the silver lettering and the foil's rim
// pick up live reflections, so the artwork is never re-lit or darkened.
import * as THREE from 'three';
import { ss } from './glsl.js';

const COLS = 48, ROWS = 80;

function measure(img) {
  const c = document.createElement('canvas');
  c.width = 420; c.height = Math.round((420 * img.height) / img.width);
  const x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(img, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data, edges = [];
  for (let y = 0; y < c.height; y++) {
    let l = c.width, r = -1;
    for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 112) { l = Math.min(l, i); r = i; }
    if (r - l > 3) edges.push([l, r, y]);
  }
  return {
    edges, left: Math.min(...edges.map((e) => e[0])), right: Math.max(...edges.map((e) => e[1])),
    top: edges[0][2], bottom: edges.at(-1)[2], w: c.width, h: c.height,
  };
}

function face(p, dir, halfW) {
  const pos = [], uvs = [], idx = [];
  for (let r = 0; r <= ROWS; r++) {
    const t = 0.5 - 0.5 * Math.cos((Math.PI * r) / ROWS);
    const e = p.edges[Math.round(t * (p.edges.length - 1))];
    const seam = ss(0.09, 0.24, t) * (1 - ss(0.86, 1.02, t));
    const zip = 0.014 * Math.exp(-(((t - 0.105) / 0.012) ** 2));
    for (let c = 0; c <= COLS; c++) {
      const u = c / COLS, a = Math.abs(u * 2 - 1);
      const px = e[0] + (e[1] - e[0]) * (dir > 0 ? u : 1 - u);
      const shoulder = ss(0.012, 0.22, 1 - a);
      const crown = 0.07 + 0.14 * Math.max(0, 1 - a * a) ** 0.65;
      const crease = 0.013 * Math.exp(-(((a - 0.82) / 0.058) ** 2));
      const belly = 1 + 0.28 * Math.exp(-(((t - 0.72) / 0.2) ** 2));
      const z = 0.006 + zip * shoulder + seam * shoulder * (crown - crease) * belly;
      pos.push(dir * (((px - p.left) / (p.right - p.left)) * 2 - 1) * halfW, 1 - (2 * (e[2] - p.top)) / (p.bottom - p.top), dir * z);
      uvs.push((px + 0.5) / p.w, (e[2] + 0.5) / p.h);
    }
  }
  const n = COLS + 1;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const a = r * n + c, b = a + 1, d = a + n, e = d + 1;
    if (dir > 0) idx.push(a, d, b, b, d, e); else idx.push(a, b, d, b, e, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function rim(front, back) {
  const n = COLS + 1, ring = [], pos = [], idx = [];
  for (let x = 0; x < COLS; x++) ring.push(x);
  for (let y = 0; y < ROWS; y++) ring.push(y * n + COLS);
  for (let x = COLS; x > 0; x--) ring.push(ROWS * n + x);
  for (let y = ROWS; y > 0; y--) ring.push(y * n);
  const fp = front.attributes.position, bp = back.attributes.position;
  for (const i of ring) pos.push(fp.getX(i), fp.getY(i), fp.getZ(i), bp.getX(i), bp.getY(i), bp.getZ(i));
  for (let i = 0; i < ring.length; i++) {
    const a = i * 2, b = ((i + 1) % ring.length) * 2;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const studio = /* glsl */`
uniform vec2 rig;
float studio(vec3 dir){
  vec3 d=normalize(dir); float x=d.x+rig.x, y=d.y+rig.y;
  float sky=mix(.1,.5,smoothstep(-.7,.9,y));
  float key=pow(max(dot(d,normalize(vec3(rig.x-.55,rig.y+.6,.62))),0.),9.)*1.25;
  float a=exp(-pow((x-.62)/.07,2.))*.95*smoothstep(-.7,.1,y);
  float b=exp(-pow((x+y*.35+.12)/.045,2.))*.7;
  return sky+key+a+b;
}`;
const vertex = /* glsl */`
varying vec2 vUv; varying vec3 vN, vP;
void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;

// The back is printed later, by setBack: the opening never shows it. Until then the front's own outline closes the pack, in plain foil.
export function createPouch(frontImg, anisotropy) {
  const mf = measure(frontImg), flip = (x) => mf.w - 1 - x;
  const plain = { ...mf, edges: mf.edges.map(([l, r, y]) => [flip(r), flip(l), y]), left: flip(mf.right), right: flip(mf.left) };
  const halfW = (mf.right - mf.left) / (mf.bottom - mf.top);
  const shared = { rig: { value: new THREE.Vector2() }, glow: { value: new THREE.Color(1, 0.16, 0.12) } };
  const printed = (img) => {
    const map = new THREE.Texture(img);
    Object.assign(map, { flipY: false, colorSpace: THREE.SRGBColorSpace, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy, needsUpdate: true });
    return new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, ...shared }, vertexShader: vertex,
      fragmentShader: /* glsl */`
      uniform sampler2D map; uniform vec3 glow; varying vec2 vUv; varying vec3 vN, vP; ${studio}
      void main(){
        vec3 art=texture2D(map,vUv).rgb, n=normalize(vN), v=normalize(cameraPosition-vP);
        float facing=max(dot(n,v),0.), env=studio(reflect(-v,n));
        float hi=max(art.r,max(art.g,art.b)), lo=min(art.r,min(art.g,art.b));
        float metal=smoothstep(.16,.5,hi)*smoothstep(.35,.08,(hi-lo)/(hi+.001));
        vec3 c=art*mix(.92,1.,facing)*(1.-metal)+art*(env*.75+.62)*metal;
        c+=glow*pow(1.-facing,3.5)*env*.5;
        gl_FragColor=vec4(c,1.);
      }`,
    });
  };
  const edge = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: shared, vertexShader: vertex,
    fragmentShader: /* glsl */`
    uniform vec3 glow; varying vec2 vUv; varying vec3 vN, vP; ${studio}
    void main(){ vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.), v=normalize(cameraPosition-vP);
      gl_FragColor=vec4(vec3(.012)+glow*studio(reflect(-v,n))*.035,1.); }`,
  });
  const gf = face(mf, 1, halfW), gb = face(plain, -1, halfW), group = new THREE.Group();
  const back = new THREE.Mesh(gb, edge), side = new THREE.Mesh(rim(gf, gb), edge);
  group.add(new THREE.Mesh(gf, printed(frontImg)), back, side);
  return {
    group, halfW, shared,
    setBack(img) {
      back.geometry.dispose(); side.geometry.dispose();
      back.geometry = face(measure(img), -1, halfW); side.geometry = rim(gf, back.geometry); back.material = printed(img);
      return back.material.uniforms.map.value;
    },
  };
}
