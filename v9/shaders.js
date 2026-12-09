import * as THREE from 'three';

// A photographic strip pulled over a curved studio sweep. Both the strip and
// floor are fixed in space, so reflections and folds travel with the camera.
export function makeStudio(foil, glassPosition) {
  const profile = [[0, 22], [0, -4]];
  for (let i = 1; i <= 24; i++) {
    const angle = Math.PI * i / 48;
    profile.push([5 * (1 - Math.cos(angle)), -4 - 5 * Math.sin(angle)]);
  }
  profile.push([26, -9]);
  const positions = [];
  const indices = [];
  profile.forEach(([y, z], i) => {
    positions.push(-65, y - 0.012, z, 65, y - 0.012, z);
    if (i) indices.push(2*i-2, 2*i-1, 2*i, 2*i, 2*i-1, 2*i+1);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: { foil: {value: foil}, glassPosition: {value: glassPosition} },
    vertexShader: `
      varying vec3 studioPosition;
      varying vec3 studioNormal;
      void main() {
        studioPosition = position;
        studioNormal = normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D foil;
      uniform vec2 glassPosition;
      varying vec3 studioPosition;
      varying vec3 studioNormal;
      float pool(vec2 p) { return exp(-dot(p,p)); }
      void main() {
        vec3 p = studioPosition;
        float wall = smoothstep(.1, .98, abs(normalize(studioNormal).z));
        vec2 uv = clamp(vec2(p.x * .047 + .54, p.y * .070 + .20), .001, .999);
        vec3 weave = pow(max(texture2D(foil, uv).rgb, vec3(0.0)), vec3(.455));
        float behind = pool((p.xy - vec2(2.4,4.2)) / vec2(6.3,4.6));
        float overhead = pool((p.xz - vec2(.5,-1.4)) / vec2(5.6,4.2));
        vec3 floorColor = mix(vec3(.053,.049,.048), vec3(.217,.166,.143), overhead);
        vec3 wallColor = mix(vec3(.065,.054,.053), vec3(.24,.125,.094), behind);
        wallColor += weave * vec3(.19,.099,.077) * (.35+.65*behind);
        vec3 color = mix(floorColor, wallColor, wall);
        // Contact and the soft reflected kick from the printed red sweep.
        float packShadow = pool((p.xz-vec2(.035,-.035)) / vec2(1.22,.31));
        float glassShadow = pool((p.xz-glassPosition) / vec2(.62,.32));
        float redBounce = pool((p.xz-vec2(.51,.53)) / vec2(.82,.47));
        color *= 1.0 - max(packShadow*.73,glassShadow*.52) * (1.-wall);
        color += vec3(.032,.001,.001)*redBounce;
        float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        gl_FragColor = vec4(color + (grain-.5)*.008,1.);
      }`,
    toneMapped: false,
  });
  const sweep = new THREE.Mesh(geometry, material);
  sweep.name = 'Continuous studio cyclorama';
  return sweep;
}

// Equirectangular lighting photograph built from four fixed softboxes. Its
// broad key and thin strip give metal and glass different highlight widths.
export function makeReflections(renderer) {
  const width = 256;
  const height = 128;
  const pixels = new Float32Array(width * height * 4);
  const boxes = [
    [.19,.67,.087,.19, 3.9,3.45,2.95],
    [.64,.62,.036,.21, 4.8,4.4,3.9],
    [.40,.87,.19,.065, 1.8,1.7,1.56],
    [.84,.47,.08,.16, 1.15,.22,.105],
  ];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x+.5)/width, v=(y+.5)/height;
      const offset = 4 * (y*width+x);
      let r = .1+.22*v, g=.09+.2*v, b=.086+.19*v;
      for (const [cx, cy, sx, sy, red, green, blue] of boxes) {
        const span = Math.abs(u-cx);
        const a = Math.min(span,1-span)/sx, e = Math.abs(v-cy)/sy;
        const strength = Math.exp(-(a ** 4) - e ** 4);
        r += red*strength; g += green*strength; b += blue*strength;
      }
      pixels.set([r,g,b,1], offset);
    }
  }
  const source = new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat,THREE.FloatType);
  source.mapping = THREE.EquirectangularReflectionMapping;
  source.colorSpace = THREE.LinearSRGBColorSpace;
  source.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const result = generator.fromEquirectangular(source);
  generator.dispose();
  source.dispose();
  return result;
}
