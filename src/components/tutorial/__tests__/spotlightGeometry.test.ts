import {
  NEST_ANCHOR,
  NEST_TUTORIAL_STEPS,
  NEST_TUTORIAL_STEP_COUNT,
  TUTORIAL_TARGET_IDS,
  tutorialActionAvailable,
  tutorialStartDelay,
} from '@/constants/tutorial';

import { placeTutorialCard, sameTutorialRect, spotlightChrome, spotlightHole } from '../spotlightGeometry';

describe('nest tutorial geometry', () => {
  it('starts with hands-on care and ends on the actual Peek button', () => {
    expect(NEST_TUTORIAL_STEP_COUNT).toBe(8);
    expect(NEST_TUTORIAL_STEPS.map((step) => step.target)).toEqual([
      'egg',
      'egg',
      'warm_control',
      'mist_control',
      'almanac_weather',
      'almanac_hearts',
      null,
      'peek',
    ]);
  });

  it('keeps actions above the bottom bar when translated text grows', () => {
    const card = placeTutorialCard({
      hole: { x: 110, y: 180, width: 100, height: 170 },
      screenWidth: 320, screenHeight: 568, cardHeight: 220,
      insetTop: 20, insetBottom: 88, insetLeft: 0, insetRight: 0,
    });
    expect(card.top).toBeGreaterThanOrEqual(28);
    expect(card.top + 220).toBeLessThanOrEqual(568 - 88);
    expect(card.showCaret).toBe(false);
  });

  it('makes the player try the egg, the brood dial, and the mister by hand', () => {
    expect(NEST_TUTORIAL_STEPS.filter((step) => step.waitFor).map((step) => [step.id, step.waitFor])).toEqual([
      ['hello', 'egg_taps'],
      ['species', 'egg_turn'],
      ['warmth', 'brood'],
      ['moisture', 'mist'],
    ]);
  });

  it('pads the measured page rect and uses a stadium around the egg', () => {
    const anchor = { x: 10, y: 12, width: 100, height: 140, pageX: 30, pageY: 80 };
    const hole = spotlightHole(anchor, 0, 0, 'egg');
    expect(hole.x).toBe(12);
    expect(hole.y).toBe(62);
    expect(hole.width).toBe(136);
    expect(hole.height).toBe(176);
    expect(hole.radius).toBe(68);

    const shifted = spotlightHole(anchor, 5, 7, 'telemetry_heart');
    expect(shifted.x).toBe(13);
    expect(shifted.y).toBe(61);
    expect(shifted.radius).toBe(16);
  });

  it('ignores sub-pixel measure noise', () => {
    const base = { x: 1, y: 2, width: 40, height: 20, pageX: 8, pageY: 9 };
    expect(sameTutorialRect(base, { ...base, pageX: 8.4 })).toBe(true);
    expect(sameTutorialRect(base, { ...base, pageY: 11 })).toBe(false);
  });

  it('places the card below a high target and above a target near the bottom', () => {
    const screen = {
      screenWidth: 390,
      screenHeight: 844,
      cardHeight: 240,
      insetTop: 47,
      insetBottom: 34,
      insetLeft: 0,
      insetRight: 0,
    };
    const below = placeTutorialCard({
      ...screen,
      hole: { x: 40, y: 160, width: 200, height: 260 },
    });
    expect(below.placement).toBe('below');
    expect(below.top).toBeGreaterThanOrEqual(160 + 260);
    expect(below.left).toBeGreaterThanOrEqual(20);
    expect(below.left + below.width).toBeLessThanOrEqual(370);

    const above = placeTutorialCard({
      ...screen,
      hole: { x: 80, y: 700, width: 72, height: 90 },
    });
    expect(above.placement).toBe('above');
    expect(above.top + screen.cardHeight).toBeLessThanOrEqual(700);
    expect(above.showCaret).toBe(true);
  });

  it('keeps a tall card off the spotlight instead of clamping it back over the hole', () => {
    const hole = { x: 40, y: 140, width: 200, height: 200 };
    const cardHeight = 400;
    const placed = placeTutorialCard({
      hole,
      screenWidth: 390,
      screenHeight: 844,
      cardHeight,
      insetTop: 47,
      insetBottom: 100,
      insetLeft: 0,
      insetRight: 0,
    });
    const cardBottom = placed.top + cardHeight;
    const holeBottom = hole.y + hole.height;
    const coversHole = placed.top < holeBottom && cardBottom > hole.y && placed.left < hole.x + hole.width;
    expect(coversHole).toBe(false);
  });

  it('keeps a wide-screen card within the editorial measure and centers it', () => {
    const placed = placeTutorialCard({
      hole: null,
      screenWidth: 900,
      screenHeight: 800,
      cardHeight: 220,
      insetTop: 0,
      insetBottom: 0,
      insetLeft: 0,
      insetRight: 0,
    });
    expect(placed.width).toBe(420);
    expect(placed.left).toBe(240);
    expect(placed.showCaret).toBe(false);
    expect(placed.top).toBeGreaterThanOrEqual(8);
  });

  it('uses a shorter delay once the nest entrance has settled', () => {
    expect(tutorialStartDelay(false, false)).toBeGreaterThan(tutorialStartDelay(true, false));
    expect(tutorialStartDelay(false, true)).toBe(tutorialStartDelay(true, true));
  });

  it('spotlights only the anchors the nest HUD still mounts', () => {
    expect(new Set(Object.values(NEST_ANCHOR))).toEqual(new Set(TUTORIAL_TARGET_IDS));
    for (const step of NEST_TUTORIAL_STEPS) {
      if (step.target != null) {
        expect(TUTORIAL_TARGET_IDS).toContain(step.target);
      }
    }
  });

  it('leaves the nest uncovered when an anchor never measures', () => {
    expect(
      spotlightChrome({ hasTarget: true, holeReady: false, measureFailed: false, waitingOnAction: true })
    ).toEqual({
      showVeil: false,
      passThroughHole: false,
      blockScreen: false,
      releaseWait: false,
    });
    expect(
      spotlightChrome({ hasTarget: true, holeReady: false, measureFailed: true, waitingOnAction: true })
    ).toEqual({
      showVeil: false,
      passThroughHole: false,
      blockScreen: false,
      releaseWait: true,
    });
    expect(
      spotlightChrome({ hasTarget: true, holeReady: false, measureFailed: true, waitingOnAction: false })
    ).toMatchObject({ showVeil: false, blockScreen: false, releaseWait: false });
  });

  it('keeps a measured hole, and still blocks a centered finale', () => {
    expect(
      spotlightChrome({ hasTarget: true, holeReady: true, measureFailed: false, waitingOnAction: true })
    ).toEqual({
      showVeil: true,
      passThroughHole: true,
      blockScreen: false,
      releaseWait: false,
    });
    expect(
      spotlightChrome({ hasTarget: false, holeReady: false, measureFailed: false, waitingOnAction: false })
    ).toMatchObject({ showVeil: true, blockScreen: true, releaseWait: false });
  });

  it('does not wait on mist for a dry nest', () => {
    expect(tutorialActionAvailable('mist', { canMist: false, canTurn: false })).toBe(false);
    expect(tutorialActionAvailable('mist', { canMist: true, canTurn: true })).toBe(true);
    expect(tutorialActionAvailable('brood', { canMist: false, canTurn: false })).toBe(true);
    expect(tutorialActionAvailable('egg_turn', { canMist: true, canTurn: false })).toBe(false);
    expect(tutorialActionAvailable('egg_turn', { canMist: true, canTurn: true })).toBe(true);
    expect(tutorialActionAvailable('egg_taps', { canMist: false, canTurn: false })).toBe(true);
  });
});
