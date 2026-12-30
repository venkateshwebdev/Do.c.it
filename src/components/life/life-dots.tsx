import React, { memo, useMemo, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import type { LifeHorizon } from '@/data/types';
import { lifeDotRange } from '@/data/days-left';
import { Button, Card, IconButton, T, useTheme } from './ui';

const STEP = 9;
const ROWS_PER_BLOCK = 24;
const BLOCK_HEIGHT = STEP * ROWS_PER_BLOCK;
const circle = (x: number, y: number, radius: number) =>
  `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${radius * 2} 0a${radius} ${radius} 0 1 0 ${-radius * 2} 0`;

type DotRange = ReturnType<typeof lifeDotRange>;
const DotBlock = memo(function DotBlock({
  block,
  columns,
  width,
  range,
}: {
  block: number;
  columns: number;
  width: number;
  range: DotRange;
}) {
  const { C } = useTheme();
  const first = block * ROWS_PER_BLOCK * columns;
  const end = Math.min(range.totalDays, first + ROWS_PER_BLOCK * columns);
  const blockHeight = Math.ceil((end - first) / columns) * STEP;
  const paths = useMemo(() => {
    const result = { lived: '', remaining: '', today: '' };
    const inset = (width - columns * STEP) / 2;
    for (let index = first; index < end; index++) {
      const status =
        index < range.lived ? 'lived' : index === range.todayIndex ? 'today' : 'remaining';
      const position = index - first;
      result[status] += circle(
        inset + (position % columns) * STEP + STEP / 2,
        Math.floor(position / columns) * STEP + STEP / 2,
        status === 'today' ? 3.3 : 2.4,
      );
    }
    return result;
  }, [first, end, columns, width, range]);
  return (
    <View
      accessible
      accessibilityLabel={`Life days ${first + 1} to ${end} of ${range.totalDays}`}
      style={{
        position: 'absolute',
        top: block * BLOCK_HEIGHT,
        left: 0,
        right: 0,
        height: blockHeight,
      }}
    >
      <Svg width={width} height={blockHeight} aria-hidden={true}>
        <Path d={paths.lived} fill={C.red} />
        <Path d={paths.remaining} fill="none" stroke={C.subtle} strokeWidth={0.9} />
        <Path d={paths.today} fill={C.redSoft} stroke={C.red} strokeWidth={1.3} />
      </Svg>
    </View>
  );
});

export function LifeDotLegend() {
  const { C, S } = useTheme();
  return (
    <View style={S.wrap}>
      {[
        ['Lived', C.red, C.red],
        ['Today', C.redSoft, C.red],
        ['Ahead', 'transparent', C.subtle],
      ].map(([label, fill, stroke]) => (
        <View key={label} style={[S.row, { gap: 6, marginRight: 10 }]}>
          <View
            style={{
              width: 9,
              height: 9,
              borderRadius: 4.5,
              backgroundColor: fill,
              borderWidth: 1,
              borderColor: stroke,
            }}
          />
          <T size={11} color={C.muted}>
            {label}
          </T>
        </View>
      ))}
    </View>
  );
}

export const LifeDots = memo(function LifeDots({
  horizon,
  today,
  onOpenYearly,
}: {
  horizon: LifeHorizon;
  today: string;
  onOpenYearly: () => void;
}) {
  const { C, S } = useTheme();
  const { height } = useWindowDimensions();
  const viewportHeight = Math.max(220, Math.min(360, height * 0.45));
  const range = useMemo(() => lifeDotRange(horizon, today), [horizon, today]);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const initialized = useRef('');
  const [width, setWidth] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const columns = Math.max(1, Math.floor((width - 12) / STEP));
  const contentHeight = Math.ceil(range.totalDays / columns) * STEP;
  const blocks = Math.ceil(range.totalDays / (columns * ROWS_PER_BLOCK));
  const firstBlock = Math.max(0, Math.floor(scrollY / BLOCK_HEIGHT) - 1);
  const lastBlock = Math.min(blocks - 1, Math.ceil((scrollY + viewportHeight) / BLOCK_HEIGHT) + 1);
  const currentIndex = Math.min(range.totalDays - 1, range.lived);
  const jumpToNow = () => {
    const y = Math.max(
      0,
      Math.min(
        contentHeight - viewportHeight,
        Math.floor(currentIndex / columns) * STEP - viewportHeight / 2,
      ),
    );
    setScrollY(y);
    scroll.current?.scrollTo({ y, animated: false });
  };
  return (
    <Card style={{ gap: 16 }}>
      <View style={S.between}>
        <View style={{ flex: 1, gap: 3 }}>
          <T size={17} weight="700">
            Your life in days
          </T>
          <T size={12} color={C.muted}>
            One dot. One day. All of them.
          </T>
        </View>
        <IconButton name="target" label="Jump to current life position" onPress={jumpToNow} />
      </View>
      <View
        style={{ height: viewportHeight, overflow: 'hidden' }}
        onLayout={(event) => setWidth(Math.floor(event.nativeEvent.layout.width))}
      >
        {width > 0 && (
          <ScrollView
            ref={scroll}
            nestedScrollEnabled
            showsVerticalScrollIndicator
            accessibilityLabel="Life dots"
            accessibilityHint={`${range.lived.toLocaleString()} lived days, ${range.remaining.toLocaleString()} ahead. Scroll from your birthday to your chosen horizon.`}
            style={{ flex: 1 }}
            scrollEventThrottle={32}
            onScroll={(event) =>
              setScrollY(
                Math.max(
                  0,
                  Math.min(contentHeight - viewportHeight, event.nativeEvent.contentOffset.y),
                ),
              )
            }
            onContentSizeChange={() => {
              const key = `${columns}:${range.totalDays}:${viewportHeight}`;
              if (initialized.current !== key) {
                initialized.current = key;
                jumpToNow();
              }
            }}
          >
            {/* Keep one scrollable extent, but mount only nearby SVG blocks. This avoids
                nesting a vertical FlatList inside the page's vertical ScrollView. */}
            <View style={{ height: contentHeight }}>
              {Array.from({ length: Math.max(0, lastBlock - firstBlock + 1) }, (_, index) => (
                <DotBlock
                  key={firstBlock + index}
                  block={firstBlock + index}
                  columns={columns}
                  width={width}
                  range={range}
                />
              ))}
            </View>
          </ScrollView>
        )}
      </View>
      <LifeDotLegend />
      <T size={11} color={C.muted}>
        Scroll through every lived and remaining day.
      </T>
      <Button variant="secondary" icon="calendar" onPress={onOpenYearly}>
        Open yearly
      </Button>
    </Card>
  );
});
