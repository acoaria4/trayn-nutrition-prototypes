import test from 'node:test';
import assert from 'node:assert/strict';
import { journeyState, layoutStream, sampleStream } from '../src/journey-motion.js';
import { buildFireEmitters } from '../src/fire-emission.js';

const overlaps = (fire, rect) => fire.x + fire.width > rect[0] && fire.x - fire.width < rect[2] && fire.y > rect[1] && fire.y - fire.height < rect[3];

test('upward fire billboards clear both reading compositions during a section handoff', () => {
  const rects = [[663.88,100.8,1194.99,115.2],[663.88,133.2,1194.99,280.13],[663.88,307.12,1194.99,354.73],[663.88,366.72,785.31,402.63],[682.84,129.59,998.98,143.99],[682.84,161.99,998.98,343.61],[682.84,366.61,998.98,480.58],[682.84,501.58,998.98,518.57],[1024.28,201.59,1213.95,297.09],[1024.28,297.09,1213.95,392.59],[1024.28,411.58,1213.95,447.57],[1024.28,465.57,1142.64,501.48]];
  const boxes = rects.map(rect => ({rect, weight:1}));
  for (const p of [.351,.3707,.395,.405,.44,.55,.85]) {
    const state = layoutStream(journeyState(p,1265,720), boxes,647);
    const fires = buildFireEmitters(state,1265,720,boxes,647);
    assert.ok(fires.length > 5);
    for (const fire of fires) {
      assert.ok(fire.y <= 644 && fire.y - fire.height >= 78 - 1e-8);
      for (const rect of rects) assert.equal(overlaps(fire,rect),false,`Billboard overlaps copy at ${p}`);
    }
  }
});

test('roomy compositions retain tall unequal flame clusters and an exact seam anchor', () => {
  const state = journeyState(.55,1280,720), fires = buildFireEmitters(state,1280,720);
  const source = sampleStream(state,0);
  assert.equal(fires[0].x,source.x);
  assert.equal(fires[0].y,source.y);
  assert.equal(fires[0].u,source.u);
  assert.ok(fires.some(fire => fire.height >= 140),'Open space should produce tall buoyant flames, not a thin strip.');
  assert.ok(fires.some(fire => fire.width >= 35),'Cluster plumes should overlap into a cohesive mass instead of tiny stamps.');
  assert.ok(new Set(fires.map(fire => Math.round(fire.height))).size > 6);
  assert.ok(fires.length <= 28);
  assert.deepEqual(buildFireEmitters(state,1280,720),fires);
});

test('phone emitters stay finite, bounded and clear a crowded facts column', () => {
  const boxes = [{rect:[195,425,347,657],weight:1},{rect:[29,104,346,384],weight:1}];
  const state = layoutStream(journeyState(.55,390,845),boxes,786);
  const fires = buildFireEmitters(state,390,845,boxes,786);
  assert.ok(fires.length > 3 && fires.length <= 18);
  const source = sampleStream(state,0);
  assert.equal(fires[0].x,source.x);
  assert.equal(fires[0].y,source.y);
  for (const fire of fires) {
    assert.ok(Object.values(fire).every(Number.isFinite));
    assert.ok(fire.width >= 3.5 && fire.height >= 12);
    assert.ok(fire.x - fire.width >= 3 && fire.x + fire.width <= 387);
    assert.ok(fire.y - fire.height >= 78 && fire.y <= 783);
    for (const box of boxes) assert.equal(overlaps(fire,box.rect),false);
  }
});

test('invisible or fully blocked fire creates no invalid fallback geometry', () => {
  const state = journeyState(.55,1280,720);
  assert.deepEqual(buildFireEmitters({...state,reach:0},1280,720),[]);
  assert.deepEqual(buildFireEmitters({...state,fireOpacity:0},1280,720),[]);
  assert.deepEqual(buildFireEmitters(state,1280,720,[{rect:[0,0,1280,720],weight:1}]),[]);
});
