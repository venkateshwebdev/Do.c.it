import { VStack, Text } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  foregroundColor,
  padding,
  widgetURL,
  lineLimit,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget } from 'expo-widgets';
import type { WidgetCard } from '@/data/widgets';
const Card = (props: WidgetCard) => {
  'widget';
  return (
    <VStack
      alignment="leading"
      spacing={8}
      modifiers={[
        containerBackground('#151518', 'widget'),
        padding({ all: 12 }),
        widgetURL(`docit://${props.path.slice(1)}`),
      ]}
    >
      <Text
        modifiers={[font({ size: 10, weight: 'bold' }), foregroundColor('#FF6772')]}
      >{`DOC.IT / ${props.eyebrow}`}</Text>
      <Text
        modifiers={[font({ size: 30, weight: 'bold' }), foregroundColor('#FFFFFF'), lineLimit(1)]}
      >
        {props.value}
      </Text>
      <Text modifiers={[font({ size: 12 }), foregroundColor('#E3DFDB'), lineLimit(2)]}>
        {props.detail}
      </Text>
      <Text modifiers={[font({ size: 10 }), foregroundColor('#A9A4A4')]}>{props.footer}</Text>
    </VStack>
  );
};
const initial: WidgetCard = {
  eyebrow: 'TODAY',
  value: 'Doc.it',
  detail: 'Enable widgets in Settings',
  footer: 'Do it. Document it.',
  path: '/widgets',
};
export const TodayWidget = createWidget('DocitToday', Card, initial);
export const FocusWidget = createWidget('DocitFocus', Card, { ...initial, eyebrow: 'FOCUS' });
export const MilestoneWidget = createWidget('DocitMilestone', Card, {
  ...initial,
  eyebrow: 'NEXT MILESTONE',
});
