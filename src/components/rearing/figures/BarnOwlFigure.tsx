import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import { FigureEye } from './FigureEye';
import { ellipseContour, fluffPath, paleColor, smoothPath, type Point } from './figureShapes';
import type { SpeciesFigureProps } from './SilkieChickenFigure';

const fluffBall = (cx: number, cy: number, rx: number, ry: number, tuft = 8, depth = 3) =>
  fluffPath(ellipseContour(cx, cy, rx, ry), tuft, depth);

/** Heart-shaped face disc around a centre point. */
const heart = (x: number, y: number, w: number, h: number) =>
  `M${x} ${y - h * 0.36}C${x - w * 0.12} ${y - h * 0.56} ${x - w * 0.52} ${y - h * 0.56} ${x - w * 0.5} ${y - h * 0.1}` +
  `C${x - w * 0.48} ${y + h * 0.2} ${x - w * 0.2} ${y + h * 0.4} ${x} ${y + h * 0.5}` +
  `C${x + w * 0.2} ${y + h * 0.4} ${x + w * 0.48} ${y + h * 0.2} ${x + w * 0.5} ${y - h * 0.1}` +
  `C${x + w * 0.52} ${y - h * 0.56} ${x + w * 0.12} ${y - h * 0.56} ${x} ${y - h * 0.36}Z`;

const CHICK: readonly Point[] = [
  [98, 76], [118, 78], [131, 91], [134, 108], [138, 123], [150, 139], [155, 158], [148, 175], [129, 184],
  [104, 185], [81, 182], [66, 171], [61, 155], [64, 138], [71, 124], [66, 108], [67, 91], [79, 79],
];
const YOUNG: readonly Point[] = [
  [98, 26], [119, 29], [133, 43], [135, 62], [130, 80], [140, 96], [147, 118], [144, 139], [132, 153],
  [108, 158], [85, 153], [71, 139], [66, 118], [69, 97], [75, 81], [66, 64], [66, 44], [78, 30],
];
const ADULT: readonly Point[] = [
  [98, 13], [119, 16], [134, 30], [137, 49], [131, 68], [139, 84], [146, 108], [143, 132], [130, 149],
  [107, 154], [84, 148], [70, 132], [64, 109], [67, 86], [72, 69], [61, 51], [62, 30], [76, 17],
];

const SHAPES = {
  chick: fluffPath(CHICK, 7.5, 3),
  chickBelly: fluffBall(102, 157, 27, 21, 8, 2.4),
  chickWings: `${fluffPath([[135, 128], [147, 139], [153, 156], [147, 169], [138, 161], [131, 145]], 7, 2.6)}${fluffPath([[72, 130], [76, 146], [72, 162], [66, 167], [61, 155], [64, 140]], 7, 2.4)}`,
  young: fluffPath(YOUNG, 8.5, 3.4),
  youngBelly: fluffBall(103, 128, 25, 24, 8, 2.6),
  youngWing: smoothPath([[130, 88], [144, 98], [154, 122], [157, 148], [152, 172], [141, 160], [130, 140], [124, 112]]),
  youngWingLeft: smoothPath([[76, 88], [86, 112], [84, 138], [68, 158], [60, 138], [60, 110]]),
  adult: smoothPath(ADULT),
  adultWing: smoothPath([[126, 74], [143, 84], [155, 108], [160, 136], [157, 160], [149, 180], [137, 162], [126, 138], [120, 106]]),
  adultWingLeft: smoothPath([[74, 74], [88, 98], [86, 130], [70, 158], [59, 134], [57, 102]]),
};

/** Feathered legs: full thighs that taper to a slim tarsus, with the vent feathers between them. */
const ADULT_LEGS = `${fluffPath([[71, 128], [106, 132], [108, 150], [104, 163], [98, 174], [95, 185], [88, 185], [86, 175], [80, 162], [73, 146]], 8, 1.3)}${fluffPath([[104, 132], [136, 128], [135, 146], [130, 161], [124, 174], [122, 185], [115, 185], [113, 174], [107, 162], [103, 150]], 8, 1.3)}`;
const ADULT_VENT = fluffPath([[88, 140], [122, 140], [119, 158], [113, 169], [105, 176], [98, 169], [91, 158]], 7, 1.8);

/** Repeatable scatter, so the plumage is irregular but identical on every render. */
const scatter = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};
/** Fine grey pencilling along the feathers. Clipped to the wing, so it may run past the edge. */
const PENCILLING = Array.from({ length: 150 }, (_, i) => {
  const y = 76 + scatter(i + 1) * 100;
  const x = 118 + (y - 76) * 0.2 + scatter(i + 201) * 30;
  const length = 1.2 + scatter(i + 401) * 2.3;
  return `M${x.toFixed(1)} ${y.toFixed(1)}q${(length * 0.1).toFixed(1)} ${(length * 0.6).toFixed(1)} ${(length * 0.45).toFixed(1)} ${length.toFixed(1)}`;
});
const PENCIL_SOFT = PENCILLING.filter((_, i) => i % 3 !== 0).join('');
const PENCIL_DARK = PENCILLING.filter((_, i) => i % 3 === 0 && i % 2 === 0).join('');
const PENCIL_PALE = PENCILLING.filter((_, i) => i % 3 === 0 && i % 2 === 1).join('');

/** Fine irregular marks across the hood, above the face. */
const CROWN_PENCILLING = Array.from({ length: 26 }, (_, i) => {
  const x = 72 + i * 2.1 + scatter(i + 601) * 2;
  const y = 17 + ((x - 98) / 26) ** 2 * 5 + scatter(i + 701) * 5;
  return `M${x.toFixed(1)} ${y.toFixed(1)}l0.4 ${(1 + scatter(i + 801) * 1.6).toFixed(1)}`;
}).join('');

function WingPencilling({ clip, c }: { clip: string; c: (hex: string) => string }) {
  return (
    <G clipPath={`url(#${clip})`} fill="none" strokeLinecap="round">
      <Path d="M130 82 Q146 98 150 126 M126 98 Q138 116 146 146" stroke={c('#A8A39B')} strokeWidth="9" opacity={0.3} />
      <Path d={PENCIL_SOFT} stroke={c('#968F86')} strokeWidth="1.1" opacity={0.65} />
      <Path d={PENCIL_PALE} stroke={c('#FBEFD6')} strokeWidth="1" />
      <Path d={PENCIL_DARK} stroke={c('#6B5A48')} strokeWidth="0.8" />
    </G>
  );
}

/** Slim toes with dark claws. The tarsus is a drawn leg, outlined by a darker line underneath. */
function Foot({ x, y, s, color, line }: { x: number; y: number; s: number; color: string; line: string }) {
  const toes = `M${x} ${y - 9 * s}L${x} ${y - 4 * s}M${x} ${y - 4 * s}L${x - 9 * s} ${y - 1.5 * s}M${x} ${y - 4 * s}L${x - 2 * s} ${y}M${x} ${y - 4 * s}L${x + 7 * s} ${y - 1.5 * s}`;
  return (
    <G>
      <Path d={toes} stroke={line} strokeWidth={5.4 * s} strokeLinecap="round" fill="none" />
      <Path d={toes} stroke={color} strokeWidth={3.6 * s} strokeLinecap="round" fill="none" />
      <Path
        d={`M${x - 10 * s} ${y - 1.5 * s}l${-3 * s} ${2.5 * s}M${x - 2.4 * s} ${y + 0.5 * s}l${-1.4 * s} ${2.5 * s}M${x + 8 * s} ${y - 1.5 * s}l${2.4 * s} ${2.5 * s}`}
        stroke="#4A4038" strokeWidth={1.9 * s} strokeLinecap="round" fill="none"
      />
    </G>
  );
}

function Face({ x, y, w, h, eye, resting, c, rim }: {
  x: number; y: number; w: number; h: number; eye: number; resting: boolean; c: (hex: string) => string; rim: string;
}) {
  const dx = w * 0.235;
  const eyeY = y - h * 0.06;
  return (
    <G>
      <Path d={heart(x, y, w, h)} fill={c('#FFFDF7')} stroke={c(rim)} strokeWidth={w * 0.045} strokeLinejoin="round" />
      <Path
        d={`M${x - dx * 1.1} ${eyeY}Q${x - dx * 0.4} ${eyeY - 1} ${x - w * 0.06} ${y + h * 0.17}Q${x - dx * 0.8} ${y + h * 0.13} ${x - dx * 1.1} ${eyeY}ZM${x + dx * 1.1} ${eyeY}Q${x + dx * 0.4} ${eyeY - 1} ${x + w * 0.06} ${y + h * 0.17}Q${x + dx * 0.8} ${y + h * 0.13} ${x + dx * 1.1} ${eyeY}Z`}
        fill={c('#D9A673')} opacity={0.55}
      />
      <Path
        d={`M${x} ${y - h * 0.3}Q${x - w * 0.09} ${y} ${x - w * 0.07} ${y + h * 0.18}L${x + w * 0.07} ${y + h * 0.18}Q${x + w * 0.09} ${y} ${x} ${y - h * 0.3}Z`}
        fill={c('#FFFFFF')} stroke={c('#E3D3B8')} strokeWidth="0.9"
      />
      <Path
        d={`M${x - w * 0.055} ${y + h * 0.14}Q${x} ${y + h * 0.07} ${x + w * 0.055} ${y + h * 0.14}Q${x + w * 0.05} ${y + h * 0.27} ${x} ${y + h * 0.34}Q${x - w * 0.05} ${y + h * 0.27} ${x - w * 0.055} ${y + h * 0.14}Z`}
        fill={c('#E5BFA6')} stroke={c('#B78B73')} strokeWidth="1"
      />
      <FigureEye x={x - dx} y={eyeY} r={eye} resting={resting} />
      <FigureEye x={x + dx} y={eyeY} r={eye} resting={resting} />
    </G>
  );
}

/**
 * Barn owl in three stages:
 * - juvenile: cream down, pot belly, the heart-shaped face already showing.
 * - subadult: golden wings and a finished face above woolly down and trousers.
 * - adult: slender and long-legged, golden-buff back with grey flecks, white underside.
 */
export function BarnOwlFigure({ stage, condition, width, height }: SpeciesFigureProps) {
  const resting = condition === 'weakened';
  const plump = condition === 'plump' || condition === 'overweight';
  const thin = condition === 'thin' || resting;
  const bodyScaleX = plump ? 1.09 : thin ? 0.91 : 1;
  const id = `barn-owl-${stage}-${resting ? 'rest' : 'well'}`;
  const c = (hex: string) => (resting ? paleColor(hex) : hex);
  const [top, bottom] =
    stage === 'juvenile' ? ['#FFFBF0', '#E9D9B9'] : stage === 'subadult' ? ['#FBF3E0', '#E6D7BA'] : ['#FFFFFF', '#FAF3E6'];
  const gold = `url(#${id}-gold)`;
  const defs = (
    <Defs>
      <LinearGradient id={id} x1="0" y1="0" x2="0.2" y2="1">
        <Stop offset="0%" stopColor={c(top)} />
        <Stop offset="100%" stopColor={c(bottom)} />
      </LinearGradient>
      <LinearGradient id={`${id}-gold`} x1="0" y1="0" x2="0.3" y2="1">
        <Stop offset="0%" stopColor={c('#EBC078')} />
        <Stop offset="100%" stopColor={c('#CB9348')} />
      </LinearGradient>
      {stage === 'juvenile' ? null : (
        <ClipPath id={`${id}-wing`}>
          <Path d={stage === 'adult' ? SHAPES.adultWing : SHAPES.youngWing} />
        </ClipPath>
      )}
    </Defs>
  );
  const dirt = condition === 'dirty' ? (
    <G opacity={0.45} fill="#8E7555">
      <Ellipse cx="112" cy="140" rx="8" ry="5" />
      <Ellipse cx="90" cy="130" rx="5" ry="3.5" />
      <Circle cx="122" cy="126" r="3" />
    </G>
  ) : null;

  if (stage === 'juvenile') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="107" cy="193" rx="47" ry="7" fill="#2A241A" opacity={0.18} />
        <Foot x={90} y={191} s={1.1} color={c('#E8C3AC')} line={c('#B98F78')} />
        <Foot x={120} y={191} s={1.1} color={c('#E8C3AC')} line={c('#B98F78')} />
        <G origin="107, 135" scaleX={bodyScaleX}>
          <Path d={SHAPES.chick} fill={`url(#${id})`} stroke={c('#C6B08A')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.chickBelly} fill={c('#FFFFFF')} opacity={0.6} />
          <Path d={SHAPES.chickWings} fill={c('#E3CDA2')} opacity={0.7} />
          <Face x={98} y={108} w={56} h={53} eye={6.2} resting={resting} c={c} rim="#DFC491" />
          <Path
            d="M88 146 q-2 4 0 7 M101 144 q-2 4 0 7 M114 147 q-1 4 1 7 M94 159 q-2 4 0 7 M108 160 q-1 4 1 7 M121 160 q-1 4 1 6"
            stroke={c('#CDB88F')} strokeWidth="1.4" strokeLinecap="round" fill="none"
          />
          {dirt}
        </G>
      </Svg>
    );
  }

  if (stage === 'subadult') {
    return (
      <Svg width={width} height={height} viewBox="0 0 220 220">
        {defs}
        <Ellipse cx="108" cy="193" rx="48" ry="7" fill="#2A241A" opacity={0.18} />
        <Foot x={92} y={191} s={1.15} color={c('#D9BBA6')} line={c('#A58672')} />
        <Foot x={119} y={191} s={1.15} color={c('#D9BBA6')} line={c('#A58672')} />
        <G origin="106, 110" scaleX={bodyScaleX}>
          <Path d="M118 146 L126 174 Q134 179 142 173 L140 142 Z" fill={gold} stroke={c('#9C6E37')} strokeWidth="1.2" strokeLinejoin="round" />
          <Path d={`${fluffBall(91, 160, 12, 21, 7, 2.8)}${fluffBall(118, 160, 12, 21, 7, 2.8)}`} fill={c('#F3E8D0')} stroke={c('#C6B08A')} strokeWidth="1.2" />
          <Path d={SHAPES.youngWingLeft} fill={gold} stroke={c('#9C6E37')} strokeWidth="1.2" />
          <Path d={SHAPES.young} fill={`url(#${id})`} stroke={c('#C6B08A')} strokeWidth="1.3" strokeLinejoin="round" />
          <Path d={SHAPES.youngBelly} fill={c('#FFFFFF')} opacity={0.6} />
          <Path d={SHAPES.youngWing} fill={gold} stroke={c('#9C6E37')} strokeWidth="1.2" />
          <Path d="M143 143 Q150 152 151 166 M134 138 Q142 148 145 160" stroke={c('#9C6E37')} strokeWidth="1.2" strokeLinecap="round" fill="none" />
          <WingPencilling clip={`${id}-wing`} c={c} />
          <Path d={fluffPath([[122, 84], [136, 88], [143, 98], [136, 104], [124, 100]], 6, 2.8)} fill={c('#F8EED9')} />
          <Face x={99} y={60} w={62} h={62} eye={6} resting={resting} c={c} rim="#C98F4C" />
          <Path
            d="M90 112 q-2 4 0 7 M103 109 q-2 4 0 7 M115 114 q-1 4 1 7 M96 126 q-2 4 0 7 M109 128 q-1 4 1 7 M89 160 q-2 4 0 7 M117 161 q-1 4 1 7"
            stroke={c('#CDB88F')} strokeWidth="1.4" strokeLinecap="round" fill="none"
          />
          {dirt}
        </G>
      </Svg>
    );
  }

  return (
    <Svg width={width} height={height} viewBox="0 0 220 220">
      {defs}
      <Ellipse cx="110" cy="193" rx="52" ry="8" fill="#2A241A" opacity={0.18} />
      <Foot x={91} y={191} s={1.25} color={c('#D6BCA6')} line={c('#9C806C')} />
      <Foot x={119} y={191} s={1.25} color={c('#D6BCA6')} line={c('#9C806C')} />
      <G origin="106, 100" scaleX={bodyScaleX}>
        <Path d="M116 140 L128 176 Q136 181 144 175 L142 138 Z" fill={c('#E8C88F')} stroke={c('#9C6E37')} strokeWidth="1.2" strokeLinejoin="round" />
        <Path d="M125 161 Q133 164 142 160 M128 170 Q135 173 142 169" stroke={c('#9A8466')} strokeWidth="2.2" fill="none" />
        <Path d={SHAPES.adultWingLeft} fill={gold} stroke={c('#9C6E37')} strokeWidth="1.3" />
        <Path d={ADULT_VENT} fill={c('#F2E7D3')} stroke={c('#CDB68E')} strokeWidth="1.1" />
        {/* Outline first, fill second: legs and belly become one form without a seam. */}
        <Path d={`${ADULT_LEGS}${SHAPES.adult}`} fill="none" stroke={c('#C2A473')} strokeWidth="2.6" strokeLinejoin="round" />
        <Path d={ADULT_LEGS} fill={c('#FAF3E6')} />
        <Path d={SHAPES.adult} fill={`url(#${id})`} />
        <Path d="M83 142 q-1 5 1 9 M93 146 q-1 5 0 9 M89 160 q-1 4 1 8 M116 146 q0 5 -1 9 M126 142 q0 5 -2 9 M120 160 q0 4 -2 8" stroke={c('#D3BF9B')} strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <Path d={SHAPES.adultWing} fill={gold} stroke={c('#9C6E37')} strokeWidth="1.3" />
        <Path d="M143 146 Q151 160 150 172 M132 138 Q141 152 145 166" stroke={c('#9C6E37')} strokeWidth="1.3" strokeLinecap="round" fill="none" />
        <WingPencilling clip={`${id}-wing`} c={c} />
        {/* Golden hood that frames the face. */}
        <Path d={smoothPath([[98, 13], [119, 16], [134, 30], [137, 49], [131, 68], [116, 82], [98, 88], [81, 82], [67, 68], [61, 51], [62, 30], [76, 17]])} fill={gold} stroke={c('#9C6E37')} strokeWidth="1.3" />
        <Path d={CROWN_PENCILLING} stroke={c('#80705E')} strokeWidth="1" strokeLinecap="round" fill="none" />
        <Face x={98} y={53} w={64} h={62} eye={6.4} resting={resting} c={c} rim="#A86F35" />
        <G fill={c('#8C7B66')}>
          {[[83, 106], [94, 101], [109, 104], [116, 113], [100, 114], [88, 119], [111, 126], [95, 129], [80, 129], [119, 136]].map(([x, y]) => (
            <Circle key={`${x}-${y}`} cx={x} cy={y} r={0.7 + scatter(x) * 0.6} />
          ))}
        </G>
        {dirt}
      </G>
    </Svg>
  );
}
