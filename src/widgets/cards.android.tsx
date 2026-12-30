import { Column, Text } from '@expo/ui/jetpack-compose';
import { background, fillMaxSize, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';
import type { WidgetCard } from '@/data/widgets';
const Card = (props: WidgetCard) => {
  'widget';
  return (
    <Column
      verticalArrangement={{ spacedBy: 8 }}
      modifiers={[
        fillMaxSize(),
        background('#151518'),
        paddingAll(18),
        { $type: 'openURL', url: `docit://${props.path.slice(1)}` },
      ]}
    >
      <Text
        color="#FF6772"
        style={{ fontSize: 10, fontWeight: 'bold' }}
      >{`DOC.IT / ${props.eyebrow}`}</Text>
      <Text color="#FFFFFF" style={{ fontSize: 30, fontWeight: 'bold' }} maxLines={1}>
        {props.value}
      </Text>
      <Text color="#E3DFDB" style={{ fontSize: 12 }} maxLines={2}>
        {props.detail}
      </Text>
      <Text color="#A9A4A4" style={{ fontSize: 10 }}>
        {props.footer}
      </Text>
    </Column>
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
