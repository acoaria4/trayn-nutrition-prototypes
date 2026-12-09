/* Original procedural material studies. The pouch, scoop, type and controls
   belong to the document so the illustrated scenes can remain decorative. */
(() => {
  'use strict';

  const TAU = Math.PI * 2;
  const SIDE = 760;
  const SCALE = SIDE / 2.52;
  const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
  const blend = (a, b, t) => a + (b - a) * t;
  const ease = t => t * t * (3 - 2 * t);

  function randomSource(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function gaussian(random) {
    return Math.sqrt(-2 * Math.log(Math.max(0.00001, random()))) * Math.cos(TAU * random());
  }

  function surface(width, height = width) {
    const item = document.createElement('canvas');
    item.width = width;
    item.height = height;
    return item;
  }

  function materialSurface(size = SIDE) {
    const image = surface(size);
    const pen = image.getContext('2d');
    const scale = size / 2.52;
    pen.setTransform(scale, 0, 0, scale, size / 2, size / 2);
    return { image, pen };
  }

  function glow(pen, x, y, radius, center, middle) {
    const fill = pen.createRadialGradient(x, y, 0, x, y, radius);
    fill.addColorStop(0, center);
    fill.addColorStop(0.52, middle);
    fill.addColorStop(1, 'rgba(0,0,0,0)');
    pen.fillStyle = fill;
    pen.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // A tilted, open trajectory. Both sides have different curvature and depth.
  function arc(angle, lane) {
    const radial = 1 + lane * 0.13 + Math.sin(3 * angle + lane) * 0.025;
    const x = Math.cos(angle) * 1.015 * radial;
    const y = Math.sin(angle) * 0.605 * radial + 0.055 * Math.sin(angle * 2.3);
    return [x * 0.917 + y * 0.40, -x * 0.40 + y * 0.917 + 0.095];
  }

  const scarlet = ['#21090e', '#370b12', '#561019', '#76101c', '#9e1827', '#c72c34', '#ea4a4b', '#f17c6c'];
  const silver = ['#362429', '#4a3538', '#635254', '#857778', '#a79a96', '#c1b8ae', '#e1d8c9'];

  // Filaments move in families, so adjacent twists catch the same light.
  // Varying the width along the tangent gives both ends a fine point.
  function filamentLane(a, family, lane) {
    return lane + 0.46 * Math.sin(a * 2.37 + family * 0.91)
      + 0.16 * Math.sin(a * 5.8 + family * 2.1);
  }

  function filament(pen, start, length, family, lane, width, color, opacity) {
    const segments = Math.ceil(length * 24);
    const left = [];
    const right = [];
    for (let j = 0; j <= segments; j++) {
      const t = j / segments;
      const a = start + t * length;
      const middle = filamentLane(a, family, lane);
      const widthAt = width * Math.sin(Math.PI * t) ** 1.15 * (0.74 + 0.26 * Math.sin(a * 5.4 + family));
      left.push(arc(a, middle - widthAt));
      right.push(arc(a, middle + widthAt));
    }
    pen.beginPath();
    pen.moveTo(...left[0]);
    for (let j = 1; j <= segments; j++) pen.lineTo(...left[j]);
    for (let j = segments; j >= 0; j--) pen.lineTo(...right[j]);
    pen.closePath();
    pen.fillStyle = color;
    pen.globalAlpha = opacity;
    pen.fill();
  }

  function drawSweep(resting) {
    const { image, pen } = materialSurface(1032);
    const random = randomSource(resting ? 72193 : 73241);
    const turns = resting ? 3.28 : 4.20;
    const start = resting ? -1.0 : -1.28;
    const energy = resting ? 0.67 : 1;
    // Defocused material at the far side of the arc lends depth without a
    // luminous outline around the entire shape.
    for (let j = 0; j < 120; j++) {
      const a = start + random() * turns;
      const [x, y] = arc(a, gaussian(random) * 0.78);
      const fade = Math.sin((a - start) / turns * Math.PI);
      const radius = (0.020 + 0.063 * random()) * (0.40 + 0.6 * fade);
      pen.globalAlpha = 0.47 * fade * energy;
      glow(pen, x, y, radius, 'rgba(171,24,42,.38)', 'rgba(121,13,29,.14)');
    }
    for (let family = 0; family < 5; family++) {
      const lane = (family - 2) * 0.10;
      const from = start + family * 0.062;
      filament(pen, from, turns - family * 0.11, family, lane, 0.21, scarlet[2], 0.48 * energy);
      filament(pen, from, turns - family * 0.13, family, lane - 0.12, 0.056, scarlet[4], 0.65 * energy);
    }
    for (let j = 0; j < 175; j++) {
      const family = j % 5;
      const t = random() * 0.83;
      const from = start + t * turns;
      const span = Math.min((1 - t) * turns, 0.12 + random() ** 2 * 2.35);
      const lane = gaussian(random) * 0.43;
      const metal = j % 13 === 0;
      const palette = metal ? silver : scarlet;
      const light = Math.floor(2 + random() * (metal ? 4 : 5));
      const width = metal ? 0.007 + random() * 0.025 : 0.006 + random() ** 2 * 0.070;
      filament(pen, from, span, family, lane, width, palette[light], (0.36 + random() * 0.53) * energy);
    }
    pen.globalAlpha = 1;
    const count = resting ? 7800 : 14000;
    for (let i = 0; i < count; i++) {
      const t = random();
      const a = start + t * turns;
      const taper = Math.sin(Math.PI * t) ** 0.65;
      const burst = 0.35 + 0.65 * Math.sin(a * 2.4 - 0.48) ** 2;
      const lane = filamentLane(a, i % 5, gaussian(random) * taper * burst * 0.7);
      const [x, y] = arc(a, lane);
      const stray = random() ** 7;
      const px = x + gaussian(random) * (0.006 + 0.078 * stray) * taper;
      const py = y + gaussian(random) * (0.006 + 0.11 * stray) * taper;
      const size = (0.16 + random() ** 4 * 0.77) * (0.67 + taper * 0.5) / SCALE;
      const light = clamp(0.48 + 0.22 * Math.sin(a + 0.7) - lane * 0.14 + gaussian(random) * 0.18);
      const palette = random() < 0.055 + 0.045 * stray ? silver : scarlet;
      pen.fillStyle = palette[Math.min(palette.length - 1, Math.floor(light * palette.length))];
      const tangent = Math.atan2(Math.cos(a) * 0.605, -Math.sin(a) * 1.015) - 0.41;
      pen.beginPath();
      pen.ellipse(px, py, size * (1.1 + 2.1 * random()), size * (0.45 + 0.48 * random()),
        tangent + gaussian(random) * 0.37, 0, TAU);
      pen.fill();
    }
    return image;
  }

  const powder = ['#25100d', '#361710', '#4c2317', '#60301e', '#783e26', '#904d30', '#a9613c', '#bf784d', '#d28d62', '#dea778', '#ebbb8d'];
  function powderColor(light) {
    return powder[Math.min(powder.length - 1, Math.floor(clamp(light) * powder.length))];
  }

  // Each crumb is a tiny craggy volume with its own broken perimeter and
  // surface grit. Reusing a small atlas prevents thousands of live gradients.
  function makeCrumbs() {
    const random = randomSource(17021);
    return Array.from({ length: 18 }, (_, kind) => {
      const image = surface(52);
      const c = image.getContext('2d');
      const tint = 0.12 + (kind % 6) * 0.106;
      const corners = [];
      for (let i = 0; i < 19; i++) {
        const a = i / 19 * TAU;
        const radius = 15 + random() * 7;
        corners.push([26 + Math.cos(a) * radius, 26 + Math.sin(a) * radius * (0.76 + 0.18 * random())]);
      }
      c.beginPath();
      corners.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
      c.closePath();
      c.clip();
      const shade = c.createLinearGradient(15, 7, 36, 45);
      shade.addColorStop(0, powderColor(tint + 0.30));
      shade.addColorStop(0.49, powderColor(tint));
      shade.addColorStop(1, powderColor(tint - 0.20));
      c.fillStyle = shade;
      c.fillRect(0, 0, 52, 52);
      for (let i = 0; i < 360; i++) {
        const x = random() * 52;
        const y = random() * 52;
        const facet = Math.sin(x * 0.27 + Math.sin(y * 0.25)) * 0.06;
        c.fillStyle = powderColor(tint + (36 - x * 0.33 - y * 0.72) * 0.013 + facet + gaussian(random) * 0.11);
        const size = 0.4 + random() ** 3 * 4;
        c.fillRect(x, y, size * (1.15 + random()), size);
      }
      return image;
    });
  }

  function drawPowder(crumbs) {
    const { image, pen } = materialSurface();
    const random = randomSource(294031);
    glow(pen, 0.09, 0.08, 1.10, 'rgba(109,46,30,.33)', 'rgba(84,32,22,.16)');
    // The pocket of compressed powder follows the thick side of an asymmetric
    // curling plume. Satellite clumps and fines share that same flow field.
    const specks = [];
    for (let i = 0; i < 14200; i++) {
      const inCore = random() < 0.57;
      const t = random();
      const a = -1.32 + t * 5.53;
      const thickness = 0.034 + 0.145 * Math.sin(Math.PI * t) ** 1.5;
      const radius = 0.50 + 0.16 * Math.sin(a - 0.5) + gaussian(random) * thickness;
      const dust = random() ** 6 * 0.24;
      const lobe = Math.round(random() * 12) / 12 * TAU;
      const spread = 0.13 + random() ** 4 * 0.14;
      const x = inCore ? -0.035 + Math.cos(lobe) * 0.15 + gaussian(random) * spread :
        radius * Math.cos(a) * (1.14 + t * 0.52) + gaussian(random) * dust;
      const y = inCore ? -0.015 + Math.sin(lobe) * 0.12 + gaussian(random) * spread :
        radius * Math.sin(a) * 0.79 - 0.32 * x + gaussian(random) * dust;
      const ux = inCore ? x * 2.40 : Math.cos(a);
      const uy = inCore ? y * 2.85 : Math.sin(a);
      const front = inCore ? Math.sqrt(Math.max(0, 1 - ux * ux - uy * uy)) : 0.52 + Math.cos(a + 1.15) * 0.27;
      const depth = front + gaussian(random) * 0.23;
      const light = clamp(0.30 - 0.17 * ux - 0.32 * uy + depth * 0.22 + 0.065 * Math.sin(x * 26 - y * 17) + gaussian(random) * 0.092);
      const size = (0.0018 + random() ** 7 * (inCore ? 0.088 : 0.041)) * (0.64 + front * 0.60);
      specks.push({ x, y, depth, light, size, variant: i % 3 });
    }
    specks.sort((a, b) => a.depth - b.depth);
    for (const grain of specks) {
      if (grain.size < 0.009) {
        pen.fillStyle = powderColor(grain.light);
        pen.fillRect(grain.x, grain.y, grain.size * 1.16, grain.size);
      } else {
        const tint = Math.min(5, Math.floor(grain.light * 6));
        const crumb = crumbs[tint + 6 * grain.variant];
        pen.drawImage(crumb, grain.x - grain.size / 2, grain.y - grain.size / 2, grain.size, grain.size);
      }
    }
    return image;
  }

  function drawPour(crumbs) {
    const { image, pen } = materialSurface();
    const random = randomSource(81637);
    for (let i = 0; i < 7400; i++) {
      const t = random();
      const spread = (0.008 + 0.115 * (1 - t) ** 2 + 0.03 * t) * (0.52 + 0.48 * Math.sin(11 * t + 0.7) ** 2);
      const band = gaussian(random);
      const x = -0.63 * (1 - t) ** 1.9 + 0.045 * Math.sin(t * 6.0) + spread * band;
      const y = -1.01 + 1.03 * t + gaussian(random) * spread * 0.31;
      const size = 0.0016 + random() ** 7 * 0.026;
      const tint = clamp(0.45 - band * 0.14 + random() * 0.34);
      if (size > 0.012) {
        pen.drawImage(crumbs[Math.min(5, Math.floor(tint * 6)) + i % 3 * 6], x, y, size, size);
      } else {
        pen.fillStyle = powderColor(tint);
        pen.fillRect(x, y, size, size);
      }
    }
    return image;
  }

  // Topography of a viscous liquid turning into a small off-centre well.
  // Computing the reflected light once preserves a continuous, smooth film.
  function drawLiquid() {
    const size = 650;
    const image = surface(size);
    const c = image.getContext('2d');
    const frame = c.createImageData(size, size);
    const data = frame.data;
    const heights = new Float32Array(size * size);
    const mask = new Uint8ClampedArray(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = (x / size - 0.50) * 2.52;
        const v = (y / size - 0.53) * 2.52;
        const a = u * 0.975 - v * 0.222;
        const b = (v * 0.975 + u * 0.222) / 0.68;
        const edgeAngle = Math.atan2(b, a);
        const edge = 0.98 + 0.055 * Math.sin(3 * edgeAngle + 0.5) + 0.055 * Math.cos(2 * edgeAngle);
        const dist = Math.hypot(a, b);
        const i = y * size + x;
        mask[i] = 255 * clamp((edge - dist) * 125);
        if (dist > edge + 0.018) continue;
        const px = a + 0.11 - 0.07 * b;
        const py = b + 0.07;
        const r = Math.hypot(px, py);
        const ang = Math.atan2(py, px);
        const clock = ang + 4.9 * r + 0.38 * Math.sin(ang * 2 - r * 3);
        const ridge = Math.max(0, 0.5 + 0.5 * Math.sin(3 * clock + 1.6 * r));
        const body = 0.19 * (1 - Math.exp(-r * 5.4)) - 0.16 * Math.exp(-((r / 0.22) ** 2));
        const lip = 0.109 * Math.exp(-(((dist - edge + 0.066) / 0.070) ** 2)) * (0.75 + 0.25 * Math.sin(3 * edgeAngle));
        const wave = 0.025 * Math.sin(clock - r * 7) + 0.105 * ridge ** 2.5;
        const fine = 0.008 * Math.sin(9 * clock + 18 * r) + 0.004 * Math.sin(14 * ang + r * 67 + Math.sin(ang * 3.0));
        heights[i] = body + lip + Math.min(r * 5, 1) * (wave + fine);
      }
    }
    const random = randomSource(43486);
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const i = y * size + x;
        if (!mask[i]) continue;
        const nx = (heights[i - 1] - heights[i + 1]) * 96;
        const ny = (heights[i - size] - heights[i + size]) * 94;
        const nz = 1 / Math.hypot(nx, ny, 1);
        const nX = nx * nz;
        const nY = ny * nz;
        const diffuse = clamp(nz * 0.53 - nX * 0.39 - nY * 0.73);
        const reflection = Math.exp(-(((nX + 0.24) / 0.46) ** 2) - (((nY + 0.42) / 0.13) ** 2));
        const rim = Math.exp(-(((nX - 0.49) / 0.20) ** 2) - (((nY + 0.18) / 0.44) ** 2));
        const shadow = clamp(0.54 + heights[i] * 1.65, 0.36, 1);
        const grain = (random() - 0.5) * 2.7;
        const at = i * 4;
        data[at] = (64 + 71 * diffuse + 97 * reflection + 46 * rim) * shadow + grain;
        data[at + 1] = (24 + 44 * diffuse + 81 * reflection + 24 * rim) * shadow + grain;
        data[at + 2] = (18 + 26 * diffuse + 65 * reflection + 17 * rim) * shadow + grain;
        data[at + 3] = mask[i];
      }
    }
    c.putImageData(frame, 0, 0);
    return image;
  }

  const skies = [
    ['#240f16', '#421a28', '#150e13'],
    ['#29191a', '#49302a', '#1b1115'],
    ['#24181a', '#382629', '#181116'],
    ['#301c1a', '#543229', '#211416'],
    ['#211219', '#331722', '#130e13'],
  ];

  function drawSky(index) {
    const image = surface(220, 150);
    const c = image.getContext('2d');
    const colors = skies[index];
    c.fillStyle = '#0c0b0f';
    c.fillRect(0, 0, 220, 150);
    c.save();
    c.scale(1.48, 1);
    const focus = index === 0 ? 76 : 106;
    const fill = c.createRadialGradient(focus, 71, 0, focus, 71, 101);
    fill.addColorStop(0.00, colors[1]);
    fill.addColorStop(0.31, colors[0]);
    fill.addColorStop(0.65, colors[2]);
    fill.addColorStop(1.00, '#0c0b0f');
    c.fillStyle = fill;
    c.fillRect(0, 0, 220, 150);
    c.restore();
    return image;
  }

  function create(canvas) {
    const c = canvas && canvas.getContext && canvas.getContext('2d');
    if (!c) return { render() {}, destroy() {} };
    let crumbs;
    const skiesCache = skies.map((_, index) => drawSky(index));
    const plates = [];
    const random = randomSource(6027);
    const air = Array.from({ length: 145 }, () => ({
      t: random(), depth: random(), offset: gaussian(random), phase: random() * TAU,
    }));
    const noise = surface(80);
    const noiseContext = noise.getContext('2d');
    const noisePixels = noiseContext.createImageData(80, 80);
    for (let i = 0; i < noisePixels.data.length; i += 4) {
      const level = random() < 0.55 ? 255 : 0;
      noisePixels.data[i] = noisePixels.data[i + 1] = noisePixels.data[i + 2] = level;
      noisePixels.data[i + 3] = Math.round(random() * 6);
    }
    noiseContext.putImageData(noisePixels, 0, 0);
    const grainPattern = c.createPattern(noise, 'repeat');
    let dead = false;
    let lastProgress = -1;
    let lastStill = false;
    let lastWidth = 0;
    let lastHeight = 0;
    function artwork(i) {
      if (plates[i]) return plates[i];
      if ((i === 1 || i === 2) && !crumbs) crumbs = makeCrumbs();
      if (i === 0 || i === 4) plates[i] = drawSweep(i === 4);
      if (i === 1) plates[i] = drawPowder(crumbs);
      if (i === 2) plates[i] = drawPour(crumbs);
      if (i === 3) plates[i] = drawLiquid();
      return plates[i];
    }
    let idle = 0;
    const schedule = window.requestIdleCallback
      ? callback => window.requestIdleCallback(callback, { timeout: 950 })
      : callback => window.setTimeout(callback, 100);
    const cancel = window.cancelIdleCallback
      ? handle => window.cancelIdleCallback(handle)
      : handle => window.clearTimeout(handle);
    let nextPlate = 0;
    function warm() {
      if (dead || nextPlate >= skies.length) return;
      artwork(nextPlate++);
      if (nextPlate < skies.length) idle = schedule(warm);
    }
    idle = schedule(warm);

    function render(progress, time = 0, reduced = false) {
      if (dead) return;
      const w = Math.round(canvas.clientWidth);
      const h = Math.round(canvas.clientHeight);
      if (w < 2 || h < 2) return;
      const p = clamp(Number.isFinite(progress) ? progress : 0, 0, 4);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.65, 2200 / w);
      const width = Math.max(1, Math.round(w * dpr));
      const height = Math.max(1, Math.round(h * dpr));
      const resize = width !== canvas.width || height !== canvas.height;
      if (resize) {
        canvas.width = width;
        canvas.height = height;
      }
      if (reduced && lastStill && p === lastProgress && !resize && w === lastWidth && h === lastHeight) return;
      lastProgress = p;
      lastStill = reduced;
      lastWidth = w;
      lastHeight = h;
      const t = reduced || !Number.isFinite(time) ? 0 : time;
      const lower = Math.floor(p);
      const upper = Math.min(4, lower + 1);
      const mix = ease(p - lower);
      const aspect = w / h;
      const compactLandscape = w <= 760 && aspect >= 1.25;
      const phone = !compactLandscape && (w <= 760 || aspect <= 0.80);
      const focusTravel = ease(clamp(p));
      const x = w * (compactLandscape ? 0.73 : phone ? 0.50 : blend(0.50, 0.68, focusTravel));
      const y = h * (compactLandscape ? 0.48 : phone ? 0.36 : blend(0.48, 0.50, focusTravel));
      const radius = phone ? Math.min(w * 0.50, h * 0.37) : Math.min(w * 0.31, h * 0.45);
      c.setTransform(width / w, 0, 0, height / h, 0, 0);
      c.globalAlpha = 1;
      c.drawImage(skiesCache[lower], 0, 0, w, h);
      if (mix > 0.001) {
        c.globalAlpha = mix;
        c.drawImage(skiesCache[upper], 0, 0, w, h);
      }
      c.globalAlpha = 1;
      c.save();
      c.translate(x, y);
      c.scale(radius, radius);
      // Small changes of perspective and scale link adjacent compositions while
      // keeping the fall of powder registered to the separate scoop image.
      function layer(index, weight) {
        if (weight < 0.001) return;
        const delta = p - index;
        const phase = index === 2 ? 0 : Math.sin(t * 0.22 + index) * 0.008;
        const magnification = index === 3 ? 1.45 : index === 1 ? 1.12 : 1;
        const dive = Math.abs(delta) ** 1.5 * (index === 0 || index === 1 ? 0.70 : 0.40);
        const size = 2.52 * magnification * (1 + dive + phase);
        c.save();
        c.translate(delta * -0.105, delta * -0.065);
        c.rotate(delta * (index === 3 ? -0.28 : 0.12) + phase);
        c.globalAlpha = weight;
        c.drawImage(artwork(index), -size / 2, -size / 2, size, size);
        c.restore();
      }
      layer(lower, 1 - mix);
      if (upper !== lower) layer(upper, mix);
      const liquidWeight = lower === 3 ? 1 - mix : upper === 3 ? mix : 0;
      if (liquidWeight > 0.02) {
        // Fine broken reflections from low waves travel outwards from the
        // depression. Only a small part of each wave catches the studio light.
        c.save();
        c.rotate(-0.22);
        c.scale(1, 0.69);
        for (let j = 0; j < 4; j++) {
          const travel = (j / 4 + t * 0.072) % 1;
          const wave = (0.15 + travel * 0.68) * 1.45;
          const shine = Math.sin(travel * Math.PI) * liquidWeight;
          const start = 0.94 + 0.33 * Math.sin(t * 0.20 + j * 1.62);
          c.beginPath();
          c.ellipse(-0.11, -0.04, wave * 1.04, wave, 0.07, start, start + 0.52);
          c.strokeStyle = 'rgba(231,158,119,' + (shine * 0.17) + ')';
          c.lineWidth = 0.0018 + (1 - travel) * 0.002;
          c.stroke();
        }
        c.restore();
      }
      for (let i = 0; i < air.length; i++) {
        const fleck = air[i];
        const travel = (fleck.t + t * (0.014 + fleck.depth * 0.019)) % 1;
        const fade = Math.sin(travel * Math.PI);
        const a = -1.34 + travel * 4.55;
        const [ax, ay] = arc(a, fleck.offset * 1.3 + 0.24 * Math.sin(t * 0.40 + fleck.phase));
        const radius = 0.43 + travel * 0.43 + fleck.offset * 0.14;
        const spiral = a + t * 0.029;
        const scatter = fleck.offset * 0.068;
        const fall = 1 - travel;
        const xs = [ax, Math.cos(spiral) * radius, -0.63 * fall ** 1.9 + scatter * (0.35 + fall), Math.cos(spiral) * (0.68 + scatter), ax * 1.03];
        const ys = [ay, Math.sin(spiral) * radius * 0.76 - 0.19 * Math.cos(spiral), -1.01 + 1.03 * travel, Math.sin(spiral) * 0.50 - 0.16 * Math.cos(spiral), ay * 0.92];
        const size = 0.0015 + fleck.depth ** 3 * 0.007;
        const pale = i % 9 === 0;
        c.globalAlpha = (p > 3 ? 0.34 : 0.65) * fade * (0.40 + fleck.depth * 0.5);
        c.fillStyle = pale ? '#e7cec0' : p < 0.65 || p > 3.45 ? '#d14a4b' : '#ce8b62';
        c.beginPath();
        c.ellipse(blend(xs[lower], xs[upper], mix), blend(ys[lower], ys[upper], mix),
          size * 0.70, size * 0.35, a + Math.PI * 0.45, 0, TAU);
        c.fill();
      }
      c.restore();
      c.globalAlpha = 1;
      if (grainPattern) {
        c.fillStyle = grainPattern;
        c.fillRect(0, 0, w, h);
      }
    }

    return {
      render,
      destroy() {
        dead = true;
        cancel(idle);
        plates.length = 0;
        skiesCache.length = 0;
        crumbs = null;
      },
    };
  }

  window.TraynMaterial = { create };
})();
