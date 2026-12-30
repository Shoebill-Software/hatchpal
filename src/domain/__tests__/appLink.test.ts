import { pathFromAppLink } from '../appLink';

describe('pathFromAppLink', () => {
  it.each([
    ['hatchpal://cradle/pet-1', '/cradle/pet-1'],
    ['hatchpal:///adopt?adding=1', '/adopt?adding=1'],
    ['HatchPal://journal', '/journal'],
  ])('reads the route from %s', (url, path) => {
    expect(pathFromAppLink(url)).toBe(path);
  });

  it.each([null, undefined, '', 'hatchpal://', 'hatchpal:///', 'hatchpal://?a=1', 'https://example.com/adopt', 'exp+hatchpal://x'])(
    'ignores %s',
    (url) => {
      expect(pathFromAppLink(url)).toBeNull();
    }
  );
});
