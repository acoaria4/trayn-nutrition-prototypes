import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPreviewServer } from '../scripts/serve.mjs';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repositoryRoot = path.resolve(projectRoot, '..');
const outputRoot = path.join(repositoryRoot, 'output', 'playwright', 'v6');
const filename = path.join(projectRoot, 'assets', 'production', 'whey-pilot.glb');
const bytes = await readFile(filename);
if (bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(4) !== 2) throw new Error('The model is not a GLB 2 container.');
const jsonLength = bytes.readUInt32LE(12);
const source = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
const binaryHeader = 20 + jsonLength;
const binary = bytes.subarray(binaryHeader + 8, binaryHeader + 8 + bytes.readUInt32LE(binaryHeader));
const inspection = {
  source: path.relative(repositoryRoot, filename),
  bytes: bytes.length,
  sha256: createHash('sha256').update(bytes).digest('hex'),
  asset: source.asset,
  extensions: source.extensionsUsed || [],
  nodes: source.nodes?.length || 0,
  meshes: source.meshes?.length || 0,
  primitives: (source.meshes || []).flatMap(mesh => mesh.primitives).map(primitive => {
    const positions = source.accessors[primitive.attributes.POSITION];
    const indices = source.accessors[primitive.indices];
    return { mode: primitive.mode ?? 4, vertices: positions.count, triangles: (indices?.count || positions.count) / 3, bounds: { min: positions.min, max: positions.max } };
  }),
  materials: source.materials,
  images: source.images?.map(image => ({ mimeType: image.mimeType, bufferView: image.bufferView, name: image.name })),
  screenshots: [],
  errors: [],
  promotedToProduction: false,
};
await mkdir(outputRoot, { recursive: true });
const baseColorImageIndex = source.textures?.[source.materials?.[0]?.pbrMetallicRoughness?.baseColorTexture?.index]?.source;
if (baseColorImageIndex !== undefined) {
  const image = source.images[baseColorImageIndex];
  const view = source.bufferViews[image.bufferView];
  const imageBytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  const extension = image.mimeType === 'image/png' ? 'png' : 'jpg';
  const imageFilename = `model-pilot-basecolour.${extension}`;
  await writeFile(path.join(outputRoot, imageFilename), imageBytes);
  inspection.baseColorAtlas = imageFilename;
}

const require = createRequire(path.join(repositoryRoot, 'v2', 'package.json'));
const { chromium } = require('playwright');
const candidates = [process.env.BROWSER_EXECUTABLE, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].filter(Boolean);
let executablePath;
for (const candidate of candidates) { try { await access(candidate); executablePath = candidate; break; } catch {} }
if (!executablePath) throw new Error('No installed Chromium browser was found.');
const server = createPreviewServer(projectRoot);
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ executablePath, headless: true, args: ['--enable-webgl', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 1000 }, deviceScaleFactor: 1 });
  page.on('pageerror', error => inspection.errors.push(error.message));
  page.on('console', event => { if (event.type() === 'error') inspection.errors.push(event.text()); });
  await page.route(`${origin}/v6/model-review-shell`, route => route.fulfill({
    contentType: 'text/html',
    body: '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"><script type="importmap">{"imports":{"three":"/v6/vendor/three/three.module.js"}}</script><style>*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;background:#eae4dc;font-family:Arial,sans-serif;color:#272522}header{height:80px;padding:22px 32px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #c9c3ba}h1{font-size:20px;margin:0}p{margin:6px 0 0;font-size:12px;color:#5d5850}#angle{font-size:17px}canvas{display:block;width:100%;height:calc(100% - 80px)}</style></head><body><header><div><h1>WHEY generated model pilot</h1><p>Candidate inspection only. No production promotion.</p></div><div id="angle"></div></header><canvas></canvas></body></html>',
  }));
  await page.goto(`${origin}/v6/model-review-shell`);
  inspection.runtime = await page.evaluate(async () => {
    const THREE = await import('/v6/vendor/three/three.module.js');
    const { GLTFLoader } = await import('/v6/vendor/three/addons/loaders/GLTFLoader.js');
    const renderer = new THREE.WebGLRenderer({ canvas: document.querySelector('canvas'), antialias: true, alpha: true });
    renderer.setSize(innerWidth, innerHeight - 80, false);
    renderer.setPixelRatio(1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, innerWidth / (innerHeight - 80), 0.05, 50);
    camera.position.set(0, 0.08, 5.7);
    camera.lookAt(0, 0.08, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x857768, 2));
    const key = new THREE.DirectionalLight(0xffffff, 3);
    key.position.set(-3, 5, 6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.normalBias = 0.02;
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 2.5);
    rim.position.set(4, 2, -3);
    scene.add(rim);
    const environment = new THREE.Scene();
    environment.background = new THREE.Color(0xe6e5e0);
    environment.add(new THREE.Mesh(new THREE.BoxGeometry(14, 10, 14), new THREE.MeshBasicMaterial({ color: 0xe6e5e0, side: THREE.BackSide })));
    for (const position of [[-4, 2, 4], [4, 1, 2], [0, 4, -2]]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(3, 5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(2.5), side: THREE.DoubleSide }));
      panel.position.set(...position);
      panel.lookAt(0, 0, 0);
      environment.add(panel);
    }
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environmentTarget = pmrem.fromScene(environment, 0.04);
    scene.environment = environmentTarget.texture;
    pmrem.dispose();
    const gltf = await new GLTFLoader().loadAsync('/v6/assets/production/whey-pilot.glb');
    const model = gltf.scene;
    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    model.position.sub(center);
    const holder = new THREE.Group();
    holder.add(model);
    holder.scale.setScalar(2.7 / size.y);
    scene.add(holder);
    let triangles = 0;
    let meshes = 0;
    const textureSizes = [];
    model.traverse(part => {
      if (!part.isMesh) return;
      meshes += 1;
      triangles += (part.geometry.index?.count || part.geometry.attributes.position.count) / 3;
      part.castShadow = true;
      for (const material of Array.isArray(part.material) ? part.material : [part.material]) {
        for (const key of ['map', 'metalnessMap', 'roughnessMap', 'normalMap']) {
          const texture = material[key];
          if (texture?.image) textureSizes.push({ map: key, width: texture.image.width, height: texture.image.height });
        }
      }
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.ShadowMaterial({ opacity: 0.11 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.43;
    ground.receiveShadow = true;
    scene.add(ground);
    window.__MODEL_REVIEW__ = {
      render(degrees) {
        holder.rotation.y = THREE.MathUtils.degToRad(degrees);
        document.querySelector('#angle').textContent = `${degrees}° around Y`;
        renderer.render(scene, camera);
      },
    };
    window.__MODEL_REVIEW__.render(0);
    return { size: size.toArray(), center: center.toArray(), meshes, triangles, textureSizes };
  });
  const base = Number(process.env.MODEL_BASE_Y || 0);
  const relativeAngles = (process.env.MODEL_REVIEW_ANGLES || '0,15,30,90,180,270').split(',').map(Number);
  inspection.frontBaseDegrees = base;
  for (const relativeAngle of relativeAngles) {
    const degrees = base + relativeAngle;
    await page.evaluate(degrees => window.__MODEL_REVIEW__.render(degrees), degrees);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const filename = `model-pilot-y${String(degrees).replace('-', 'minus')}.png`;
    await page.screenshot({ path: path.join(outputRoot, filename) });
    inspection.screenshots.push({ relativeAngle, degrees, filename });
  }
  await writeFile(path.join(projectRoot, 'production', 'whey-pilot-inspection.json'), `${JSON.stringify(inspection, null, 2)}\n`);
  console.log(JSON.stringify(inspection, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
}
