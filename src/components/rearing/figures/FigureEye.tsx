import { useContext } from 'react';
import { Circle, G, Path } from 'react-native-svg';

import { RestingContext } from './RestingContext';

export interface FigureEyeProps {
  x: number;
  y: number;
  r: number;
  resting: boolean;
  /** Coloured iris around the pupil. Left out for plain dark button eyes. */
  iris?: string;
}

export function FigureEye({ x, y, r, resting, iris }: FigureEyeProps) {
  const asleep = useContext(RestingContext);
  if (resting || asleep) {
    return (
      <Path
        d={`M${x - r} ${y} Q${x} ${y + r} ${x + r} ${y}`}
        stroke="#231D16"
        strokeWidth={Math.max(1.6, r * 0.45)}
        strokeLinecap="round"
        fill="none"
      />
    );
  }
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={iris ?? '#1F1914'} stroke="#1F1914" strokeWidth={iris ? r * 0.28 : 0} />
      {iris ? <Circle cx={x} cy={y} r={r * 0.58} fill="#1F1914" /> : null}
      <Circle cx={x - r * 0.32} cy={y - r * 0.36} r={r * 0.34} fill="#FFFFFF" />
      <Circle cx={x + r * 0.34} cy={y + r * 0.36} r={r * 0.16} fill="#FFFFFF" opacity={0.6} />
    </G>
  );
}
