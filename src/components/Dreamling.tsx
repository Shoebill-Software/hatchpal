import { memo, useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg';

import type { SpeciesId } from '@/domain/types';

type Coat = {
  shape:
    | 'chick'
    | 'owl'
    | 'duck'
    | 'raptor'
    | 'penguin'
    | 'runner'
    | 'lizard'
    | 'snake'
    | 'turtle'
    | 'croc'
    | 'platypus';
  light: string;
  shade: string;
  markings: string;
  belly: string;
  bill: string;
};

// A shared face rig keeps the sleeping and wide-eyed versions recognisable at icon size.
const COATS: Record<SpeciesId, Coat> = {
  silkie_chicken: {
    shape: 'chick',
    light: '#FFF7C8',
    shade: '#F3AE52',
    markings: '#FFCB67',
    belly: '#FFF8DC',
    bill: '#FF973B',
  },
  japanese_quail: {
    shape: 'chick',
    light: '#FFE198',
    shade: '#BD713D',
    markings: '#744031',
    belly: '#FFF1C6',
    bill: '#955444',
  },
  peregrine_falcon: {
    shape: 'raptor',
    light: '#95ADCF',
    shade: '#4C5175',
    markings: '#3B405D',
    belly: '#FFF0CD',
    bill: '#FFB548',
  },
  barn_owl: {
    shape: 'owl',
    light: '#F5C798',
    shade: '#B96F4E',
    markings: '#975842',
    belly: '#FFF4DA',
    bill: '#EDAB6F',
  },
  snowy_owl: {
    shape: 'owl',
    light: '#FEFFFF',
    shade: '#ADC6DF',
    markings: '#637894',
    belly: '#FFFDF4',
    bill: '#4E526B',
  },
  mandarin_duck: {
    shape: 'duck',
    light: '#FECA7E',
    shade: '#C45E3F',
    markings: '#764156',
    belly: '#FFEFCB',
    bill: '#FA7456',
  },
  mallard: {
    shape: 'duck',
    light: '#FFF297',
    shade: '#EAB047',
    markings: '#80503C',
    belly: '#FFFACE',
    bill: '#F8A047',
  },
  american_robin: {
    shape: 'chick',
    light: '#B2AC9F',
    shade: '#756378',
    markings: '#554352',
    belly: '#FA905A',
    bill: '#FFBF55',
  },
  emperor_penguin: {
    shape: 'penguin',
    light: '#768FB2',
    shade: '#344569',
    markings: '#263654',
    belly: '#F1FAFF',
    bill: '#46506D',
  },
  common_ostrich: {
    shape: 'runner',
    light: '#F9D0AC',
    shade: '#BB815E',
    markings: '#784D45',
    belly: '#FFF1CC',
    bill: '#F6937E',
  },
  emu: {
    shape: 'runner',
    light: '#EFC58A',
    shade: '#986145',
    markings: '#583D39',
    belly: '#FFF2C4',
    bill: '#805252',
  },
  leopard_gecko: {
    shape: 'lizard',
    light: '#FFDE72',
    shade: '#F49945',
    markings: '#975038',
    belly: '#FFF6CF',
    bill: '#FF8C53',
  },
  bearded_dragon: {
    shape: 'lizard',
    light: '#FFD38E',
    shade: '#DD7446',
    markings: '#BE573B',
    belly: '#FFF2C5',
    bill: '#F89D60',
  },
  veiled_chameleon: {
    shape: 'lizard',
    light: '#CBEE84',
    shade: '#44B584',
    markings: '#298671',
    belly: '#F0FFC0',
    bill: '#8DCA7C',
  },
  ball_python: {
    shape: 'snake',
    light: '#FFCE74',
    shade: '#B46A4E',
    markings: '#794438',
    belly: '#FFF4C8',
    bill: '#EE6A77',
  },
  corn_snake: {
    shape: 'snake',
    light: '#FFAE78',
    shade: '#E9614D',
    markings: '#AC373C',
    belly: '#FFEAB6',
    bill: '#F45474',
  },
  green_sea_turtle: {
    shape: 'turtle',
    light: '#A3EDD4',
    shade: '#469F94',
    markings: '#357271',
    belly: '#FFF5B9',
    bill: '#80CCA0',
  },
  painted_turtle: {
    shape: 'turtle',
    light: '#CAE880',
    shade: '#66AC79',
    markings: '#355D54',
    belly: '#FFCB67',
    bill: '#FF8664',
  },
  saltwater_crocodile: {
    shape: 'croc',
    light: '#C6EA94',
    shade: '#78AA65',
    markings: '#487858',
    belly: '#FFF0B6',
    bill: '#A4CF77',
  },
  platypus: {
    shape: 'platypus',
    light: '#D79772',
    shade: '#89504B',
    markings: '#673E40',
    belly: '#FFDBB1',
    bill: '#646989',
  },
};

const INK = '#392D40';
const SIDES = ['translate(0 0)', 'translate(200 0) scale(-1 1)'];
const PLUMP =
  'M100 33 C58 33 32 58 32 97 Q26 117 39 131 C38 157 65 176 100 176 C135 176 162 157 161 131 Q174 117 168 97 C168 58 142 33 100 33Z';
const HEAD = 'M100 42 C65 42 41 53 33 83 C21 115 43 138 100 138 S179 115 167 83 C159 53 135 42 100 42Z';

export const Dreamling = memo(function Dreamling({
  speciesId,
  size,
  awake = false,
}: {
  speciesId: SpeciesId;
  size: number;
  awake?: boolean;
}) {
  const coat = COATS[speciesId];
  const { shape, light, shade, markings, belly, bill } = coat;
  const id = `down${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const fur = `url(#${id})`;
  const snake = shape === 'snake';
  const turtle = shape === 'turtle';
  const reptile = snake || turtle || shape === 'lizard' || shape === 'croc';
  const mask = shape === 'owl' || shape === 'penguin' || shape === 'raptor';
  const stripes = speciesId === 'japanese_quail' || shape === 'runner' || shape === 'duck';
  const crest = speciesId === 'silkie_chicken';
  const spiky = speciesId === 'bearded_dragon';
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200">
      <Defs>
        <LinearGradient id={id} x1="22%" y1="0%" x2="55%" y2="100%">
          <Stop offset="0" stopColor={light} />
          <Stop offset="0.46" stopColor={light} />
          <Stop offset="1" stopColor={shade} />
        </LinearGradient>
      </Defs>
      <G stroke={INK} strokeWidth={3.6} strokeLinejoin="round" strokeLinecap="round">
        {snake ? (
          <>
            <Path d="M56 146 Q11 165 15 119 Q31 141 63 122 C174 85 200 171 122 177 C35 189 0 158 72 136" fill={fur} />
            <Path
              d="M58 164 Q71 146 56 144 M143 163 Q125 145 146 134 M104 168 Q111 157 104 149"
              stroke={markings}
              strokeWidth={10}
              fill="none"
            />
            <Path d="M63 133 Q85 153 132 145" stroke={belly} strokeWidth={10} fill="none" />
          </>
        ) : (
          <>
            {reptile && !turtle ? (
              <Path
                d="M126 134 Q182 115 176 149 Q170 170 151 156 Q185 154 159 137 Q176 145 163 150 Q152 155 146 145 L113 141Z"
                fill={shade}
              />
            ) : null}
            {shape === 'platypus' ? (
              <Ellipse cx={150} cy={151} rx={36} ry={17} fill={markings} transform="rotate(-26 150 151)" />
            ) : null}
            {SIDES.map((side) => (
              <G key={side} transform={side}>
                <Path d="M63 157 C37 168 54 185 66 179 Q78 183 85 173 L83 157Z" fill={reptile ? shade : bill} />
              </G>
            ))}
            {reptile ? (
              <>
                <Ellipse cx={100} cy={136} rx={turtle ? 59 : 46} ry={39} fill={turtle ? markings : fur} />
                <Ellipse cx={100} cy={147} rx={35} ry={25} fill={belly} stroke="none" />
                {turtle ? (
                  <Path d="M70 152 Q100 162 130 152 M100 157 V170" stroke={shade} strokeWidth={2} fill="none" />
                ) : null}
              </>
            ) : (
              <>
                <Path d={PLUMP} fill={fur} />
                <Path
                  d="M49 134 C56 111 144 111 151 134 Q145 169 100 169 Q55 169 49 134Z"
                  stroke="none"
                  fill={belly}
                />
              </>
            )}
            {SIDES.map((side) => (
              <G key={side} transform={side}>
                <Path
                  d={
                    turtle
                      ? 'M58 119 Q21 123 19 166 Q44 170 72 136'
                      : reptile
                        ? 'M54 118 Q31 152 55 153 Q61 161 67 153 Q81 156 76 130'
                        : awake
                          ? 'M41 111 Q10 111 20 131 Q28 152 52 147'
                          : 'M39 119 Q36 151 64 155 Q80 153 69 138 L58 128'
                  }
                  fill={fur}
                />
                {turtle ? <Path d="M33 154 L38 148 M44 140 L48 136" stroke={bill} strokeWidth={5} /> : null}
              </G>
            ))}
          </>
        )}
        {spiky ? (
          <Path
            d="M49 80 L21 81 L31 98 L18 105 L35 114 L28 129 L64 125 H136 L172 129 L165 114 L182 105 L169 98 L179 81 L151 80"
            fill={shade}
          />
        ) : null}
        {speciesId === 'veiled_chameleon' ? <Path d="M65 58 Q81 23 118 15 L134 60" fill={shade} /> : null}
        {reptile ? (
          <>
            <Path d={HEAD} fill={fur} />
            <Path d="M43 110 Q99 93 157 110 Q147 133 100 133 Q53 133 43 110Z" fill={belly} stroke="none" />
          </>
        ) : null}
        {mask ? (
          <Path
            d="M100 76 C82 35 37 55 41 94 C42 118 65 122 100 137 C135 122 158 118 159 94 C163 55 118 35 100 76Z"
            fill={belly}
            stroke="none"
          />
        ) : null}
        {shape === 'raptor' ? (
          <Path d="M50 72 L68 78 L57 117Z M150 72 L132 78 L143 117Z" fill={markings} stroke="none" />
        ) : null}
        {stripes ? (
          <Path
            d="M40 75 Q59 65 76 70 Q47 81 37 97Z M160 75 Q141 65 124 70 Q153 81 163 97Z M65 44 Q99 30 135 44 Q109 41 100 66 Q91 41 65 44Z"
            fill={markings}
            stroke="none"
          />
        ) : null}
        {speciesId === 'emu' || speciesId === 'japanese_quail' ? (
          <Path d="M100 44 L100 56 M77 53 L81 61 M123 53 L119 61" stroke={light} />
        ) : null}
        {reptile || shape === 'runner' ? (
          <G fill={markings} stroke="none">
            <Ellipse cx={100} cy={59} rx={snake ? 17 : 7} ry={6} />
            <Circle cx={80} cy={65} r={4} />
            <Circle cx={120} cy={65} r={4} />
            {speciesId === 'leopard_gecko' ? (
              <Path d="M37 91 Q44 67 52 75 Q60 84 37 91 M163 91 Q156 67 148 75 Q140 84 163 91" />
            ) : null}
          </G>
        ) : null}
        {speciesId === 'painted_turtle' ? (
          <Path d="M41 89 L54 80 M159 89 L146 80" stroke={bill} strokeWidth={7} />
        ) : null}
        {shape === 'owl' ? (
          <Path
            d="M78 49 l5 4 5 -4 M112 49 l5 4 5 -4 M95 43 l5 4 5 -4 M86 143 l5 4 5 -4 M104 143 l5 4 5 -4"
            stroke={markings}
            fill="none"
          />
        ) : null}
        {crest ? (
          <Path
            d="M68 46 C44 20 74 12 86 27 C84 3 119 4 114 27 C140 9 153 41 129 49 Q110 61 94 50 Q73 61 68 46"
            fill={fur}
          />
        ) : !reptile && !mask ? (
          <Path d="M79 39 Q64 15 95 28 Q109 8 117 28 L122 38" fill={light} />
        ) : null}
        <Path d="M54 61 Q59 54 67 53" stroke="#FFFFFF" opacity={0.64} strokeWidth={5} fill="none" />
        {SIDES.map((side) => (
          <G key={side} transform={side}>
            <Ellipse cx={56} cy={108} rx={12} ry={6.4} fill="#FF8585" opacity={0.7} stroke="none" />
            <Path d="M53 106 L51 109 M60 106 L58 109" stroke="#FFD6C0" strokeWidth={2.2} />
            {awake ? (
              <G stroke="none">
                <Ellipse cx={69} cy={91} rx={11.4} ry={13.6} fill="#2C253C" />
                <Ellipse cx={69} cy={98} rx={7.6} ry={4.4} fill="#915668" />
                <Circle cx={65} cy={85} r={4.6} fill="white" />
                <Circle cx={73} cy={96} r={2.4} fill="#FFFCE7" />
              </G>
            ) : (
              <Path d="M57 91 Q68 103 80 91 M61 95 L57 98" fill="none" strokeWidth={4.2} />
            )}
          </G>
        ))}
        {reptile ? (
          <>
            {snake && awake ? <Path d="M100 116 V126 L96 130 M100 126 L104 130" fill="none" stroke={bill} /> : null}
            {shape === 'croc' ? (
              <Path d="M75 114 L81 126 L87 115 M113 115 L119 126 L125 114" fill="white" strokeWidth={2} />
            ) : null}
            <Path d="M85 111 Q100 121 115 111" fill="none" strokeWidth={3.1} />
            <Path d="M94 103 h0.5 M106 103 h0.5" />
          </>
        ) : shape === 'duck' || shape === 'platypus' ? (
          <Path
            d="M82 107 Q100 92 118 107 C135 115 109 124 100 122 C91 124 65 115 82 107Z M83 112 Q100 118 117 112"
            fill={bill}
            strokeWidth={2.8}
          />
        ) : (
          <Path d="M88 106 Q100 94 112 106 Q101 128 88 106Z M90 106 Q100 110 110 106" fill={bill} strokeWidth={2.6} />
        )}
      </G>
    </Svg>
  );
});
