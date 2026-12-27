import { memo, useId } from 'react';
import { Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

/**
 * The woven nest, drawn as two halves so an egg can sit *inside* it: paint
 * `CradleBack`, then the egg, then `CradleFront`. Both share one 240-wide space.
 */
export const CRADLE = {
  width: 240,
  /** Where an egg's lower pole belongs. The front lip hides the last part of the shell. */
  eggPoleY: 74,
} as const;

const CX = 120;
const RIM_Y = 34;
const RIM_RX = 102;
const RIM_RY = 17;
const DEPTH = 42;

type Twig = { d: string; tone: number; width: number };

const TONES = ['#54351F', '#6E4729', '#875A34', '#A06F42', '#B98853', '#D2A56C'] as const;

/** Small fixed-seed generator, so the weave is irregular but never changes between renders. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** A point on the bowl. `turn` runs -1 to 1 across the front; `depth` runs from the lip to the base. */
function bowlPoint(turn: number, depth: number): [number, number] {
  const angle = (turn * Math.PI) / 2;
  const halfWidth = RIM_RX * (1 - 0.44 * Math.pow(Math.max(0, depth), 2.1));
  return [CX + halfWidth * Math.sin(angle), RIM_Y + DEPTH * depth + (RIM_RY + depth) * Math.cos(angle)];
}

function backPoint(turn: number, lift: number): [number, number] {
  const angle = (turn * Math.PI) / 2;
  return [CX + RIM_RX * Math.sin(angle), RIM_Y - lift - (RIM_RY - 3) * Math.cos(angle)];
}

/** A curve through three points, extended slightly so twig ends break the outline. */
function through(a: [number, number], mid: [number, number], b: [number, number]): string {
  const control = [2 * mid[0] - (a[0] + b[0]) / 2, 2 * mid[1] - (a[1] + b[1]) / 2];
  return `M${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${control[0].toFixed(1)} ${control[1].toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
}

function weaveFront(count: number, seed: number): Twig[] {
  const random = seeded(seed);
  return Array.from({ length: count }, (_, index) => {
    // Base first, lip last: upper twigs overlap the ones beneath them.
    const depth = 1 - index / (count - 1);
    const span = 0.36 + random() * 0.5;
    const middle = (random() * 2 - 1) * (1.04 - span * 0.6);
    const tilt = (random() - 0.5) * 0.26;
    const from = Math.max(-1.04, middle - span / 2);
    const to = Math.min(1.04, middle + span / 2);
    const tone = Math.round((1 - depth) * 3 + random() * 2);
    return {
      d: through(bowlPoint(from, depth + tilt), bowlPoint((from + to) / 2, depth), bowlPoint(to, depth - tilt)),
      tone: Math.min(TONES.length - 1, tone),
      width: 2.4 + random() * 2,
    };
  });
}

function weaveBack(count: number, seed: number): Twig[] {
  const random = seeded(seed);
  return Array.from({ length: count }, () => {
    const span = 0.5 + random() * 0.6;
    const middle = (random() * 2 - 1) * (1 - span / 2);
    const lift = random() * 6 - 3;
    const tilt = (random() - 0.5) * 5;
    return {
      d: through(
        backPoint(middle - span / 2, lift + tilt),
        backPoint(middle, lift),
        backPoint(middle + span / 2, lift - tilt)
      ),
      tone: 1 + Math.floor(random() * 3),
      width: 2.4 + random() * 1.6,
    };
  });
}

const FRONT = { full: weaveFront(64, 71), small: weaveFront(26, 19) };
const BACK = { full: weaveBack(22, 33), small: weaveBack(10, 8) };

const BOWL = `M${CX - RIM_RX} ${RIM_Y} Q${CX} ${RIM_Y + RIM_RY * 2} ${CX + RIM_RX} ${RIM_Y} C${CX + RIM_RX - 6} ${RIM_Y + 46} ${CX + 48} ${RIM_Y + 60} ${CX} ${RIM_Y + 60} C${CX - 48} ${RIM_Y + 60} ${CX - RIM_RX + 6} ${RIM_Y + 46} ${CX - RIM_RX} ${RIM_Y} Z`;

type CradleProps = {
  /** Fewer, bolder twigs for thumbnails. */
  small?: boolean;
};

function Twigs({ twigs, boost }: { twigs: readonly Twig[]; boost: number }) {
  return twigs.map((twig, index) => (
    <Path
      key={index}
      d={twig.d}
      stroke={TONES[twig.tone]}
      strokeWidth={twig.width * boost}
      strokeLinecap="round"
      fill="none"
    />
  ));
}

export const CradleBack = memo(function CradleBack({ small = false }: CradleProps) {
  const hollow = `hollow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <G>
      <Defs>
        <LinearGradient id={hollow} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#3A2517" />
          <Stop offset="1" stopColor="#21140C" />
        </LinearGradient>
      </Defs>
      <Ellipse cx={CX} cy={RIM_Y} rx={RIM_RX} ry={RIM_RY} fill={`url(#${hollow})`} />
      <Twigs twigs={small ? BACK.small : BACK.full} boost={small ? 1.7 : 1} />
    </G>
  );
});

export const CradleFront = memo(function CradleFront({ small = false }: CradleProps) {
  const body = `bowl${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  return (
    <G>
      <Defs>
        <LinearGradient id={body} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6B4528" />
          <Stop offset="1" stopColor="#3B2414" />
        </LinearGradient>
      </Defs>
      <Path d={BOWL} fill={`url(#${body})`} />
      <Twigs twigs={small ? FRONT.small : FRONT.full} boost={small ? 1.7 : 1} />
    </G>
  );
});
