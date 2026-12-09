import * as THREE from 'three';
import {createProps} from './props.js';
import {makeStudio, makeReflections} from './shaders.js';

// Three coordinates are in studio units. Each mark is 1/20 of a lap.
// The last mark interpolates directly into the first, including its tangent.
// Eye, aim, vertical FOV, horizontal framing and portrait dolly multiplier.
const shots = [
  [[-2.26,2.45,7.15], [0,1.68,0],           34,.34,1.31],
  [[-1.48,2.64,6.80], [.01,1.76,0],         34,.34,1.30],
  [[ .19,2.88,4.75], [.28,2.03,.03],        36,.34,1.25],
  [[1.48,3.12,1.46], [.85,2.62,-.46],       39,.32,1.15],
  [[1.47,3.12,-1.40],[.81,2.80,-2.93],      41,.28,1.32],
  [[1.46,3.13,-2.66],[.78,2.85,-3.25],      42,.43,1.64],
  [[1.34,3.21,-2.79],[.76,2.82,-3.23],      42,.42,1.67],
  [[1.58,3.45,-2.40],[.82,2.75,-3.22],      39,.36,1.75],
  [[2.02,3.64,-1.06],[1.17,2.64,-3.40],     37,.34,1.82],
  [[2.24,3.67,-.16], [1.29,2.52,-3.37],     35,.35,1.82],
  [[2.37,3.54,.27],  [1.28,2.43,-3.31],     35,.35,1.75],
  [[2.55,3.35,.40],  [1.17,2.29,-3.20],     35,.35,1.58],
  [[2.78,3.09,.24],  [1.05,2.13,-3.02],     36,.32,1.46],
  [[2.92,2.75,-.16], [.94,1.93,-2.88],      37,.31,1.46],
  [[2.18,3.37,-1.18],[.84,1.61,-2.82],      38,.30,1.52],
  [[1.54,3.43,-2.32],[.80,1.34,-2.75],      40,.28,1.56],
  [[3.48,3.00,-1.30],[.80,1.36,-2.72],      40,.33,1.58],
  [[4.02,3.07,5.46], [.49,1.65,-.90],       38,.37,1.86],
  [[2.05,2.66,8.58], [.48,1.65,-.72],       34,.34,1.85],
  [[-1.57,2.28,7.62],[.02,1.62,-.09],       34,.34,1.35],
];

function closedTrack(points) {
  return new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), true, 'catmullrom', .40);
}

const eyeTrack = closedTrack(shots.map(row => row[0]));
const aimTrack = closedTrack(shots.map(row => row[1]));
const lensTrack = closedTrack(shots.map(row => row.slice(2)));

// Source-pixel contour of the approved 1024 × 1536 retail face. Rows crowd
// the crimp and bottom gusset so the closed shell follows the alpha silhouette.
// This is the same face, side-wall and neutral-back construction used in V6.
const outline = [
  [89,508,731],[91,298,887],[93,114,913],[96,104,921],[100,99,926],
  [112,92,933],[135,88,936],[178,88,937],[202,87,937],[228,87,938],
  [246,86,938],[260,86,938],[276,86,938],[300,87,938],[350,89,936],
  [400,91,933],[500,98,927],[600,104,921],[700,110,916],[825,117,909],
  [950,123,903],[1070,127,898],[1180,129,895],[1280,130,894],[1340,130,894],
  [1365,130,894],[1375,132,891],[1385,140,885],[1395,197,838],[1405,253,787],
  [1413,310,742],[1416,356,708],[1418,421,657],[1419,498,567],
];

function makePack(texture) {
  const columns = 34;
  const rows = outline.length;
  const faceSize = rows*(columns+1);
  const scale = 3.4 / (1419-89);
  const positions = [], uvs = [], indices = [];
  const geometry = new THREE.BufferGeometry();
  for (let side = 0; side < 2; side++) {
    const indexStart = indices.length;
    for (let row = 0; row < rows; row++) {
      const [sourceY, left, right] = outline[row];
      const v = (1419-sourceY)/(1419-89);
      for (let col = 0; col <= columns; col++) {
        const u = col/columns;
        const across = 2*u-1;
        const x = THREE.MathUtils.lerp(left,right,u);
        const seal = THREE.MathUtils.smoothstep(1-v,.012,.12);
        const inflation = Math.pow(Math.max(0,1-across*across), .65) *
          Math.pow(Math.max(0,1-(2*v-1)**2), .36);
        const thickness = .017 + .275*inflation*seal;
        positions.push((x-512)*scale, (1419-sourceY)*scale, (side === 0 ? 1 : -1)*thickness);
        uvs.push((x+.5)/1024, 1-(sourceY+.5)/1536);
        if (row < rows-1 && col < columns) {
          const i = side*faceSize+row*(columns+1)+col;
          const below = i+columns+1;
          if (side === 0) indices.push(i,below,i+1,below,below+1,i+1);
          else indices.push(i,i+1,below,below,i+1,below+1);
        }
      }
    }
    geometry.addGroup(indexStart, indices.length-indexStart, side);
  }
  const edgeStart = indices.length;
  const perimeter = [];
  for (let x = 0; x <= columns; x++) perimeter.push(x);
  for (let y = 1; y < rows; y++) perimeter.push(y*(columns+1)+columns);
  for (let x = columns-1; x >= 0; x--) perimeter.push((rows-1)*(columns+1)+x);
  for (let y = rows-2; y > 0; y--) perimeter.push(y*(columns+1));
  for (let i = 0; i < perimeter.length; i++) {
    const a = perimeter[i], b = perimeter[(i+1)%perimeter.length];
    indices.push(a,b,faceSize+a,b,faceSize+b,faceSize+a);
  }
  geometry.addGroup(edgeStart, indices.length-edgeStart, 1);
  geometry.setIndex(indices);
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
  geometry.computeVertexNormals();
  // The approved front carries its own studio reflections.
  const front = new THREE.MeshBasicMaterial({map:texture, alphaTest:.18, toneMapped:false});
  const body = new THREE.MeshStandardMaterial({color:0x1c1919, metalness:.37, roughness:.40, side:THREE.DoubleSide});
  const mesh = new THREE.Mesh(geometry,[front,body]);
  mesh.name = 'WHEY retail pouch';
  mesh.castShadow = true;
  mesh.rotation.set(.008,-.15,-.023);
  mesh.position.y = .012;
  return mesh;
}

function addLighting(scene) {
  const fill = new THREE.HemisphereLight(0xffeee0,0x725749,.94);
  const key = new THREE.DirectionalLight(0xffe5ce,2.50);
  key.position.set(-3.8,7.2,3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-4,right:4,bottom:-4,top:4,near:.1,far:17});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.015;
  key.shadow.bias=-.00035;
  const edge = new THREE.DirectionalLight(0xffe5cf,2.25);
  edge.position.set(4.5,5.0,-5.8);
  const bounce = new THREE.DirectionalLight(0xd88369,.43);
  bounce.position.set(3.5,.8,3.0);
  scene.add(fill,key,edge,bounce);
  return key;
}

function disposeMeshes(root) {
  const geometries = new Set(), materials = new Set();
  root.traverse(object => {
    if (object.geometry) geometries.add(object.geometry);
    if (object.material) {
      for (const material of [].concat(object.material)) materials.add(material);
    }
  });
  geometries.forEach(g => g.dispose());
  materials.forEach(m => m.dispose());
}

export async function createWorld(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.setClearColor(0x161212);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const lens = new THREE.PerspectiveCamera(34,1,.035,100);
  const pose = new THREE.Vector3(), aim = new THREE.Vector3(), optics = new THREE.Vector3();
  const textures = [];
  let reflections, props, key;
  let lastWidth = 0, lastHeight = 0, lastDpr = 0;
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (props) {
      scene.remove(props.group);
      props.dispose();
    }
    disposeMeshes(scene);
    textures.forEach(texture => texture.dispose());
    key?.shadow.dispose();
    reflections?.dispose();
    renderer.dispose();
  };
  try {
    const loader = new THREE.TextureLoader();
    const load = async file => {
      const texture = await loader.loadAsync(new URL(file,import.meta.url).href);
      texture.colorSpace = THREE.SRGBColorSpace;
      textures.push(texture);
      return texture;
    };
    props = createProps();
    const assets = await Promise.allSettled([
      load('./assets/whey-protein.webp'),
      load('./assets/tension-detail-960.webp'),
      props.ready,
    ]);
    // An independent load can complete after another fails. Wait for all
    // three before teardown so late textures and GLB meshes are also freed.
    const failed = assets.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
    const pack = assets[0].value;
    const foil = assets[1].value;
    pack.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(),4);
    reflections = makeReflections(renderer);
    scene.environment = reflections.texture;
    scene.environmentIntensity = .95;
    key = addLighting(scene);
    props.group.position.set(-.60,0,-1.75);
    props.group.rotation.y = .32;
    props.group.updateMatrixWorld();
    const glass = new THREE.Vector3(1.70,0,-.60).applyMatrix4(props.group.matrixWorld);
    scene.add(makeStudio(foil,new THREE.Vector2(glass.x,glass.z)), makePack(pack), props.group);
    function render(unwrappedProgress) {
      if (disposed) return;
      const width = Math.max(1,canvas.clientWidth);
      const height = Math.max(1,canvas.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, width < 800 ? 1.25 : 1.5);
      if (width !== lastWidth || height !== lastHeight || dpr !== lastDpr) {
        renderer.setDrawingBufferSize(width,height,dpr);
        lastWidth = width;
        lastHeight = height;
        lastDpr = dpr;
      }
      const phase = unwrappedProgress - Math.floor(unwrappedProgress);
      props.setPhase(phase);
      eyeTrack.getPoint(phase,pose);
      aimTrack.getPoint(phase,aim);
      lensTrack.getPoint(phase,optics);
      lens.aspect = width/height;
      const portrait = 1-THREE.MathUtils.smoothstep(lens.aspect,.78,1.20);
      // A portrait camera pulls back along its own viewing axis. The scoop
      // remains recognizable and the shoulder still crosses the optical path.
      pose.sub(aim).multiplyScalar(THREE.MathUtils.lerp(1,optics.z,portrait)).add(aim);
      lens.position.copy(pose);
      lens.lookAt(aim);
      lens.fov = optics.x;
      lens.updateProjectionMatrix();
      // Portrait sees far less on either side. Pan off the near shoulder into
      // the incoming mound, then give the bowl priority over the long handle.
      const shoulder = THREE.MathUtils.smoothstep(phase,.125,.165) *
        (1-THREE.MathUtils.smoothstep(phase,.183,.23));
      const bowl = THREE.MathUtils.smoothstep(phase,.34,.40) *
        (1-THREE.MathUtils.smoothstep(phase,.52,.60));
      const portraitShift = .025 - .48*shoulder + .25*bowl;
      lens.projectionMatrix.elements[8] -= THREE.MathUtils.lerp(optics.y,portraitShift,portrait);
      lens.projectionMatrix.elements[9] -= THREE.MathUtils.lerp(-.004,.23,portrait);
      lens.projectionMatrixInverse.copy(lens.projectionMatrix).invert();
      renderer.render(scene,lens);
    }
    return {render,dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}
