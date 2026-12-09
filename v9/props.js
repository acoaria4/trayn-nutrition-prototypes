import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const TAU = Math.PI * 2;
const bowlOrigin = new THREE.Vector3(1.75, 2.62, -1);
const glassOrigin = new THREE.Vector3(1.70, 0, -.60);
const impact = new THREE.Vector3(1.64, 1.16, -.46);
const liquidHeight = 1.16;
const smooth = (a, b, value) => THREE.MathUtils.smoothstep(value, a, b);

function randomStream(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// Concentric geometry keeps the heap and liquid circular in silhouette while
// providing sufficient vertices for the uneven surface seen in the macro shot.
function radialSurface(rings, sides, vertex) {
  const positions = [], uv = [], colors = [], indices = [];
  for (let row = 0; row <= rings; row++) {
    const r = row / rings;
    for (let col = 0; col <= sides; col++) {
      const a = col / sides * TAU;
      const {x, y, z, shade} = vertex(r, a);
      positions.push(x, y, z);
      uv.push(x * 1.9, z * 1.9);
      colors.push(shade, shade, shade);
      if (row < rings && col < sides) {
        const n = row * (sides + 1) + col;
        indices.push(n, n + 1, n + sides + 1, n + 1, n + sides + 2, n + sides + 1);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  // Collapsed centre ring and UV seam share position but not index.
  const normals = geo.getAttribute('normal');
  for (let col = 0; col <= sides; col++) normals.setXYZ(col, 0, 1, 0);
  for (let row = 1; row <= rings; row++) {
    const a = row * (sides + 1), b = a + sides;
    const n = new THREE.Vector3().fromBufferAttribute(normals, a).add(new THREE.Vector3().fromBufferAttribute(normals, b)).normalize();
    normals.setXYZ(a, n.x, n.y, n.z); normals.setXYZ(b, n.x, n.y, n.z);
  }
  return geo;
}

function heapPoint(r, a) {
  const edge = 1 + .016 * Math.sin(7*a+.4) + .012 * Math.sin(13*a);
  const x = -.105 * (1-r) + .418 * r * Math.cos(a) * edge;
  const z = -.039 * (1-r) + .388 * r * Math.sin(a) * edge;
  const coarse = Math.sin(22*x+5*Math.cos(8*z)) * Math.cos(20*z-6*x);
  const abrasion = coarse*.013 + Math.sin(65*x-21*z+.7)*Math.sin(43*z+18*x)*.007
    + Math.cos(94*x+21*z)*Math.sin(82*z-6*x)*.0035;
  const crease = z - .097 - .36*x - .048*Math.sin(13*x+.4);
  const ridge = .026*Math.exp(-((crease+.022)**2)*520)
    - .030*Math.exp(-(crease**2)*1800);
  const shoulder=.043*Math.exp(-((x-.066)**2*85+(z+.073)**2*230));
  const hollow=-.033*Math.exp(-((x+.12)**2*200+(z-.089)**2*270));
  const y = -.011 + .258 * (1 - Math.pow(r, 1.39)) + (abrasion + ridge + shoulder + hollow) * (1-r**4);
  const shade = .90 + .07*coarse + .055*Math.cos(48*x-27*z);
  return {x,y,z,shade};
}

function powderTexture() {
  const size = 256, data = new Uint8Array(size*size*4);
  const rand = randomStream(1943);
  // Different-sized matte agglomerates and a fine residual grain survive the
  // camera's change in scale; the repeating height field has no texture edge.
  const fields = [12,34,80].map(n => ({n, samples:Float32Array.from({length:n*n},rand)}));
  function sample(field, u, v) {
    const x=u*field.n, y=v*field.n, ix=Math.floor(x), iy=Math.floor(y);
    const fx=x-ix, fy=y-iy, j=field.n, m=field.samples;
    const a=m[iy*j+ix], b=m[iy*j+(ix+1)%j], c=m[((iy+1)%j)*j+ix], d=m[((iy+1)%j)*j+(ix+1)%j];
    const sx=fx*fx*(3-2*fx), sy=fy*fy*(3-2*fy);
    return a+(b-a)*sx + ((c-a)*(1-sx)+(d-b)*sx)*sy;
  }
  for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
    const u=x/size, v=y/size;
    const grain=sample(fields[0],u,v)*.28+sample(fields[1],u,v)*.40+sample(fields[2],u,v)*.32;
    const pore=rand();
    const fine=pore<.065 ? -34 : pore>.92 ? 20 : (pore-.5)*26;
    const value = Math.max(65,Math.min(255,Math.round(59+grain*238+fine)));
    const i=(y*size+x)*4;
    data[i] = value; data[i+1] = value; data[i+2] = value; data[i+3] = 255;
  }
  const texture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.repeat.set(1.55, 1.55);
  texture.needsUpdate = true;
  return texture;
}

function granuleGeometry(detail) {
  const geo = new THREE.IcosahedronGeometry(1,detail);
  const pos = geo.attributes.position, normal = geo.attributes.normal;
  const p=new THREE.Vector3();
  for(let i=0; i<pos.count; i++) {
    p.fromBufferAttribute(pos,i);
    const scale=.91+.18*Math.sin(3.4*p.x+1.9*p.y+.6)*Math.cos(4.2*p.z-1.7*p.x)
      +.07*Math.cos(5.2*p.y+3.3*p.z);
    pos.setXYZ(i,p.x*scale,p.y*scale,p.z*scale);
    normal.setXYZ(i,p.x+.12*Math.sin(p.z*5),p.y+.09*Math.cos(p.x*4),p.z);
  }
  geo.normalizeNormals();
  return geo;
}

function addHeap(scoop) {
  const heap = new THREE.Group();
  const grainTexture = powderTexture();
  const material = new THREE.MeshStandardMaterial({
    color: 0x684331, roughness: .98, map: grainTexture,
    bumpMap: grainTexture, bumpScale: .0024, vertexColors: true
  });
  const surface = new THREE.Mesh(radialSurface(50, 104, heapPoint), material);
  surface.castShadow = true;
  surface.receiveShadow = true;
  heap.add(surface);

  const rand = randomStream(7315);
  const clods = new THREE.InstancedMesh(granuleGeometry(1),
    new THREE.MeshStandardMaterial({ roughness: .98 }), 440);
  const node = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i=0; i<clods.count; i++) {
    const r = Math.sqrt(rand()) * .975, a = rand()*TAU;
    const spot = heapPoint(r,a);
    const length = .0017 + .009 * rand()**3;
    node.position.set(spot.x, spot.y - length*.11, spot.z);
    node.scale.set(length*(.8+rand()*.65), length*(.48+rand()*.48), length*(.65+rand()*.8));
    node.rotation.set(rand()*3,rand()*3,rand()*3);
    node.updateMatrix();
    clods.setMatrixAt(i,node.matrix);
    color.setHex(0x664332).multiplyScalar(.66+rand()*.52);
    clods.setColorAt(i,color);
  }
  clods.computeBoundingSphere();
  clods.receiveShadow = true;
  heap.add(clods);
  scoop.add(heap);
  // A narrow tongue of powder rides the inner wall to the lowered rim. Its
  // tip shares the emitter position, including while the bulk recedes.
  const tongueGeo=new THREE.PlaneGeometry(1,1,12,28);
  const tonguePosition=tongueGeo.attributes.position;
  const tongueUV=tongueGeo.attributes.uv;
  const tongueColors=[];
  for(let i=0;i<tonguePosition.count;i++){
    const lateral=tonguePosition.getX(i)*2, t=tonguePosition.getY(i)+.5;
    const width=.14*(1-t)+.051*t;
    const x=lateral*width+.018*Math.sin(t*5.3)*(1-t);
    const z=.040+.375*t;
    const y=.012+.092*(1-t)+.022*(1-lateral*lateral)*(1-t*.86)
      + .004*Math.sin(lateral*13+t*5)*Math.sin(Math.PI*t);
    tonguePosition.setXYZ(i,x,y,z);
    tongueUV.setXY(i,x*1.9,z*1.9);
    tongueColors.push(.92,.92,.92);
  }
  tongueGeo.setAttribute('color',new THREE.Float32BufferAttribute(tongueColors,3));
  // PlaneGeometry's local +Y maps to +Z above; keep the visible face upwards.
  const index=tongueGeo.index.array;
  for(let i=0;i<index.length;i+=3) [index[i+1],index[i+2]]=[index[i+2],index[i+1]];
  tongueGeo.computeVertexNormals();
  const tongue=new THREE.Mesh(tongueGeo,material);
  tongue.castShadow=true;
  scoop.add(tongue);
  return {heap, tongue, grainTexture};
}

function drinkingGlassMaterial() {
  // Two narrow studio reflection cards stay sharp at the lip and soften near
  // the foot. The actual wall, rolled lip and weighted base are modeled.
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.FrontSide,
    vertexShader: `
      varying vec3 vPosition, vNormalWorld;
      void main(){
        vec4 world = modelMatrix * vec4(position,1.);
        vPosition = world.xyz;
        vNormalWorld = inverseTransformDirection(normalMatrix*normal, viewMatrix);
        gl_Position = projectionMatrix * viewMatrix * world;
      }`.replace('varying vec3', '#include <common>\nvarying vec3'),
    fragmentShader: `
      varying vec3 vPosition, vNormalWorld;
      void main(){
        vec3 N=normalize(vNormalWorld), V=normalize(cameraPosition-vPosition), R=reflect(-V,N);
        float fresnel=pow(1.-abs(dot(N,V)),3.5);
        float a=atan(R.x,R.z);
        float cardA=pow(.5+.5*cos(a+1.22),180.) * (.5+.5*smoothstep(-.48,.65,R.y));
        float cardB=pow(.5+.5*cos(a-1.72),315.);
        float overhead=pow(max(R.y,0.),9.);
        float alpha=.042+.43*fresnel+.33*cardA+.22*cardB+.19*overhead;
        vec3 hue=mix(vec3(.335,.32,.29),vec3(1.0,.94,.84),min(1., .30+fresnel+cardA+cardB+overhead));
        gl_FragColor=vec4(hue,clamp(alpha,0.,.89));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

function addLiquid(glass) {
  const colors = {
    cold: new THREE.Color(0xd6c8b5), warm: new THREE.Color(0x694831),
    surfaceCold: new THREE.Color(0xdfd2be), surfaceWarm: new THREE.Color(0x674630)
  };
  const bodyMaterial = new THREE.MeshStandardMaterial({ color: colors.cold, roughness: .40, metalness: .02 });
  const profile = [[.001,.135],[.35,.135],[.389,.144],[.4,.158],[.409,.217],[.433,.49],[.461,.83],[.485,liquidHeight-.006]]
    .map(([x,y]) => new THREE.Vector2(x,y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 72),bodyMaterial);
  glass.add(body);
  const phaseUniform = { value: 0 };
  const skinMaterial = new THREE.MeshPhysicalMaterial({
    color: colors.surfaceCold, roughness: .29, metalness: 0, specularIntensity: .38
  });
  const wave = `
    uniform float pourPhase;
    float raiseSurface(vec2 xz) {
      vec2 origin=vec2(-.06,.14);
      vec2 offset=xz-origin;
      float d=length(offset*vec2(1.03,.98))+.006*sin(offset.x*20.)*sin(offset.y*12.);
      float t=(pourPhase-.590)*7.2;
      float waveFront=mod(max(0.,t),.65)*.80;
      float frontDistance=(d-waveFront)/.052;
      float backDistance=(d-waveFront+.064)/.075;
      float crest=exp(-frontDistance*frontDistance);
      float wake=exp(-backDistance*backDistance);
      float packet=crest-.48*wake;
      float amplitude=smoothstep(.58,.62,pourPhase)*(1.-smoothstep(.745,.825,pourPhase));
      float rings=packet*exp(-d*3.)*smoothstep(.0,.05,waveFront)*(1.-smoothstep(.39,.52,waveFront));
      float pit=-.014*exp(-d*d*95.)*smoothstep(.595,.62,pourPhase)*(1.-smoothstep(.708,.765,pourPhase));
      return .015*amplitude*rings + pit;
    }`;
  skinMaterial.onBeforeCompile = shader => {
    shader.uniforms.pourPhase = phaseUniform;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n varying vec2 surfacePoint;\n'+wave)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float delta=.003;
        float waveY=raiseSurface(position.xz);
        objectNormal=normalize(objectNormal+vec3(
          -(raiseSurface(position.xz+vec2(delta,0.))-waveY)/delta,
          0.,-(raiseSurface(position.xz+vec2(0.,delta))-waveY)/delta));`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n surfacePoint=position.xz; transformed.y+=raiseSurface(position.xz);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n varying vec2 surfacePoint; uniform float pourPhase;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 v=surfacePoint-vec2(-.06,.14);
        float r=length(v);
        float swirl=cos(atan(v.y,v.x)*2.+r*31.-pourPhase*36.);
        float bloom=smoothstep(.60,.65,pourPhase)*(1.-smoothstep(.72,.82,pourPhase));
        diffuseColor.rgb*=1.-.33*bloom*exp(-r*2.7)*(.6+.4*swirl);`);
  };
  const top = new THREE.Mesh(radialSurface(19,76,(r,a) => ({
    x: .486 * r * Math.cos(a), y: liquidHeight-.008 + .007*r**22, z: .486*r*Math.sin(a), shade:1
  })),skinMaterial);
  glass.add(top);

  const rand = randomStream(611);
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1,8,5),
    new THREE.MeshStandardMaterial({color:0x947156,roughness:.43,metalness:.04}),54);
  const helper = new THREE.Object3D();
  for (let i=0; i<bubbles.count; i++) {
    const a=rand()*TAU, r=.482-rand()**2*.11;
    const s=.0014+rand()**3*.005;
    helper.position.set(r*Math.cos(a),-.006+.004*(r/.482)**18,r*Math.sin(a));
    helper.scale.set(s,s*.48,s);
    helper.updateMatrix(); bubbles.setMatrixAt(i,helper.matrix);
  }
  bubbles.position.y = liquidHeight;
  bubbles.computeBoundingSphere();
  glass.add(bubbles);
  return (phase, mixed) => {
    phaseUniform.value=phase;
    bodyMaterial.color.lerpColors(colors.cold, colors.warm, mixed);
    skinMaterial.color.lerpColors(colors.surfaceCold, colors.surfaceWarm, mixed);
    bubbles.visible = mixed > .02;
    bubbles.position.y=liquidHeight-.02*(1-mixed);
  };
}

function addPour(group) {
  const rand=randomStream(19518);
  const count=1300;
  const mesh=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,0),
    new THREE.MeshStandardMaterial({roughness:.97, flatShading:true}), count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled=false;
  const grains=[];
  const color=new THREE.Color();
  for(let i=0;i<count;i++) {
    const span=(rand()+rand())/2;
    const radius=.003+rand()**3*.014;
    grains.push({born:.565+span*.145, duration:.032+rand()*.017, radius,
      spread:(rand()-.5)*.135, dz:(rand()-.5)*.105, drift:(rand()-.5)*.23,
      spin:3+rand()*5, turn:rand()*TAU, shade:.63+rand()*.65});
  }
  mesh.setColorAt(0,color);
  mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
  const node=new THREE.Object3D(), tip=new THREE.Vector3();
  group.add(mesh);
  return phase => {
    mesh.visible = phase>=.562 && phase<=.77;
    if(!mesh.visible) return;
    let used=0;
    for(const grain of grains) {
      const t=(phase-grain.born)/grain.duration;
      if(t<0 || t>1) continue;
      const tilt=1.19*smooth(.545,.701,grain.born);
      tip.set(bowlOrigin.x+grain.spread, bowlOrigin.y-Math.sin(tilt)*.389,
        bowlOrigin.z+Math.cos(tilt)*.389+grain.dz*.25);
      const weight=t*t;
      node.position.set(
        THREE.MathUtils.lerp(tip.x,impact.x+grain.drift,t),
        THREE.MathUtils.lerp(tip.y,impact.y-.012,weight)-.035*t,
        THREE.MathUtils.lerp(tip.z,impact.z+grain.dz,t)+Math.sin(Math.PI*t)*.072);
      const size=grain.radius*.77*Math.min(1,t*18+.12,(1-t)*17);
      node.scale.set(size,size*(1.06+.45*t),size*.77);
      node.rotation.set(grain.turn+grain.spin*t,grain.spin*t,grain.turn);
      node.updateMatrix();
      mesh.setMatrixAt(used,node.matrix);
      mesh.setColorAt(used,color.setHex(0x80563e).multiplyScalar(grain.shade));
      used++;
    }
    mesh.count=used;
    mesh.instanceMatrix.needsUpdate=true;
    mesh.instanceColor.needsUpdate=true;
  };
}

export function createProps() {
  const group=new THREE.Group(), scoop=new THREE.Group(), glass=new THREE.Group();
  group.name='Preparation';
  scoop.name='Measuring scoop';
  glass.name='Drinking glass';
  scoop.position.copy(bowlOrigin);
  glass.position.copy(glassOrigin);
  group.add(scoop,glass);
  const {heap,tongue,grainTexture}=addHeap(scoop);
  const updateLiquid=addLiquid(glass);
  const updatePour=addPour(group);
  const materials={
    glass:drinkingGlassMaterial(),
    steel:new THREE.MeshStandardMaterial({color:0xb4b1ab, metalness:.97, roughness:.28})
  };
  const ready=new GLTFLoader().loadAsync(new URL('./assets/preparation-props.glb',import.meta.url).href).then(({scene})=>{
    for (const name of ['ScoopShell','ScoopHandle','GlassShell']) {
      const model=scene.getObjectByName(name);
      const isGlass=name==='GlassShell';
      model.material.dispose();
      model.material=isGlass?materials.glass:materials.steel;
      model.position.set(0,0,0);
      model.castShadow=!isGlass;
      model.receiveShadow=!isGlass;
      model.renderOrder=isGlass?4:0;
      (isGlass?glass:scoop).add(model);
    }
  });
  const landmarks={
    glassRim:new THREE.Vector3(1.70,1.65,-.063),liquid:glassOrigin.clone().setY(liquidHeight),
    bowl:bowlOrigin.clone(),ridge:new THREE.Vector3(),impact:impact.clone(),handle:new THREE.Vector3(),tip:new THREE.Vector3()
  };
  function setPhase(phase) {
    const reset=1-smooth(.938,.985,phase);
    const tipped=smooth(.545,.701,phase)*reset;
    const empty=smooth(.569,.717,phase)*reset;
    // Lift clear of the glass, withdraw behind it, then set the empty measure
    // on its base. Restore the heaped starting pose behind the closing pouch.
    const withdraw=smooth(.746,.813,phase)*reset;
    const lower=smooth(.772,.856,phase)*reset;
    scoop.position.copy(bowlOrigin);
    scoop.position.x-=.68*withdraw;
    scoop.position.z-=1.48*withdraw;
    scoop.position.y+=.12*Math.sin(Math.PI*withdraw)-2.25*lower;
    scoop.rotation.x=1.19*tipped*(1-withdraw);
    heap.position.y=-.239*empty;
    heap.scale.set(1-.13*empty,1-.74*empty,1-.13*empty);
    heap.visible=empty<.995;
    const spill=smooth(.548,.584,phase)*(1-smooth(.686,.724,phase));
    tongue.visible=spill>.001;
    tongue.position.y=-.15*(1-spill);
    tongue.scale.x=.42+.58*spill;
    updateLiquid(phase,smooth(.602,.749,phase)*reset);
    updatePour(phase);
    landmarks.bowl.copy(scoop.position);
    landmarks.ridge.set(-.105,heap.position.y+.255*heap.scale.y,-.039).applyQuaternion(scoop.quaternion).add(scoop.position);
    landmarks.handle.set(1.61,.139,-.231).applyQuaternion(scoop.quaternion).add(scoop.position);
    landmarks.tip.set(0,0,.389).applyQuaternion(scoop.quaternion).add(scoop.position);
  }
  setPhase(0);
  function dispose() {
    const materialsUsed=new Set();
    group.traverse(node=>{
      if(node.isInstancedMesh) node.dispose();
      node.geometry?.dispose();
      if(node.material) materialsUsed.add(node.material);
    });
    materialsUsed.forEach(material=>material.dispose());
    grainTexture.dispose();
  }
  return {group,landmarks,setPhase,ready,dispose};
}
