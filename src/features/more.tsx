import { View, Pressable, useWindowDimensions } from 'react-native';
import { useLife } from '@/data/store';
import { SECTIONS, tabOptions } from '@/data/navigation';
import { useGo } from '@/components/life/shell';
import { PageTitle, T, useTheme } from '@/components/life/ui';
import { Icon } from '@/components/life/icon';
export default function More() {
  const { C, S } = useTheme();
  const { state } = useLife();
  const go = useGo();
  const { width, fontScale } = useWindowDimensions();
  const narrow = width / fontScale < 340;
  const groups = [
    {
      title: 'Daily life',
      targets: ['overview', 'calendar', 'days-left', 'timeline', 'habits', 'goals', 'guilt'],
    },
    { title: 'Life & activity', targets: ['activities', 'money', 'focus', 'journal', 'gaming'] },
    { title: 'Tools', targets: ['recap', 'insights', 'notifications', 'widgets', 'trackers', 'assistant', 'settings'] },
  ];
  const custom = tabOptions(state.trackers).filter((o) => o.target.startsWith('tracker:'));
  return (
    <View style={S.stack}>
      <PageTitle
        title="More"
        subtitle="Everything else, in one place."
        headerSecondaryAction={{
          icon: 'grid',
          label: 'Customize tabs',
          onPress: () => go('/customize-tabs'),
        }}
      />
      {[
        ...groups.map((g) => ({
          title: g.title,
          items: g.targets.map((id) => SECTIONS.find((s) => s.target === id)!),
        })),
        ...(custom.length ? [{ title: 'Your trackers', items: custom }] : []),
      ].map((group) => (
        <View key={group.title} style={{ gap: 10 }}>
          <T
            color={C.muted}
            size={10}
            weight="600"
            style={{ paddingLeft: 2, letterSpacing: 1.5, textTransform: 'uppercase' }}
          >
            {group.title}
          </T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {group.items.map((o) => (
              <Pressable
                key={o.target}
                accessibilityRole="button"
                onPress={() => go(o.path)}
                style={[
                  S.card,
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexBasis: narrow ? '100%' : '47%',
                    flexGrow: 1,
                    gap: 10,
                    minHeight: 68,
                    padding: 14,
                  },
                ]}
              >
                <Icon name={o.icon} color={C.red} size={18} />
                <T size={13} weight="600" style={{ flex: 1 }}>
                  {o.label}
                </T>
                <Icon name="chevron-right" size={13} color={C.muted} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}
