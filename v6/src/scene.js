import * as THREE from '../vendor/three/three.module.js';

// The closed volumes are authored concept geometry. Their front surfaces retain
// the supplied package imagery; they do not establish unseen printed artwork.
const IDS = ['whey', 'yeast', 'radiance'];
const PRODUCT_ASSETS = {
  whey: new URL('../assets/products/whey-protein.webp', import.meta.url).href,
  yeast: new URL('../assets/products/yeast-cutout.png', import.meta.url).href,
  radiance: new URL('../assets/products/radiance-metal-v2.png', import.meta.url).href,
};
const BODY_COLOURS = { whey: 0x17191b, yeast: 0xe9e9e2, radiance: 0xf1e6cd };
const ACCENT_COLOURS = { whey: 0xe92335, yeast: 0x087b80, radiance: 0xc49a52 };
const clamp = THREE.MathUtils.clamp;
const damp = (current, target, rate, delta) => THREE.MathUtils.lerp(current, target, 1 - Math.exp(-rate * delta));

function croppedUV(bounds, u, v) {
  return [bounds.left + u * bounds.width, 1 - bounds.bottom + v * bounds.height];
}

function alphaBounds(image) {
  // Measure alpha at a small working size. No source pixels or artwork files
  // are rewritten: these bounds only register an image on its runtime surface.
  const width = Math.min(image.naturalWidth || image.width, 512);
  const height = Math.max(1, Math.round(width * (image.naturalHeight || image.height) / (image.naturalWidth || image.width)));
  const measuring = document.createElement('canvas');
  measuring.width = width;
  measuring.height = height;
  const context = measuring.getContext('2d', { willReadFrequently: true });
  if (!context) return { left: 0, top: 0, right: 1, bottom: 1, width: 1, height: 1, hasAlpha: false };
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  let left = width;
  let top = height;
  let right = 0;
  let bottom = 0;
  let transparent = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = pixels[(y * width + x) * 4 + 3];
      if (alpha < 10) transparent += 1;
      if (alpha < 90) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (left >= right || top >= bottom) throw new Error('A product image has no opaque product surface.');
  const result = {
    left: Math.max(0, (left - 1) / width),
    top: Math.max(0, (top - 1) / height),
    right: Math.min(1, (right + 2) / width),
    bottom: Math.min(1, (bottom + 2) / height),
    hasAlpha: transparent > width * height * 0.015,
  };
  result.width = result.right - result.left;
  result.height = result.bottom - result.top;
  // Each row follows the longest opaque part of the product itself. Following
  // a rectangular image crop instead would expose a frame around curved seals.
  result.silhouette = Array.from({ length: 47 }, (_, row) => {
    const v = row / 46;
    const imageRow = Math.round((result.bottom - v * result.height) * height);
    let bestLength = 0;
    let bestLeft = left;
    let bestRight = right;
    for (let offset = -4; offset <= 4; offset += 1) {
      const y = clamp(imageRow + offset, 0, height - 1);
      let start = -1;
      for (let x = Math.max(0, left - 1); x <= Math.min(width, right + 2); x += 1) {
        const opaque = x < width && pixels[(y * width + x) * 4 + 3] >= 130;
        if (opaque && start < 0) start = x;
        if ((!opaque || x === right + 2) && start >= 0) {
          const length = x - start;
          if (length > bestLength) { bestLength = length; bestLeft = start; bestRight = x; }
          start = -1;
        }
      }
    }
    return [
      clamp((bestLeft / width - result.left) / result.width, 0, 1),
      clamp((bestRight / width - result.left) / result.width, 0, 1),
    ];
  });
  return result;
}

function makePouchGeometry(width, height, front = true, bounds = null) {
  const columns = 36;
  const rows = 46;
  const positions = [];
  const uvs = [];
  const indices = [];
  const side = front ? 1 : -1;
  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows;
    const heightRatio = v * 2 - 1;
    const outline = bounds?.silhouette?.[row] || [0, 1];
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns;
      const across = u * 2 - 1;
      const imageU = THREE.MathUtils.lerp(outline[0], outline[1], u);
      const face = Math.pow(Math.max(0, 1 - across * across), 0.65);
      const inflation = Math.pow(Math.max(0, 1 - heightRatio * heightRatio), 0.3);
      const zipperFold = Math.exp(-Math.pow((v - 0.887) / 0.015, 2)) * 0.022;
      const sideFolds = Math.sin(v * 24 + Math.abs(across) * 9) * Math.pow(Math.abs(across), 9) * 0.012;
      const z = side * (0.035 + face * inflation * 0.245 + zipperFold + sideFolds);
      positions.push((imageU - 0.5) * width, heightRatio * height * 0.5, z);
      uvs.push(...(bounds ? croppedUV(bounds, imageU, v) : [u, v]));
      if (row < rows && column < columns) {
        const start = row * (columns + 1) + column;
        const below = start + columns + 1;
        if (front) indices.push(start, start + 1, below, start + 1, below + 1, below);
        else indices.push(start, below, start + 1, start + 1, below, below + 1);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeEdgeGeometry(front, back) {
  const columns = 36;
  const rows = 46;
  const frontPositions = front.attributes.position;
  const backPositions = back.attributes.position;
  const perimeter = [];
  for (let column = 0; column <= columns; column += 1) perimeter.push(column);
  for (let row = 1; row <= rows; row += 1) perimeter.push(row * (columns + 1) + columns);
  for (let column = columns - 1; column >= 0; column -= 1) perimeter.push(rows * (columns + 1) + column);
  for (let row = rows - 1; row > 0; row -= 1) perimeter.push(row * (columns + 1));
  const positions = [];
  const indices = [];
  for (const index of perimeter) {
    positions.push(frontPositions.getX(index), frontPositions.getY(index), frontPositions.getZ(index));
    positions.push(backPositions.getX(index), backPositions.getY(index), backPositions.getZ(index));
  }
  for (let i = 0; i < perimeter.length; i += 1) {
    const next = (i + 1) % perimeter.length;
    indices.push(i * 2, next * 2, i * 2 + 1, next * 2, next * 2 + 1, i * 2 + 1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeImageMaterial(texture) {
  return new THREE.MeshBasicMaterial({
    map: texture,
    color: 0xffffff,
    alphaTest: 0.09,
    side: THREE.FrontSide,
    toneMapped: false,
  });
}

function makePouch(id, texture, bounds) {
  const visual = new THREE.Group();
  const height = 3.48;
  const width = height * (texture.image.width * bounds.width) / (texture.image.height * bounds.height);
  const frontGeometry = makePouchGeometry(width, height, true, bounds);
  const backGeometry = makePouchGeometry(width, height, false, bounds);
  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: BODY_COLOURS[id], metalness: id === 'yeast' ? 0.52 : 0.2,
    roughness: 0.37, clearcoat: 0.38, clearcoatRoughness: 0.3,
  });
  const back = new THREE.Mesh(backGeometry, bodyMaterial);
  const edge = new THREE.Mesh(makeEdgeGeometry(frontGeometry, backGeometry), bodyMaterial);
  const front = new THREE.Mesh(frontGeometry, makeImageMaterial(texture));
  for (const mesh of [back, edge, front]) {
    mesh.castShadow = true;
    visual.add(mesh);
  }
  // The closed edge now follows the measured heat-sealed silhouette; the
  // original front image supplies its real seam detail without an extra frame.
  visual.userData.nominalHeight = height;
  return visual;
}

function makeTinSurface(width, height, bounds) {
  const columns = 48;
  const rows = 24;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let row = 0; row <= rows; row += 1) {
    const v = row / rows;
    for (let column = 0; column <= columns; column += 1) {
      const u = column / columns;
      const across = u * 2 - 1;
      const z = Math.sqrt(Math.max(0, 1 - across * across)) * width * 0.5 + 0.012;
      positions.push(across * width * 0.5, (v - 0.5) * height, z);
      uvs.push(...croppedUV(bounds, u, v));
      if (row < rows && column < columns) {
        const start = row * (columns + 1) + column;
        const below = start + columns + 1;
        indices.push(start, start + 1, below, start + 1, below + 1, below);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeTin(texture, bounds, studioEnvironment) {
  const visual = new THREE.Group();
  const height = 3.18;
  const radius = height * (texture.image.width * bounds.width) / (texture.image.height * bounds.height) * 0.5 / 1.035;
  const bottom = -height * 0.5;
  const top = height * 0.5;
  const bodyTop = top - height * 0.118;
  const bodyBottom = bottom + height * 0.032;
  const bodyHeight = bodyTop - bodyBottom;
  const gold = new THREE.MeshStandardMaterial({
    color: 0xd5b57a, metalness: 1, roughness: 0.34,
    envMap: studioEnvironment, envMapIntensity: 0.95,
  });
  // This tin uses one broad studio reflection. The shared hard key and rim
  // lights still cast the stage shadows, but must not add white specular
  // stripes over that studio reflection on its metal seams.
  gold.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      '#include <lights_fragment_end>\nreflectedLight.directSpecular = vec3(0.0);',
    );
  };
  gold.customProgramCacheKey = () => 'radiance-soft-studio-metal-v1';
  // All three front packshots already contain studio lighting. Match the
  // pouches' image treatment instead of darkening and relighting this photo.
  const ivory = new THREE.MeshBasicMaterial({ color: 0xf1e6cd, toneMapped: false });
  // A small shoulder and heel make the paint meet rolled metal rather than
  // ending as a paper sleeve on a perfectly sharp cylinder.
  const bodyProfile = [
    [radius * 0.973, bodyBottom - 0.035],
    [radius * 0.995, bodyBottom - 0.008],
    [radius, bodyBottom + 0.025],
    [radius, bodyTop - 0.025],
    [radius * 0.995, bodyTop + 0.008],
    [radius * 0.973, bodyTop + 0.026],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(bodyProfile, 128), ivory);
  body.castShadow = true;
  visual.add(body);

  // Register the printed body of radiance-metal-v2.png (1024 × 1536).
  // Its photographed lid and bottom seam are replaced by real metal, once each.
  const bodyBounds = {
    ...bounds,
    left: 110 / 1024,
    right: 916 / 1024,
    width: (916 - 110) / 1024,
    top: 266 / 1536,
    bottom: 1373 / 1536,
    height: (1373 - 266) / 1536,
  };
  const printedLacquer = makeImageMaterial(texture);
  const skin = new THREE.Mesh(makeTinSurface(radius * 2, bodyHeight, bodyBounds), printedLacquer);
  skin.position.y = (bodyTop + bodyBottom) * 0.5;
  skin.castShadow = true;
  visual.add(skin);

  // The lid has a rolled lower lip, a bevelled shoulder and a shallow pressed
  // top. Its reflection now travels across a metal surface with real depth.
  const lidProfile = [
    [radius * 0.974, bodyTop - 0.018],
    [radius * 1.014, bodyTop - 0.018],
    [radius * 1.03, bodyTop - 0.002],
    [radius * 1.035, bodyTop + 0.023],
    [radius * 1.035, top - 0.044],
    [radius * 1.03, top - 0.02],
    [radius * 1.014, top - 0.002],
    [radius * 0.96, top + 0.002],
    [radius * 0.937, top - 0.018],
    [0, top - 0.018],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const lid = new THREE.Mesh(new THREE.LatheGeometry(lidProfile, 128), gold);
  lid.castShadow = true;
  visual.add(lid);

  // Keep the photographed brushed-metal detail on the known front of the
  // lid, just as each pouch keeps its photographed foil. The closed profile
  // supplies the top and edges; it does not add a second light pattern over
  // this front face or replace its metal grain with a flat procedural colour.
  const lidBounds = {
    ...bounds,
    left: 104 / 1024, right: 922 / 1024, width: (922 - 104) / 1024,
    top: 124 / 1536, bottom: 237 / 1536, height: (237 - 124) / 1536,
  };
  const lidFaceBottom = bodyTop + 0.023;
  const lidFaceTop = top - 0.044;
  const lidSkin = new THREE.Mesh(
    makeTinSurface(radius * 2 * 1.035, lidFaceTop - lidFaceBottom, lidBounds),
    makeImageMaterial(texture),
  );
  lidSkin.position.y = (lidFaceTop + lidFaceBottom) * 0.5;
  visual.add(lidSkin);

  const heelProfile = [
    [0, bottom + 0.027],
    [radius * 0.98, bottom + 0.027],
    [radius * 1.005, bottom + 0.032],
    [radius * 1.013, bottom + 0.044],
    [radius * 1.013, bottom + 0.062],
    [radius * 1.006, bottom + 0.078],
    [radius * 0.989, bodyBottom + 0.008],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const heel = new THREE.Mesh(new THREE.LatheGeometry(heelProfile, 128), gold);
  heel.castShadow = true;
  visual.add(heel);
  // The lathed profiles already form the rolled edges. Additional torus rings
  // on those same edges create doubled convex highlight surfaces.
  visual.userData.nominalHeight = height;
  visual.userData.materialTreatment = 'matched-packshot-lighting-with-soft-champagne-metal';
  return visual;
}

function makeRadianceEnvironment(renderer) {
  // A feathered, continuous light field gives this product one coherent
  // softbox reflection instead of the shared room's three rectangular bars.
  const width = 256;
  const height = 128;
  const pixels = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    const v = (y + 0.5) / height;
    const fill = 0.55 + 0.1 * Math.max(0, Math.sin((v - 0.5) * Math.PI));
    for (let x = 0; x < width; x += 1) {
      const u = (x + 0.5) / width;
      const distanceU = Math.abs(u - 0.66);
      const azimuth = Math.min(distanceU, 1 - distanceU) / 0.18;
      const elevation = (v - 0.63) / 0.28;
      const softbox = 1.35 * Math.exp(-0.5 * (azimuth * azimuth + elevation * elevation));
      const offset = (y * width + x) * 4;
      pixels[offset] = fill + softbox;
      pixels[offset + 1] = fill + softbox;
      pixels[offset + 2] = fill + softbox;
      pixels[offset + 3] = 1;
    }
  }
  const source = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType);
  source.mapping = THREE.EquirectangularReflectionMapping;
  source.colorSpace = THREE.LinearSRGBColorSpace;
  source.needsUpdate = true;
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromEquirectangular(source);
  source.dispose();
  generator.dispose();
  return target;
}

function makeEnvironment(renderer) {
  const environment = new THREE.Scene();
  environment.background = new THREE.Color(0xc9c9c3);
  const roomMaterial = new THREE.MeshBasicMaterial({ color: 0xe5e4de, side: THREE.BackSide });
  const room = new THREE.Mesh(new THREE.BoxGeometry(14, 10, 14), roomMaterial);
  environment.add(room);
  const panelMaterial = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2.4), side: THREE.DoubleSide });
  const panels = [
    { width: 3, height: 6, position: [-4, 2, 4] },
    { width: 2, height: 5, position: [4, 1.5, 2] },
    { width: 5, height: 3, position: [0, 4.5, -1] },
  ];
  for (const panel of panels) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(panel.width, panel.height), panelMaterial);
    mesh.position.set(...panel.position);
    mesh.lookAt(0, 0, 0);
    environment.add(mesh);
  }
  const dark = new THREE.Mesh(new THREE.PlaneGeometry(4, 7), new THREE.MeshBasicMaterial({ color: 0x1b2021, side: THREE.DoubleSide }));
  dark.position.set(1.5, 0, -5);
  dark.lookAt(0, 0, 0);
  environment.add(dark);
  const generator = new THREE.PMREMGenerator(renderer);
  const target = generator.fromScene(environment, 0.03);
  generator.dispose();
  environment.traverse((object) => {
    if (object.geometry) object.geometry.dispose();
  });
  roomMaterial.dispose();
  panelMaterial.dispose();
  dark.material.dispose();
  return target;
}

function disposeVisual(object, keepTextures = new Set()) {
  const disposedGeometries = new Set();
  const disposedMaterials = new Set();
  const disposedTextures = new Set();
  object.traverse((part) => {
    if (part.geometry && !disposedGeometries.has(part.geometry)) {
      disposedGeometries.add(part.geometry);
      part.geometry.dispose();
    }
    const materials = part.material ? (Array.isArray(part.material) ? part.material : [part.material]) : [];
    for (const material of materials) {
      if (disposedMaterials.has(material)) continue;
      disposedMaterials.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture && !keepTextures.has(value) && !disposedTextures.has(value)) {
          disposedTextures.add(value);
          value.dispose();
        }
      }
      material.dispose();
    }
  });
}

export async function createProductScene({ canvas, composition = 'hero', onReady = () => {}, onError = () => {}, models = {} } = {}) {
  if (!(canvas instanceof HTMLCanvasElement)) throw new TypeError('Product scene requires a canvas.');
  let renderer;
  let environmentTarget;
  let radianceEnvironmentTarget;
  const textures = new Map();
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    const textureLoader = new THREE.TextureLoader();
    const textureResults = await Promise.allSettled(IDS.map(async (id) => {
      const texture = await textureLoader.loadAsync(PRODUCT_ASSETS[id]);
      const record = { texture, bounds: null };
      textures.set(id, record);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      const bounds = alphaBounds(texture.image);
      if (!bounds.hasAlpha) throw new Error(`The ${id} product texture requires a transparent product cutout.`);
      record.bounds = bounds;
    }));
    const rejectedTexture = textureResults.find((result) => result.status === 'rejected');
    if (rejectedTexture) throw rejectedTexture.reason;
    environmentTarget = makeEnvironment(renderer);
    radianceEnvironmentTarget = makeRadianceEnvironment(renderer);
  } catch (error) {
    for (const { texture } of textures.values()) texture.dispose();
    environmentTarget?.dispose();
    radianceEnvironmentTarget?.dispose();
    renderer?.dispose();
    onError(error);
    throw error;
  }

  const scene = new THREE.Scene();
  scene.environment = environmentTarget.texture;
  scene.environmentIntensity = 0.82;
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0.35, 11.4);
  const cameraTarget = new THREE.Vector3(0, 0.3, 0);
  camera.lookAt(cameraTarget);
  const fill = new THREE.HemisphereLight(0xffffff, 0x6f6155, 1.8);
  scene.add(fill);
  const key = new THREE.DirectionalLight(0xffffff, 3.3);
  key.position.set(-3.8, 6, 6.5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -6;
  key.shadow.camera.right = 6;
  key.shadow.camera.top = 6;
  key.shadow.camera.bottom = -5;
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.0002;
  key.shadow.radius = 5;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffffff, 2.7);
  rim.position.set(5, 2.5, -3);
  scene.add(rim);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), new THREE.ShadowMaterial({ opacity: 0.09 }));
  shadow.rotation.x = -Math.PI * 0.5;
  shadow.position.y = -2.4;
  shadow.receiveShadow = true;
  scene.add(shadow);

  const actors = new Map();
  for (const [index, id] of IDS.entries()) {
    const root = new THREE.Group();
    const { texture, bounds } = textures.get(id);
    const visual = id === 'radiance' ? makeTin(texture, bounds, radianceEnvironmentTarget.texture) : makePouch(id, texture, bounds);
    root.add(visual);
    scene.add(root);
    actors.set(id, {
      id, root, visual, phase: index * 2.1, imported: false,
      dimensions: new THREE.Box3().setFromObject(visual).getSize(new THREE.Vector3()),
      base: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 },
      target: { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, scale: 1 },
    });
  }

  const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)');
  let reduced = reducedQuery.matches;
  let paused = false;
  let visible = true;
  let destroyed = false;
  let contextLost = false;
  const compositions = ['hero', 'single', 'closing'];
  let compositionMode = compositions.includes(composition) ? composition : 'hero';
  const debugSlot = compositionMode === 'hero' ? '__TRAYN_SCENE__' : '__TRAYN_STORY_SCENE__';
  let storyProgress = 0.5;
  let storyTarget = 0.5;
  let selected = IDS.includes(document.documentElement.dataset.product) ? document.documentElement.dataset.product : 'whey';
  let width = 1;
  let height = 1;
  let mobile = false;
  let frame = 0;
  let lastTime = 0;
  let elapsed = 0;
  let framesRendered = 0;
  const pointer = { x: 0, y: 0, currentX: 0, currentY: 0 };
  let pointerRegion = null;
  let observedHost = null;
  let resizeObserver;
  let intersectionObserver;
  let boundsRect = canvas.getBoundingClientRect();

  function positionTargets(immediate = false) {
    // The front is the only approved printed view. Scroll development stays
    // within a small yaw range while camera distance, scale and roll evolve.
    const entry = THREE.MathUtils.smoothstep(storyProgress, 0.06, 0.54);
    const exit = THREE.MathUtils.smoothstep(storyProgress, 0.64, 0.98);
    const selectedIndex = IDS.indexOf(selected);
    for (const [index, id] of IDS.entries()) {
      const actor = actors.get(id);
      actor.root.visible = compositionMode !== 'single' || id === selected;
      if (compositionMode === 'single') {
        const direction = id === 'yeast' ? -1 : 1;
        actor.target = {
          x: THREE.MathUtils.lerp(-0.26 * direction, 0, entry) + exit * 0.12 * direction,
          y: THREE.MathUtils.lerp(-0.16, 0.08, entry) + exit * 0.025,
          z: 0.1 + entry * (1 - exit) * 0.14,
          rx: -0.02 + entry * 0.015,
          ry: clamp(direction * THREE.MathUtils.lerp(0.14, -0.04, entry) - exit * 0.075, -0.165, 0.165),
          rz: direction * (THREE.MathUtils.lerp(-0.095, 0.025, entry) + exit * 0.025),
          scale: 0.9 + entry * 0.1 - exit * 0.055,
        };
      } else if (compositionMode === 'closing') {
        const slot = id === 'whey' ? 0 : (id === 'yeast' ? -1 : 1);
        actor.target = {
          x: slot * THREE.MathUtils.lerp(2.23, 2.08, entry),
          y: slot === 0 ? 0.05 : (slot < 0 ? 0.02 : 0.12),
          z: slot === 0 ? 0.45 : -0.25,
          rx: -0.015,
          ry: slot === 0 ? -0.035 : -slot * 0.12,
          rz: slot === 0 ? -0.035 : slot * -0.095,
          scale: (slot === 0 ? 0.94 : 0.8) * (0.92 + entry * 0.08 - exit * 0.02),
        };
      } else {
        const relative = (index - selectedIndex + IDS.length) % IDS.length;
        const active = relative === 0;
        const slot = relative === 1 ? 1 : -1;
        const aspectCompensation = Math.min(1, Math.max(0.85, width / height / 1.15));
        actor.target = {
          x: active ? 0 : slot * (mobile ? 1.05 : 2.55 * aspectCompensation),
          y: mobile ? (active ? 0.64 : (slot > 0 ? 0.45 : 0.6)) : (active ? 0.08 : (slot > 0 ? 0.18 : 0.36)),
          z: active ? 1 : -0.4,
          rx: active ? -0.025 : 0.012,
          ry: active ? -0.035 : -slot * (mobile ? 0.12 : 0.16),
          rz: active ? -0.025 : slot * (mobile ? -0.12 : -0.145),
          scale: active ? (mobile ? 0.66 : 0.77) : (mobile ? 0.46 : 0.74),
        };
      }
      if (immediate) Object.assign(actor.base, actor.target);
    }
    shadow.position.y = compositionMode === 'hero' ? -2.4 : -1.84;
  }

  function cameraPose() {
    if (compositionMode === 'hero') return { x: 0, y: 0.35, z: mobile ? 14.4 : 11.4, targetY: 0.3 };
    const entry = THREE.MathUtils.smoothstep(storyProgress, 0.06, 0.54);
    const exit = THREE.MathUtils.smoothstep(storyProgress, 0.64, 0.98);
    const lens = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5);
    if (compositionMode === 'single') {
      const dimensions = actors.get(selected).dimensions;
      // Fit both axes of the current host, including narrow phone columns.
      const fitHeight = dimensions.y / (lens * 0.81);
      const fitWidth = (dimensions.x + 0.42) / (lens * camera.aspect * 0.84);
      const distance = Math.max(fitHeight, fitWidth);
      return {
        x: THREE.MathUtils.lerp(-0.07, 0.06, entry),
        y: 0.17 - exit * 0.04,
        z: distance * (1.14 - entry * 0.15 + exit * 0.06),
        targetY: 0.06,
      };
    }
    // Width drives the compact phone lineup; height drives its wider footer.
    return { x: 0, y: 0.2, z: Math.max(3.65 / (lens * 0.84), 6.65 / (lens * camera.aspect * 0.92)), targetY: 0.08 };
  }

  function applyCamera(immediate = false, delta = 1 / 60) {
    const pose = cameraPose();
    const parallax = compositionMode === 'hero' ? 1 : 0.35;
    const x = pose.x + pointer.currentX * (mobile ? 0 : 0.13 * parallax);
    const y = pose.y - pointer.currentY * (mobile ? 0 : 0.08 * parallax);
    if (immediate) {
      camera.position.set(pose.x, pose.y, pose.z);
      cameraTarget.set(0, pose.targetY, 0);
    } else {
      camera.position.x = compositionMode === 'hero' ? x : damp(camera.position.x, x, 6, delta);
      camera.position.y = compositionMode === 'hero' ? y : damp(camera.position.y, y, 6, delta);
      camera.position.z = damp(camera.position.z, pose.z, 6, delta);
      cameraTarget.y = damp(cameraTarget.y, pose.targetY, 6, delta);
    }
    camera.lookAt(cameraTarget);
  }

  function applyActor(actor, float = true, delta = 1 / 60) {
    for (const property of Object.keys(actor.target)) actor.base[property] = damp(actor.base[property], actor.target[property], 5.8, delta);
    const amount = (selected === actor.id ? 1 : 0.7) * (compositionMode === 'hero' ? 1 : 0.65);
    const waveY = float ? Math.sin(elapsed * 0.68 + actor.phase) * 0.047 * amount * (mobile ? 0.5 : 1) : 0;
    const waveZ = float ? Math.sin(elapsed * 0.48 + actor.phase) * 0.012 : 0;
    actor.root.position.set(actor.base.x, actor.base.y + waveY, actor.base.z);
    actor.root.rotation.set(
      actor.base.rx + (actor.id === 'radiance' ? 0.065 : 0) + (float ? pointer.currentY * 0.022 : 0),
      actor.base.ry + (float ? pointer.currentX * 0.028 : 0),
      actor.base.rz + waveZ,
    );
    actor.root.scale.setScalar(actor.base.scale);
  }

  function draw() {
    if (contextLost || destroyed) return;
    renderer.render(scene, camera);
    framesRendered += 1;
  }

  function drawStill() {
    for (const actor of actors.values()) {
      Object.assign(actor.base, actor.target);
      applyActor(actor, false, 1);
    }
    applyCamera(true);
    draw();
  }

  function schedule() {
    if (!destroyed && !contextLost && !frame && visible && !document.hidden && !reduced && !paused) frame = requestAnimationFrame(tick);
  }

  function tick(time) {
    frame = 0;
    if (destroyed || !visible || document.hidden || reduced || paused) return;
    const delta = lastTime ? clamp((time - lastTime) / 1000, 0, 0.05) : 1 / 60;
    lastTime = time;
    elapsed += delta;
    if (compositionMode !== 'hero') {
      storyProgress = damp(storyProgress, storyTarget, 9, delta);
      positionTargets();
    }
    pointer.currentX = damp(pointer.currentX, pointer.x, 4.5, delta);
    pointer.currentY = damp(pointer.currentY, pointer.y, 4.5, delta);
    applyCamera(false, delta);
    for (const actor of actors.values()) applyActor(actor, true, delta);
    draw();
    schedule();
  }

  function stop() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    lastTime = 0;
  }

  function resize() {
    if (destroyed) return;
    refreshHost();
    boundsRect = canvas.getBoundingClientRect();
    width = Math.max(1, boundsRect.width);
    height = Math.max(1, boundsRect.height);
    mobile = compositionMode === 'hero' ? width < 700 : window.innerWidth < 700;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.3 : 1.5));
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = !mobile;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    positionTargets(true);
    drawStill();
    schedule();
  }

  function select(id) {
    if (destroyed || !IDS.includes(id)) return false;
    const moved = refreshHost();
    if (moved) resize();
    if (id === selected) return true;
    selected = id;
    positionTargets(compositionMode !== 'hero' || reduced || paused);
    canvas.dataset.selected = id;
    if (compositionMode !== 'hero' || reduced || paused) drawStill();
    else schedule();
    if (compositionMode !== 'hero') schedule();
    return true;
  }

  function setComposition(mode) {
    if (destroyed || !compositions.includes(mode)) return false;
    const moved = refreshHost();
    if (compositionMode === mode && !moved) return true;
    compositionMode = mode;
    canvas.dataset.composition = mode;
    pointer.x = 0;
    pointer.y = 0;
    pointer.currentX = 0;
    pointer.currentY = 0;
    storyProgress = reduced || paused ? 0.5 : storyTarget;
    resize();
    return true;
  }

  function setStoryProgress(value) {
    if (destroyed || !Number.isFinite(value)) return false;
    storyTarget = clamp(value, 0, 1);
    if (refreshHost()) resize();
    if (compositionMode === 'hero') return true;
    // A paused page is a reader: keep one legible composition while scrolling.
    if (reduced || paused) {
      if (storyProgress !== 0.5) {
        storyProgress = 0.5;
        positionTargets(true);
        drawStill();
      }
    } else schedule();
    return true;
  }

  function setMotionPaused(value) {
    const next = Boolean(value);
    if (paused === next) return;
    paused = next;
    canvas.dataset.motion = paused || reduced ? 'still' : 'live';
    if (paused) {
      stop();
      if (compositionMode !== 'hero') {
        storyProgress = 0.5;
        positionTargets(true);
        drawStill();
      }
    }
    else if (!reduced) schedule();
  }

  function movePointer(event) {
    if (mobile || reduced || paused) return;
    pointer.x = clamp((event.clientX - boundsRect.left) / width * 2 - 1, -1, 1);
    pointer.y = clamp((event.clientY - boundsRect.top) / height * 2 - 1, -1, 1);
  }

  function releasePointer() { pointer.x = 0; pointer.y = 0; }

  function visibilityChanged() {
    if (document.hidden) stop();
    else if (reduced || paused) draw();
    else schedule();
  }

  function reducedChanged() {
    reduced = reducedQuery.matches;
    canvas.dataset.motion = paused || reduced ? 'still' : 'live';
    stop();
    if (reduced) {
      if (compositionMode !== 'hero') storyProgress = 0.5;
      positionTargets(true);
      drawStill();
    }
    else schedule();
  }

  function lostContext(event) {
    event.preventDefault();
    contextLost = true;
    stop();
    onError(new Error('The product scene lost its WebGL context.'));
  }

  function refreshHost() {
    const nextHost = canvas.parentElement;
    const nextRegion = compositionMode === 'hero' ? (canvas.closest('.product-stage') || nextHost) : nextHost;
    const moved = observedHost !== nextHost;
    if (pointerRegion !== nextRegion) {
      pointerRegion?.removeEventListener('pointermove', movePointer);
      pointerRegion?.removeEventListener('pointerleave', releasePointer);
      pointerRegion = nextRegion;
      pointerRegion?.addEventListener('pointermove', movePointer, { passive: true });
      pointerRegion?.addEventListener('pointerleave', releasePointer);
      releasePointer();
    }
    if (!moved) return false;
    if (observedHost) {
      resizeObserver?.unobserve(observedHost);
      intersectionObserver?.unobserve(observedHost);
    }
    observedHost = nextHost;
    if (observedHost) {
      resizeObserver?.observe(observedHost);
      intersectionObserver?.observe(observedHost);
      const rect = observedHost.getBoundingClientRect();
      visible = rect.width > 0 && rect.height > 0 && rect.bottom > -80 && rect.top < window.innerHeight + 80;
    } else visible = false;
    if (!visible) stop();
    return true;
  }

  resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  intersectionObserver = new IntersectionObserver((entries) => {
    const entry = entries.find((candidate) => candidate.target === observedHost);
    if (!entry) return;
    visible = entry.isIntersecting;
    if (!visible) stop();
    else if (reduced || paused) draw();
    else schedule();
  }, { rootMargin: '80px', threshold: 0 });
  refreshHost();
  document.addEventListener('visibilitychange', visibilityChanged);
  reducedQuery.addEventListener('change', reducedChanged);
  canvas.addEventListener('webglcontextlost', lostContext);

  const debug = Object.freeze({
    get selected() { return selected; },
    get composition() { return compositionMode; },
    get storyProgress() { return storyProgress; },
    get storyTarget() { return storyTarget; },
    get hostClass() { return observedHost?.className || ''; },
    get frames() { return framesRendered; },
    get reducedMotion() { return reduced; },
    get paused() { return paused; },
    get contextLost() { return contextLost; },
    get visible() { return visible && !document.hidden; },
    get viewport() { return { width, height, mobile }; },
    get renderer() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }; },
    get actors() {
      return IDS.map((id) => {
        const actor = actors.get(id);
        let screenBounds = null;
        if (actor.root.visible) {
          const box = new THREE.Box3().setFromObject(actor.root);
          screenBounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
          for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) {
            const point = new THREE.Vector3(x, y, z).project(camera);
            const px = (point.x * 0.5 + 0.5) * width;
            const py = (0.5 - point.y * 0.5) * height;
            screenBounds.left = Math.min(screenBounds.left, px);
            screenBounds.right = Math.max(screenBounds.right, px);
            screenBounds.top = Math.min(screenBounds.top, py);
            screenBounds.bottom = Math.max(screenBounds.bottom, py);
          }
        }
        return { id, visible: actor.root.visible, position: actor.root.position.toArray(), rotation: actor.root.rotation.toArray().slice(0, 3), scale: actor.root.scale.x, pose: { ...actor.base }, screenBounds, mode: actor.imported ? 'imported-glb' : 'authored-volume-with-image-surface' };
      });
    },
  });
  Object.defineProperty(window, debugSlot, { configurable: true, get: () => debug });
  Object.defineProperty(canvas, '__traynScene', { configurable: true, get: () => debug });

  async function loadModel(id, url, { rotationY = 0, rotationX = 0, rotationZ = 0 } = {}) {
    if (destroyed || !actors.has(id)) throw new Error('Unknown product model.');
    // Optional promotion is explicit. A paid model is never fetched or presented
    // as approved merely because a candidate file happens to exist.
    const { GLTFLoader } = await import('../vendor/three/addons/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(url);
    if (destroyed) { disposeVisual(gltf.scene); return false; }
    const actor = actors.get(id);
    const holder = new THREE.Group();
    const model = gltf.scene;
    model.rotation.set(rotationX, rotationY, rotationZ);
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const centre = box.getCenter(new THREE.Vector3());
    if (!Number.isFinite(size.y) || size.y <= 0) { disposeVisual(model); throw new Error('The imported model has no finite bounds.'); }
    model.position.sub(centre);
    holder.add(model);
    holder.scale.setScalar((id === 'radiance' ? 3.18 : 3.48) / size.y);
    holder.traverse((part) => {
      if (part.isMesh) { part.castShadow = true; part.receiveShadow = false; }
    });
    const previous = actor.visual;
    actor.root.remove(previous);
    actor.root.add(holder);
    actor.visual = holder;
    actor.imported = true;
    actor.dimensions = new THREE.Box3().setFromObject(holder).getSize(new THREE.Vector3());
    disposeVisual(previous, new Set([...textures.values()].map(({ texture }) => texture)));
    if (reduced || paused) drawStill();
    else schedule();
    return true;
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stop();
    resizeObserver.disconnect();
    intersectionObserver.disconnect();
    pointerRegion?.removeEventListener('pointermove', movePointer);
    pointerRegion?.removeEventListener('pointerleave', releasePointer);
    document.removeEventListener('visibilitychange', visibilityChanged);
    reducedQuery.removeEventListener('change', reducedChanged);
    canvas.removeEventListener('webglcontextlost', lostContext);
    scene.environment = null;
    disposeVisual(scene, new Set([
      ...[...textures.values()].map(({ texture }) => texture),
      radianceEnvironmentTarget.texture,
    ]));
    for (const { texture } of textures.values()) texture.dispose();
    environmentTarget.dispose();
    radianceEnvironmentTarget.dispose();
    renderer.dispose();
    if (window[debugSlot] === debug) delete window[debugSlot];
    if (canvas.__traynScene === debug) delete canvas.__traynScene;
  }

  canvas.dataset.selected = selected;
  canvas.dataset.composition = compositionMode;
  canvas.dataset.motion = paused || reduced ? 'still' : 'live';
  resize();
  const controller = Object.freeze({ select, setComposition, setStoryProgress, setMotionPaused, loadModel, destroy });
  for (const [id, configuration] of Object.entries(models)) {
    if (!IDS.includes(id)) continue;
    try {
      await loadModel(id, typeof configuration === 'string' ? configuration : configuration.url, typeof configuration === 'string' ? {} : configuration);
    } catch (error) { onError(error); }
  }
  onReady(controller);
  return controller;
}
