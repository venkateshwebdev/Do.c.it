import { View } from 'react-native';
import Svg, { Circle, G, Path, Polyline } from 'react-native-svg';
import geometry from '../../../assets/brand/geometry.json';
import { T, useTheme } from './ui';

/** A completed action inside a document: do it, then document it. */
export function BrandMark({ size = 28 }: { size?: number }) {
  const { C } = useTheme();
  return (
    <Svg width={size * 0.8} height={size} viewBox="0 0 32 40" aria-hidden={true}>
      <G fill="none" stroke={C.red} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
        {geometry.mark.map((points, i) => (
          <Polyline key={i} points={points.map((p) => p.join(',')).join(' ')} />
        ))}
      </G>
    </Svg>
  );
}

export function Brand({ desktop = false }: { desktop?: boolean }) {
  const { C } = useTheme();
  const height = desktop ? 34 : 27;
  return (
    <View
      accessible
      accessibilityLabel={`Doc.it. ${geometry.tagline}`}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
    >
      <BrandMark size={desktop ? 32 : 28} />
      <View style={{ gap: 1 }}>
        <Svg width={(height * 172) / 56} height={height} viewBox="0 0 172 56" aria-hidden={true}>
          <G
            fill="none"
            stroke={C.ink}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {geometry.word.map((d, i) => (
              <Path key={i} d={d} />
            ))}
          </G>
          <G
            fill="none"
            stroke={C.red}
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {geometry.accent.map((d, i) => (
              <Path key={i} d={d} />
            ))}
          </G>
          {geometry.dots.map(([cx, cy], i) => (
            <Circle key={i} cx={cx} cy={cy} r={3.5} fill={C.red} />
          ))}
        </Svg>
        <T size={desktop ? 10 : 8} color={C.muted} style={{ letterSpacing: 0 }}>
          {geometry.tagline}
        </T>
      </View>
    </View>
  );
}
