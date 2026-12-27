import {
  SPOTLIGHT_PADDING,
  TUTORIAL_CARD_GAP,
  TUTORIAL_CARD_MARGIN,
  TUTORIAL_CARD_MAX_WIDTH,
  type TutorialTargetId,
} from '@/constants/tutorial';

/** How a coach mark treats the nest for one step. */
export type SpotlightChrome = {
  /** Draw the dimming veil. False leaves the nest fully visible. */
  showVeil: boolean;
  /** Eat touches outside the hole so only the highlighted control works. */
  passThroughHole: boolean;
  /** Eat every touch except the coach card. */
  blockScreen: boolean;
  /** Stop waiting on an action so Next is available. */
  releaseWait: boolean;
};

/** Layout captured from `measureInWindow`, in window coordinates. */
export type TutorialRect = {
  x: number;
  y: number;
  width: number;
  height: number;
  pageX: number;
  pageY: number;
};

export type SpotlightHole = {
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
};

export type CardPlacement = {
  top: number;
  left: number;
  width: number;
  placement: 'above' | 'below';
  caretLeft: number;
  showCaret: boolean;
};

const MEASURE_EPSILON = 0.5;
const CARET_WIDTH = 16;

export function sameTutorialRect(a: TutorialRect, b: TutorialRect): boolean {
  return (
    Math.abs(a.x - b.x) < MEASURE_EPSILON &&
    Math.abs(a.y - b.y) < MEASURE_EPSILON &&
    Math.abs(a.width - b.width) < MEASURE_EPSILON &&
    Math.abs(a.height - b.height) < MEASURE_EPSILON &&
    Math.abs(a.pageX - b.pageX) < MEASURE_EPSILON &&
    Math.abs(a.pageY - b.pageY) < MEASURE_EPSILON
  );
}

export function holeRadius(target: TutorialTargetId, width: number, height: number): number {
  if (target === 'telemetry_heart' || target === 'peek') {
    return 16;
  }
  const stadium = Math.min(width, height) / 2;
  if (!Number.isFinite(stadium) || stadium <= 0) {
    return 16;
  }
  return stadium;
}

/** Hole in overlay-local coordinates, padded so the rim does not clip the control. */
export function spotlightHole(
  anchor: TutorialRect,
  originX: number,
  originY: number,
  target: TutorialTargetId
): SpotlightHole {
  const padding = SPOTLIGHT_PADDING[target];
  const width = Math.max(0, anchor.width + padding * 2);
  const height = Math.max(0, anchor.height + padding * 2);
  return {
    x: anchor.pageX - originX - padding,
    y: anchor.pageY - originY - padding,
    width,
    height,
    radius: holeRadius(target, width, height),
  };
}

export function placeTutorialCard(input: {
  hole: { x: number; y: number; width: number; height: number } | null;
  screenWidth: number;
  screenHeight: number;
  cardHeight: number;
  insetTop: number;
  insetBottom: number;
  insetLeft: number;
  insetRight: number;
}): CardPlacement {
  const minLeft = Math.max(TUTORIAL_CARD_MARGIN, input.insetLeft + 12);
  const rightInset = Math.max(TUTORIAL_CARD_MARGIN, input.insetRight + 12);
  const available = Math.max(0, input.screenWidth - minLeft - rightInset);
  const width = Math.min(TUTORIAL_CARD_MAX_WIDTH, available);
  const left = minLeft + Math.max(0, (available - width) / 2);

  const minTop = input.insetTop + 8;
  const maxBottom = input.screenHeight - input.insetBottom - 8;
  const cardHeight = Math.max(0, input.cardHeight);
  const maxTop = Math.max(minTop, maxBottom - cardHeight);

  if (!input.hole || input.hole.width < 1 || input.hole.height < 1) {
    const centered = minTop + Math.max(0, (maxBottom - minTop - cardHeight) / 2);
    return {
      top: clamp(centered, minTop, maxTop),
      left,
      width,
      placement: 'below',
      caretLeft: clamp(width / 2 - CARET_WIDTH / 2, 16, Math.max(16, width - CARET_WIDTH - 16)),
      showCaret: false,
    };
  }

  const hole = input.hole;
  const holeBottom = hole.y + hole.height;
  const spaceAbove = hole.y - minTop;
  const spaceBelow = maxBottom - holeBottom;
  const needed = cardHeight + TUTORIAL_CARD_GAP;
  const belowTop = holeBottom + TUTORIAL_CARD_GAP;
  const aboveTop = hole.y - TUTORIAL_CARD_GAP - cardHeight;
  const belowClears = belowTop >= minTop && belowTop <= maxTop;
  const aboveClears = aboveTop >= minTop && aboveTop <= maxTop;
  const preferBelow = spaceBelow >= needed && spaceBelow >= spaceAbove;

  let placement: 'above' | 'below';
  let top: number;
  if (preferBelow && belowClears) {
    placement = 'below';
    top = belowTop;
  } else if (aboveClears) {
    placement = 'above';
    top = aboveTop;
  } else if (belowClears) {
    placement = 'below';
    top = belowTop;
  } else if (spaceAbove >= spaceBelow) {
    // Keep actions reachable on small screens; allow overlap at the edge of
    // the spotlight instead of sliding buttons underneath the system UI.
    placement = 'above';
    top = aboveTop;
  } else {
    placement = 'below';
    top = belowTop;
  }

  const holeCenter = hole.x + hole.width / 2;
  const rawCaret = holeCenter - left - CARET_WIDTH / 2;

  return {
    top: clamp(top, minTop, Math.max(minTop, input.screenHeight - input.insetBottom - cardHeight)),
    left,
    width,
    placement,
    caretLeft: clamp(rawCaret, 16, Math.max(16, width - CARET_WIDTH - 16)),
    showCaret: top >= minTop && top <= maxTop,
  };
}

/**
 * A missing anchor must not cover the nest. Until the grace expires the card
 * can show, but the veil and the touch blockers stay down. After that, Next
 * replaces a wait the player cannot complete.
 */
export function spotlightChrome(input: {
  hasTarget: boolean;
  holeReady: boolean;
  measureFailed: boolean;
  waitingOnAction: boolean;
}): SpotlightChrome {
  if (input.measureFailed || (input.hasTarget && !input.holeReady)) {
    return {
      showVeil: false,
      passThroughHole: false,
      blockScreen: false,
      releaseWait: input.measureFailed && input.waitingOnAction,
    };
  }
  if (input.waitingOnAction) {
    return {
      showVeil: true,
      passThroughHole: input.holeReady,
      blockScreen: false,
      releaseWait: false,
    };
  }
  return {
    showVeil: true,
    passThroughHole: false,
    blockScreen: true,
    releaseWait: false,
  };
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, value));
}
