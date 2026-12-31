import { levelStroke, looseOutline } from '@/components/ink/inkShapes';

const numbers = (path: string) => (path.match(/-?\d+(\.\d+)?/g) ?? []).map(Number);

describe('hand-drawn shapes', () => {
  it.each([
    [340, 54],
    [44, 44],
    [120, 600],
    [6, 2],
  ])('keeps a %d by %d outline finite and close to its box', (width, height) => {
    const values = numbers(looseOutline(width, height, { seed: 2, wobble: 3, corner: 22 }));
    expect(values.length).toBeGreaterThan(20);
    values.forEach((value, index) => {
      expect(Number.isFinite(value)).toBe(true);
      expect(value).toBeGreaterThan(-6);
      expect(value).toBeLessThan((index % 2 === 0 ? width : height) + 6);
    });
  });

  it('keeps an inset layer inside the first one on a wide shape', () => {
    const options = { seed: 5, wobble: 7, corner: 45, bend: 44 };
    const outer = numbers(looseOutline(360, 90, options));
    const inner = numbers(looseOutline(360, 90, { ...options, inset: 5 }));
    expect(inner).toHaveLength(outer.length);
    const gap = (pick: (...values: number[]) => number, axis: number) =>
      pick(...inner.filter((_, index) => index % 2 === axis)) - pick(...outer.filter((_, index) => index % 2 === axis));
    [0, 1].forEach((axis) => {
      expect(gap(Math.min, axis)).toBeGreaterThan(0);
      expect(gap(Math.min, axis)).toBeLessThan(10);
      expect(gap(Math.max, axis)).toBeLessThan(0);
      expect(gap(Math.max, axis)).toBeGreaterThan(-10);
    });
  });

  it('draws the same shape every time', () => {
    const draw = () => looseOutline(200, 80, { seed: 7, wobble: 4, corner: 30 });
    expect(draw()).toBe(draw());
    expect(levelStroke(0, 200, 10, 2, 1)).toBe(levelStroke(0, 200, 10, 2, 1));
  });
});
