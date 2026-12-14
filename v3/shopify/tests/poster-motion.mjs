import assert from 'node:assert/strict';

// The clipped poster, not the viewport, sets the usable space for both words.
export async function readPosterWords(page) {
  const words = await page.locator('.mindset-poster').evaluate(poster => {
    const { left, right } = poster.getBoundingClientRect();
    const header = document.querySelector('.study-header').offsetHeight;
    return [...poster.querySelectorAll('.mindset-word')].map(el => {
      const rect = el.getBoundingClientRect();
      return {
        word: el.textContent, clearance: Math.min(rect.left - left, right - rect.right),
        x: new DOMMatrix(getComputedStyle(el).transform).m41,
        top: rect.top, bottom: rect.bottom, header, progress: Number(el.dataset.motionProgress),
      };
    });
  });
  assert.equal(words.length, 2);
  for (const word of words) assert.ok(word.clearance >= 0, JSON.stringify(word));
  return words;
}

export function assertPosterTravel([start, middle, end]) {
  assert.ok(start[0] < middle[0] && middle[0] < end[0] && end[0] - start[0] > 16);
  assert.ok(start[1] > middle[1] && middle[1] > end[1] && start[1] - end[1] > 16);
}
