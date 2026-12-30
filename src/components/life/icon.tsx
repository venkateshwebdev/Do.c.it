import Svg, { Path, Circle, Rect, Line, Polyline } from 'react-native-svg';
import { Image } from 'expo-image';
import definitions from '@/assets/icons/paths.json';
import metrics from '@/assets/icons/config.json';

export const ICON_METRICS = metrics;
const elements = { path: Path, circle: Circle, rect: Rect, line: Line, polyline: Polyline };
type Shape = { type: keyof typeof elements; attrs: Record<string, string | undefined> };
const paths = definitions as Record<string, Shape[]>;

// Shared 24 × 24 geometry scales with the canvas. Stroke controls line weight
// in viewBox units, so the same artwork stays proportional at every size.
export function Icon({
  name,
  size = ICON_METRICS.defaultSize,
  color = '#757579',
  stroke = ICON_METRICS.strokeWidth,
}: {
  name: string;
  size?: number;
  color?: string;
  stroke?: number;
}) {
  if (name === 'home')
    return (
      <Image
        source={require('@/assets/images/tabIcons/home.png')}
        style={{ width: size, height: size }}
        contentFit="contain"
        tintColor={color}
        aria-hidden={true}
      />
    );
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={true}
    >
      {(paths[name] || paths.layers).map((shape, index) => {
        const Element = elements[shape.type];
        return <Element key={index} {...shape.attrs} />;
      })}
    </Svg>
  );
}
