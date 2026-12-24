// One procedural lighting rig shared by everything reflective: foil, ribbon and scoop.
// Pointer movement turns the rig, which is what makes the silver lettering come alive.
import { Fn, vec3, float, smoothstep, exp, uniform, normalize, dot, max, mix } from 'three/tsl';
import * as THREE from 'three/webgpu';

export const rig = uniform(new THREE.Vector2(0, 0));

export const studio = /*@__PURE__*/ Fn(([dir]) => {
  const d = normalize(dir);
  const x = d.x.add(rig.x), y = d.y.add(rig.y);
  const sky = mix(float(0.1), float(0.5), smoothstep(-0.7, 0.9, y));
  const key = max(dot(d, normalize(vec3(rig.x.sub(0.55), rig.y.add(0.6), 0.62))), 0).pow(9).mul(1.25);
  const g = (v, c, w) => exp(v.sub(c).div(w).pow(2).negate());
  const stripA = g(x, 0.62, 0.07).mul(0.95).mul(smoothstep(-0.7, 0.1, y));
  const stripB = g(x.add(y.mul(0.35)), -0.12, 0.045).mul(0.7);
  return sky.add(key).add(stripA).add(stripB);
});
