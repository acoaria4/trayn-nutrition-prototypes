// Fine glowing filaments. One instanced ribbon per strand; the path is worked out on the GPU,
// so thousands of them cost a single draw call. `path` supplies  vec3 path(float t, vec4 seed).
import * as THREE from 'three';

export function createStrands({ count, segments, path, uniforms = {}, colour, width = 1.5, depthTest = true }) {
  const g = new THREE.InstancedBufferGeometry();
  const a = new Float32Array((segments + 1) * 2 * 3), idx = [];
  for (let i = 0; i <= segments; i++) for (let s = 0; s < 2; s++) a.set([i / segments, s * 2 - 1, 0], (i * 2 + s) * 3);
  for (let i = 0; i < segments; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setIndex(idx);
  const seed = new Float32Array(count * 4);
  let r = 7; const rnd = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  for (let i = 0; i < seed.length; i++) seed[i] = rnd();
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = count;
  const material = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false, depthTest, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, width: { value: width }, ...uniforms },
    vertexShader: /* glsl */`
    attribute vec4 seed; uniform float time,width; uniform vec2 res;
    varying float vT,vS,vDepth; varying vec4 vSeed;
    ${path}
    void main(){
      float t=position.x; vT=t; vS=position.y; vSeed=seed;
      vec4 v0=modelViewMatrix*vec4(path(t,seed),1.), v1=modelViewMatrix*vec4(path(t+.004,seed),1.);
      vec4 a=projectionMatrix*v0, b=projectionMatrix*v1;
      vec2 d=(b.xy/b.w-a.xy/a.w)*res; d=normalize(d+vec2(1e-5));
      // One strand in fourteen is a wide soft one: that is the bundle's glow.
      float soft=step(.93,seed.w);
      float w=width*mix(.55+seed.z,16.,soft)*clamp(7./a.w,.5,2.2);
      a.xy+=vec2(-d.y,d.x)*position.y*w/res*a.w;
      vDepth=-v0.z; gl_Position=a;
    }`,
    fragmentShader: /* glsl */`
    uniform float time; varying float vT,vS,vDepth; varying vec4 vSeed;
    ${colour}
    void main(){
      float soft=step(.93,vSeed.w), e=1.-abs(vS);
      vec4 c=colour(vT,vSeed,vDepth);
      gl_FragColor=vec4(c.rgb*c.a*mix(smoothstep(0.,.7,e),e*e*.07,soft),1.);
    }`,
  });
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false;
  return mesh;
}
