import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path, Ellipse, G, Line, Defs, LinearGradient, Stop } from 'react-native-svg';
import { T, useTheme } from './ui';
export function Ring({
  progress,
  size = 100,
  stroke = 7,
  dark = false,
  children,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  dark?: boolean;
  children?: React.ReactNode;
}) {
  const { C } = useTheme();
  const r = (size - stroke * 2) / 2,
    length = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={dark ? '#36363C' : C.line}
          strokeWidth={stroke}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={C.red}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${length} ${length}`}
          strokeDashoffset={length * (1 - Math.min(1, Math.max(0, progress)))}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      {children}
    </View>
  );
}
export function Sparkline({
  values,
  width = 95,
  height = 35,
  color = '#D92D3A',
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
}) {
  const max = Math.max(...values, 1);
  const d = values
    .map(
      (v, i) =>
        `${i ? 'L' : 'M'} ${(i * width) / Math.max(values.length - 1, 1)} ${height - 3 - (v / max) * (height - 6)}`,
    )
    .join(' ');
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="1.8"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </Svg>
  );
}
export function Bars({
  values,
  labels,
  height = 150,
  unit = '',
  active = -1,
}: {
  values: number[];
  labels: string[];
  height?: number;
  unit?: string;
  active?: number;
}) {
  const { C } = useTheme();
  const max = Math.max(...values, 1);
  return (
    <View style={{ flexDirection: 'row', gap: 12, height: height + 42, alignItems: 'flex-end' }}>
      {values.map((v, i) => (
        <View key={i} style={{ flex: 1, gap: 9, alignItems: 'center' }}>
          <T size={9} color={C.muted}>
            {v > 0 ? `${Math.round(v * 10) / 10}${unit}` : '–'}
          </T>
          <View
            style={{
              height: height - 22,
              width: '100%',
              justifyContent: 'flex-end',
              borderBottomWidth: 1,
              borderColor: C.line,
            }}
          >
            <View
              style={{
                height: v > 0 ? Math.max((v / max) * (height - 24), 3) : 0,
                width: '100%',
                maxWidth: 42,
                alignSelf: 'center',
                backgroundColor: i === active || active < 0 ? C.red : C.redSoft,
                borderTopLeftRadius: 0,
                borderTopRightRadius: 0,
              }}
            />
          </View>
          <T size={10} color={C.muted}>
            {labels[i]}
          </T>
        </View>
      ))}
    </View>
  );
}
export function OrbitArt({ size = 235 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 260 260">
      <Defs>
        <LinearGradient id="orb" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FBA3A6" />
          <Stop offset="1" stopColor="#F2565B" />
        </LinearGradient>
      </Defs>
      <G transform="translate(130 130)">
        {Array.from({ length: 10 }, (_, i) => (
          <Ellipse
            key={i}
            rx={87 - i * 2}
            ry={20 + i * 4}
            stroke={i % 3 === 0 ? '#FFC5C7' : '#FF8B8F'}
            strokeWidth="1"
            fill="none"
            transform={`rotate(${i * 18})`}
          />
        ))}
      </G>
      <Circle cx="130" cy="130" r="38" fill="#19191D" />
      <Circle cx="130" cy="130" r="28" fill="none" stroke="#5F4447" strokeWidth=".7" />
      <Path
        d="m116 137 23-23m-21 0h21v21"
        stroke="white"
        strokeWidth="2.5"
        fill="none"
        strokeLinecap="round"
      />
      <Circle cx="204" cy="78" r="8" fill="#FFF" />
      <Circle cx="60" cy="184" r="5" fill="#19191D" />
      <Line x1="36" y1="61" x2="46" y2="61" stroke="#FFA7AA" />
      <Line x1="41" y1="56" x2="41" y2="66" stroke="#FFA7AA" />
    </Svg>
  );
}
