export const DIAL = 72;
export const DIAL_RADIUS = 31;
/** Column shares of the care row. The branch is drawn to the same proportions. */
export const SIDE_FLEX = 1;
export const PEEK_FLEX = 0.9;
/** The middle bud hangs lower, so the branch curves around the egg above it. */
export const BRANCH_DIP = 15;
export const ROW_TOP = 4;

export type BranchPoint = { x: number; y: number };

export type Sprout = { root: BranchPoint; base: BranchPoint; degrees: number; length: number };

const LEAF_BELLY = 0.32;
/** Leaf angle away from the branch. Wide enough that the leaf's own belly never touches the bark. */
const LEAF_LEAN = 64;
/** Length of the stalk that holds a leaf clear of the bark and of the light running along it. */
const LEAF_STALK = 4;

/** Grows a leaf from a point on a Bézier branch. `side` is -1 above the branch, 1 below. */
function sprout(curve: BranchPoint[], t: number, side: -1 | 1, length: number): Sprout {
  let points = curve;
  let tangent = { x: 1, y: 0 };
  while (points.length > 1) {
    tangent = { x: points[1].x - points[0].x, y: points[1].y - points[0].y };
    points = points.slice(1).map((point, index) => ({
      x: points[index].x + (point.x - points[index].x) * t,
      y: points[index].y + (point.y - points[index].y) * t,
    }));
  }
  const root = points[0];
  // A branch drawn right to left has its upper side on the other hand.
  const turn = tangent.x < 0 ? -side : side;
  const degrees = (Math.atan2(tangent.y, tangent.x) * 180) / Math.PI + turn * LEAF_LEAN;
  const angle = (degrees * Math.PI) / 180;
  const base = { x: root.x + LEAF_STALK * Math.cos(angle), y: root.y + LEAF_STALK * Math.sin(angle) };
  return { root, base, degrees, length };
}

function mirrored({ root, base, degrees, length }: Sprout, width: number): Sprout {
  return {
    root: { x: width - root.x, y: root.y },
    base: { x: width - base.x, y: base.y },
    degrees: 180 - degrees,
    length,
  };
}

export function leafPath({ x, y }: BranchPoint, degrees: number, length: number): string {
  'worklet';
  const angle = (degrees * Math.PI) / 180;
  const at = (along: number, across: number) =>
    `${(x + along * Math.cos(angle) - across * Math.sin(angle)).toFixed(1)} ${(y + along * Math.sin(angle) + across * Math.cos(angle)).toFixed(1)}`;
  const belly = length * LEAF_BELLY;
  return `M ${at(0, 0)} Q ${at(length * 0.4, -belly)} ${at(length, 0)} Q ${at(length * 0.45, belly)} ${at(0, 0)}Z`;
}

export type BranchGeometry = {
  /** Left and right limb, each drawn from its dial towards the middle. */
  limbs: [string, string];
  /** The same limbs drawn from the middle outwards. */
  limbsOutward: [string, string];
  tips: [string, string];
  sprouts: Sprout[];
  /** Middle of the left dial, the eye, and the right dial. */
  buds: [BranchPoint, BranchPoint, BranchPoint];
};

/** The living branch for a care row of `width`. Shared by the nest screen and the launch screen. */
export function branchGeometry(width: number, dialSize: number): BranchGeometry {
  const center = width / 2;
  const sideX = (width * SIDE_FLEX) / 2 / (SIDE_FLEX * 2 + PEEK_FLEX);
  const ring = (DIAL_RADIUS * dialSize) / DIAL + 6;
  const sideY = ROW_TOP + dialSize / 2;
  const midY = sideY + BRANCH_DIP;
  const inner = { x: sideX + ring, y: sideY + 3 };
  const bud = { x: center - 34, y: midY + 1 };
  const outer = { x: sideX - ring, y: sideY + 1 };
  const span = bud.x - inner.x;
  const limb: BranchPoint[] = [
    inner,
    { x: inner.x + span * 0.3, y: inner.y + 11 },
    { x: bud.x - span * 0.35, y: bud.y + 5 },
    bud,
  ];
  const tip: BranchPoint[] = [outer, { x: outer.x * 0.45, y: outer.y - 3 }, { x: 3, y: outer.y - 17 }];
  const flipped = (points: BranchPoint[]) => points.map(({ x, y }) => ({ x: width - x, y }));
  const draw = ([start, ...rest]: BranchPoint[]) =>
    `M ${start.x} ${start.y} ${rest.length === 3 ? 'C' : 'Q'} ${rest.map(({ x, y }) => `${x} ${y}`).join(' ')}`;
  const outward = [...limb].reverse();

  return {
    limbs: [draw(limb), draw(flipped(limb))],
    limbsOutward: [draw(outward), draw(flipped(outward))],
    tips: [draw(tip), draw(flipped(tip))],
    sprouts: [
      sprout(limb, 0.34, -1, 14),
      sprout(limb, 0.62, 1, 11),
      sprout(tip, 0.5, 1, 11),
      mirrored(sprout(limb, 0.58, -1, 12), width),
      mirrored(sprout(limb, 0.32, 1, 13), width),
      mirrored(sprout(tip, 0.6, 1, 10), width),
    ],
    buds: [
      { x: sideX, y: sideY },
      { x: center, y: midY },
      { x: width - sideX, y: sideY },
    ],
  };
}
