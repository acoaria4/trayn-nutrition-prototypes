(() => {
  'use strict';

  const backURL = new URL(
    'assets/label/whey-back.webp',
    document.currentScript.src,
  ).href;
  const columns = 44;
  const rows = 76;

  const vertexSource = `
    attribute vec3 position;
    attribute vec3 normal;
    attribute vec2 uv;
    uniform vec3 angles;
    uniform vec2 framing;
    varying vec3 outward;
    varying vec2 labelUV;
    vec3 rotateModel(vec3 p) {
      vec3 s = sin(angles), c = cos(angles);
      vec3 yawed = vec3(c.y*p.x + s.y*p.z, p.y, -s.y*p.x + c.y*p.z);
      vec3 pitched = vec3(yawed.x, c.x*yawed.y - s.x*yawed.z, s.x*yawed.y + c.x*yawed.z);
      return vec3(c.z*pitched.x - s.z*pitched.y, s.z*pitched.x + c.z*pitched.y, pitched.z);
    }
    void main() {
      vec3 point = rotateModel(position);
      gl_Position = vec4(point.xy * framing, -point.z * 0.5, 1.0);
      outward = rotateModel(normal);
      labelUV = uv;
    }
  `;

  const fragmentSource = `
    precision mediump float;
    uniform sampler2D artwork;
    uniform float sideWall;
    uniform float turn;
    varying vec3 outward;
    varying vec2 labelUV;
    void main() {
      vec3 n = normalize(outward);
      float fill = max(dot(n, normalize(vec3(-0.52, 0.38, 0.72))), 0.0);
      float strip = pow(max(dot(n, normalize(vec3(0.76, 0.30, 0.61))), 0.0), 12.0);
      if (sideWall > 0.5) {
        float foil = 0.053 + 0.11*fill + 0.14*strip;
        gl_FragColor = vec4(vec3(foil), 1.0);
      } else {
        vec4 printed = texture2D(artwork, labelUV);
        if (printed.a < 0.22) discard;
        // The source already contains its studio lighting. Keep the face-on colour exact.
        vec3 colour = printed.rgb * mix(1.0, 0.87 + 0.15*fill, turn) + turn * strip * 0.045;
        gl_FragColor = vec4(colour * printed.a, printed.a);
      }
    }
  `;

  function smooth(low, high, value) {
    const t = Math.max(0, Math.min(1, (value - low) / (high - low)));
    return t * t * (3 - 2 * t);
  }

  // Sample the real alpha outline of each photograph. Loose margins on the rear
  // scan and the nipped corners of the heat seal must not become part of the mesh.
  function measure(image) {
    const sample = document.createElement('canvas');
    sample.width = 420;
    sample.height = Math.round(
      (sample.width * image.naturalHeight) / image.naturalWidth,
    );
    const context = sample.getContext('2d', { willReadFrequently: true });
    context.drawImage(image, 0, 0, sample.width, sample.height);
    const { data } = context.getImageData(0, 0, sample.width, sample.height);
    const edges = [];
    for (let y = 0; y < sample.height; y++) {
      let left = sample.width,
        right = -1;
      for (let x = 0; x < sample.width; x++) {
        if (data[(y * sample.width + x) * 4 + 3] < 112) continue;
        left = Math.min(left, x);
        right = x;
      }
      if (right - left > 3) edges.push({ left, right, y });
    }
    if (edges.length < rows) throw new Error('Pack outline is unavailable.');
    const top = edges[0].y,
      bottom = edges[edges.length - 1].y;
    const left = Math.min(...edges.map((row) => row.left)),
      right = Math.max(...edges.map((row) => row.right));
    return {
      edges,
      top,
      bottom,
      left,
      right,
      width: sample.width,
      height: sample.height,
    };
  }

  function buildMesh(front, back) {
    const vertices = [],
      triangles = [],
      groups = [];
    const halfWidth = (front.right - front.left) / (front.bottom - front.top);
    function vertex(x, y, z, u, v) {
      vertices.push({ x, y, z, u, v, nx: 0, ny: 0, nz: 0 });
      return vertices.length - 1;
    }
    function triangle(a, b, c) {
      const p = vertices[a],
        q = vertices[b],
        r = vertices[c];
      const ax = q.x - p.x,
        ay = q.y - p.y,
        az = q.z - p.z;
      const bx = r.x - p.x,
        by = r.y - p.y,
        bz = r.z - p.z;
      const nx = ay * bz - az * by,
        ny = az * bx - ax * bz,
        nz = ax * by - ay * bx;
      for (const point of [p, q, r]) {
        point.nx += nx;
        point.ny += ny;
        point.nz += nz;
      }
      triangles.push(a, b, c);
    }
    function face(profile, direction) {
      const start = vertices.length,
        offset = triangles.length;
      for (let row = 0; row <= rows; row++) {
        // Extra sampling near the rounded top corners and curved, crimped base.
        const t = 0.5 - 0.5 * Math.cos((Math.PI * row) / rows);
        const edge = profile.edges[Math.round(t * (profile.edges.length - 1))];
        const seam = smooth(0.09, 0.22, t) * (1 - smooth(0.88, 1.04, t));
        const zipper = 0.015 * Math.exp(-Math.pow((t - 0.105) / 0.012, 2));
        for (let col = 0; col <= columns; col++) {
          const u = col / columns,
            across = u * 2 - 1,
            a = Math.abs(across);
          const pixelX =
            edge.left + (edge.right - edge.left) * (direction > 0 ? u : 1 - u);
          const x =
            direction *
            (((pixelX - profile.left) / (profile.right - profile.left)) * 2 -
              1) *
            halfWidth;
          const y =
            1 - (2 * (edge.y - profile.top)) / (profile.bottom - profile.top);
          const shoulder = smooth(0.012, 0.22, 1 - a);
          const crown = 0.065 + 0.118 * Math.pow(Math.max(0, 1 - a * a), 0.65);
          // A broad belly tapers into a heat-sealed fin. A shallow crimp runs
          // alongside each fin and closes over the flat zipper strip at the top.
          const crease = 0.013 * Math.exp(-Math.pow((a - 0.82) / 0.058, 2));
          const depth =
            0.006 + zipper * shoulder + seam * shoulder * (crown - crease);
          vertex(
            x,
            y,
            direction * depth,
            (pixelX + 0.5) / profile.width,
            (edge.y + 0.5) / profile.height,
          );
        }
      }
      for (let row = 0; row < rows; row++)
        for (let col = 0; col < columns; col++) {
          const a = start + row * (columns + 1) + col,
            b = a + 1,
            c = a + columns + 1,
            d = c + 1;
          if (direction > 0) {
            triangle(a, c, b);
            triangle(b, c, d);
          } else {
            triangle(a, b, c);
            triangle(b, d, c);
          }
        }
      groups.push({ offset, count: triangles.length - offset });
      return start;
    }
    const frontStart = face(front, 1),
      backStart = face(back, -1);
    const perimeter = [];
    for (let x = 0; x < columns; x++) perimeter.push(x);
    for (let y = 0; y < rows; y++) perimeter.push(y * (columns + 1) + columns);
    for (let x = columns; x > 0; x--) perimeter.push(rows * (columns + 1) + x);
    for (let y = rows; y > 0; y--) perimeter.push(y * (columns + 1));
    const offset = triangles.length,
      rim = vertices.length;
    for (const index of perimeter) {
      for (const start of [frontStart, backStart]) {
        const { x, y, z } = vertices[start + index];
        vertex(x, y, z, 0, 0);
      }
    }
    for (let i = 0; i < perimeter.length; i++) {
      const a = rim + i * 2,
        b = rim + ((i + 1) % perimeter.length) * 2;
      triangle(a, b, b + 1);
      triangle(a, b + 1, a + 1);
    }
    groups.push({ offset, count: triangles.length - offset });
    const buffer = [];
    for (const p of vertices) {
      const length = Math.hypot(p.nx, p.ny, p.nz) || 1;
      buffer.push(
        p.x,
        p.y,
        p.z,
        p.nx / length,
        p.ny / length,
        p.nz / length,
        p.u,
        p.v,
      );
    }
    return {
      vertices: new Float32Array(buffer),
      indices: new Uint16Array(triangles),
      groups,
      halfWidth,
    };
  }

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    const error = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(error);
  }

  // A successful first draw marks canvas[data-ready="true"]. A context loss
  // clears that flag and dispatches pouchlost so the HTML photograph takes over.
  window.createTraynPouch = async function createTraynPouch(
    canvas,
    frontImage,
  ) {
    let gl;
    try {
      gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: true,
        depth: true,
      });
    } catch {
      return null;
    }
    if (!gl) return null;
    let alive = true;
    const cleanup = [];
    function dispose() {
      if (!alive) return;
      alive = false;
      delete canvas.dataset.ready;
      canvas.removeEventListener('webglcontextlost', lost);
      for (const release of cleanup.reverse()) release();
    }
    function lost(event) {
      event.preventDefault();
      dispose();
      canvas.dispatchEvent(new Event('pouchlost'));
    }
    canvas.addEventListener('webglcontextlost', lost);
    try {
      const rearImage = new Image();
      rearImage.src = canvas.dataset.backSrc || backURL;
      await Promise.all([frontImage.decode(), rearImage.decode()]);
      if (!alive || gl.isContextLost()) return null;
      const mesh = buildMesh(measure(frontImage), measure(rearImage));
      const program = gl.createProgram();
      cleanup.push(() => gl.deleteProgram(program));
      for (const [type, source] of [
        [gl.VERTEX_SHADER, vertexSource],
        [gl.FRAGMENT_SHADER, fragmentSource],
      ]) {
        const shader = compile(gl, type, source);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS))
        throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      for (const [target, data] of [
        [gl.ARRAY_BUFFER, mesh.vertices],
        [gl.ELEMENT_ARRAY_BUFFER, mesh.indices],
      ]) {
        const buf = gl.createBuffer();
        cleanup.push(() => gl.deleteBuffer(buf));
        gl.bindBuffer(target, buf);
        gl.bufferData(target, data, gl.STATIC_DRAW);
      }
      for (const [name, size, offset] of [
        ['position', 3, 0],
        ['normal', 3, 3],
        ['uv', 2, 6],
      ]) {
        const loc = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 32, offset * 4);
      }
      const locations = Object.fromEntries(
        ['angles', 'framing', 'turn', 'sideWall', 'artwork'].map((name) => [
          name,
          gl.getUniformLocation(program, name),
        ]),
      );
      const maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      const supportedSize = (dimension) =>
        Math.min(maxTextureSize, 2 ** Math.ceil(Math.log2(dimension)));
      const textures = [frontImage, rearImage].map((image) => {
        // Mip levels keep the photographed fine print stable during a turn.
        // WebGL 1 requires power-of-two dimensions for a complete mip chain.
        const mipSource = document.createElement('canvas');
        mipSource.width = supportedSize(image.naturalWidth);
        mipSource.height = supportedSize(image.naturalHeight);
        const ctx = mipSource.getContext('2d');
        ctx.drawImage(image, 0, 0, mipSource.width, mipSource.height);
        const tex = gl.createTexture();
        cleanup.push(() => gl.deleteTexture(tex));
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texParameteri(
          gl.TEXTURE_2D,
          gl.TEXTURE_MIN_FILTER,
          gl.LINEAR_MIPMAP_LINEAR,
        );
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          mipSource,
        );
        gl.generateMipmap(gl.TEXTURE_2D);
        return tex;
      });
      gl.clearColor(0, 0, 0, 0);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.CULL_FACE);
      gl.uniform1i(locations.artwork, 0);
      if (gl.getError() !== gl.NO_ERROR)
        throw new Error('Unable to prepare pouch geometry or label textures.');
      function render({ yaw = 0, pitch = 0, roll = 0 } = {}) {
        if (!alive || gl.isContextLost()) return false;
        const widthCSS =
          canvas.clientWidth || canvas.parentElement.clientWidth || 320;
        const heightCSS = canvas.clientHeight || widthCSS / mesh.halfWidth;
        const density = Math.min(
          window.devicePixelRatio || 1,
          2,
          1536 / Math.max(widthCSS, heightCSS),
        );
        const w = Math.max(1, Math.round(widthCSS * density)),
          h = Math.max(1, Math.round(heightCSS * density));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const radians = Math.PI / 180;
        gl.uniform3f(
          locations.angles,
          pitch * radians,
          yaw * radians,
          roll * radians,
        );
        const aspect = w / h;
        const nominalFit = 0.86 * Math.min(1, aspect / mesh.halfWidth);
        const cy = Math.cos(yaw * radians),
          sy = Math.sin(yaw * radians);
        const cp = Math.cos(pitch * radians),
          sp = Math.sin(pitch * radians);
        const cr = Math.cos(roll * radians),
          sr = Math.sin(roll * radians);
        // Keep steep roll/pitch combinations clear of the canvas edges without
        // enlarging the model when its thin side naturally comes into view.
        const depth = 0.21;
        const extentX =
          Math.abs(cr * cy - sr * sp * sy) * mesh.halfWidth +
          Math.abs(sr * cp) +
          Math.abs(cr * sy + sr * sp * cy) * depth;
        const extentY =
          Math.abs(sr * cy + cr * sp * sy) * mesh.halfWidth +
          Math.abs(cr * cp) +
          Math.abs(sr * sy - cr * sp * cy) * depth;
        const fit = Math.min(
          nominalFit,
          (0.97 * aspect) / extentX,
          0.97 / extentY,
        );
        gl.uniform2f(locations.framing, (fit * h) / w, fit);
        gl.uniform1f(
          locations.turn,
          1 - Math.abs(Math.cos(yaw * radians) * Math.cos(pitch * radians)),
        );
        mesh.groups.forEach((group, index) => {
          gl.uniform1f(locations.sideWall, index === 2 ? 1 : 0);
          gl.bindTexture(gl.TEXTURE_2D, textures[index === 1 ? 1 : 0]);
          gl.drawElements(
            gl.TRIANGLES,
            group.count,
            gl.UNSIGNED_SHORT,
            group.offset * 2,
          );
        });
        return true;
      }
      if (!render() || gl.getError() !== gl.NO_ERROR) {
        dispose();
        return null;
      }
      canvas.dataset.ready = 'true';
      return { render, dispose };
    } catch {
      dispose();
      return null;
    }
  };
})();
