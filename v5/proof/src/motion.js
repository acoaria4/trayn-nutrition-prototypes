export const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, value) => { const t = clamp((value - a) / (b - a)); return t * t * (3 - 2 * t); };
// Full approved image, including its transparent margins. The root starts under the pouch.
export const SEAM = Object.freeze({ x: 0.864, y: 0.819, tangent: 35 * Math.PI / 180 });

export function transformPoint(point, pack) {
  const x = (point.x - 0.5) * pack.width;
  const y = (point.y - 0.5) * pack.height;
  return { x: pack.x + x * Math.cos(pack.angle) - y * Math.sin(pack.angle), y: pack.y + x * Math.sin(pack.angle) + y * Math.cos(pack.angle) };
}

export function sampleCurve(points, t) {
  const scaled = clamp(t) * (points.length - 1);
  const i = Math.min(points.length - 2, Math.floor(scaled));
  const f = scaled - i;
  const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
  const sample = key => 0.5 * ((2 * p1[key]) + (-p0[key] + p2[key]) * f + (2*p0[key] - 5*p1[key] + 4*p2[key] - p3[key]) * f*f + (-p0[key] + 3*p1[key] - 3*p2[key] + p3[key]) * f*f*f);
  return { x: sample('x'), y: sample('y') };
}

export function motionState(progress, width, height) {
  const p = clamp(progress), phone = width < 700;
  const move = smooth(0.05, 0.82, p);
  const packHeight = phone ? Math.min(height * 0.48, width * 0.95) : Math.min(height * 0.80, width * 0.56, 850);
  const pack = {
    width: packHeight / 1.5 * lerp(1, phone ? 0.87 : 0.88, move),
    height: packHeight * lerp(1, phone ? 0.87 : 0.88, move),
    x: width * lerp(phone ? 0.47 : 0.345, phone ? 0.31 : 0.245, move),
    y: height * lerp(phone ? 0.63 : 0.515, phone ? 0.66 : 0.515, move),
    angle: lerp(-6, -3, move) * Math.PI / 180,
  };
  const origin = transformPoint(SEAM, pack);
  const tangent = SEAM.tangent + pack.angle;
  const lead = pack.width * 0.19;
  const bend = smooth(0.12, 0.72, p);
  const points = phone ? [origin,
    {x:origin.x + Math.cos(tangent)*lead, y:origin.y + Math.sin(tangent)*lead},
    {x:width*0.70,y:height*lerp(0.91,0.87,bend)},
    {x:width*1.04,y:height*0.66}, {x:width*0.92,y:height*0.45},
    {x:width*0.64,y:height*0.43}, {x:width*0.68,y:height*0.57},
  ] : [origin,
    {x:origin.x + Math.cos(tangent)*lead, y:origin.y + Math.sin(tangent)*lead},
    {x:width*0.61,y:height*lerp(0.88,0.83,bend)},
    {x:width*0.91,y:height*0.66}, {x:width*0.94,y:height*0.43},
    {x:width*0.80,y:height*0.39}, {x:width*0.73,y:height*0.55},
  ];
  const reach = smooth(0.015, 0.77, p);
  const tip = sampleCurve(points, reach);
  // An opaque red field grows from the travelling flame, never an ivory/red crossfade.
  const reveal = smooth(0.28, 0.90, p);
  const radius = reveal * Math.hypot(width, height) * 1.14;
  return { p, phone, pack, origin, tangent, points, reach, tip, radius,
    openingOpacity:1-smooth(0.50,0.67,p),
    flavourOpacity:1,
    fireOpacity:smooth(0.015,0.055,p),
    fireWidth:lerp(phone ? 60 : 112, phone ? 40 : 78, smooth(0.68,1,p)) * lerp(.18,1,smooth(.12,.70,reach)),
    phase:p*13.5,
  };
}

export function buildStrip(state, rows = 200, columns = 16, target) {
  const vertices = target?.length === rows*columns*24 ? target : new Float32Array(rows*columns*24);
  const cache = new Float64Array((rows+1)*7);
  // Curve and derivative evaluation belongs to a row, not each of its 6*columns vertices.
  for(let i=0;i<=rows;i++) {
    const u = i / rows * Math.max(0.00001, state.reach);
    const point = sampleCurve(state.points, u);
    const before = sampleCurve(state.points, Math.max(0,u-0.001)), after = sampleCurve(state.points,Math.min(1,u+0.001));
    const dx = after.x-before.x, dy=after.y-before.y, length=Math.hypot(dx,dy)||1;
    const taper = Math.pow(Math.sin(Math.PI * clamp(u / Math.max(state.reach,0.00001))),0.55);
    const root = Math.exp(-u*18) * state.pack.width*0.017;
    const width = root + state.fireWidth * taper * smooth(0,0.12,u);
    const curl = Math.sin(u*23-state.phase*0.36)*Math.sin(u*Math.PI)*width*0.12;
    const k=i*7;
    cache[k]=point.x;cache[k+1]=point.y;cache[k+2]=-dy/length;cache[k+3]=dx/length;cache[k+4]=width;cache[k+5]=curl;cache[k+6]=u;
  }
  let offset=0;
  function emit(i,j){const k=i*7,v=j/columns*2-1,d=v*cache[k+4]+cache[k+5];vertices[offset++]=cache[k]+cache[k+2]*d;vertices[offset++]=cache[k+1]+cache[k+3]*d;vertices[offset++]=cache[k+6];vertices[offset++]=v;}
  for(let i=0;i<rows;i++) for(let j=0;j<columns;j++) {
    emit(i,j);emit(i+1,j);emit(i,j+1);emit(i,j+1);emit(i+1,j);emit(i+1,j+1);
  }
  return vertices;
}
