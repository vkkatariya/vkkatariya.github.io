import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadInlineScript } from './_loader.mjs';

describe('GridAlternation (Candidate 4)', () => {
  const { GridAlternation } = loadInlineScript('vk-core');

  it('produces a true checkerboard for 2-column and 3-column layouts within 4px tolerance', () => {
    // 2 columns x 3 rows (e.g., .pi index or narrow .plat wrap)
    const twoCol = [
      { left: 0, top: 0 }, { left: 200, top: 2 },
      { left: 3, top: 150 }, { left: 199, top: 151 },
      { left: 0, top: 300 }, { left: 200, top: 300 },
    ];
    assert.deepEqual(GridAlternation.solveCheckerboard(twoCol), [false, true, true, false, false, true]);

    // 3 columns x 1 row (e.g., desktop .plat)
    const threeCol = [{ left: 0, top: 0 }, { left: 200, top: 0 }, { left: 400, top: 0 }];
    assert.deepEqual(GridAlternation.solveCheckerboard(threeCol), [false, true, false]);
  });

  it('handles 1-column layouts, empty arrays, and singletons safely', () => {
    assert.deepEqual(GridAlternation.solveCheckerboard([]), []);
    assert.deepEqual(GridAlternation.solveCheckerboard([{ left: 0, top: 0 }]), [false]);
    assert.deepEqual(
      GridAlternation.solveCheckerboard([{ left: 0, top: 0 }, { left: 0, top: 100 }, { left: 0, top: 200 }]),
      [false, true, false],
    );
  });

  it('keeps big and barless home tiles exempt while alternating small tiles', () => {
    const items = [
      { big: true, barless: false },
      { big: false, barless: false },
      { big: false, barless: false },
      { big: false, barless: true },
      { big: false, barless: false },
    ];
    assert.deepEqual(GridAlternation.solveHomeBars(items), [false, false, true, false, false]);
  });
});
