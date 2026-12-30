import { View } from 'react-native';
import type { RecapSection } from '@/data/recap';
import { Button } from './ui';
import { useGo } from './shell';

export function SectionRecapLink({ section, label }: { section: RecapSection; label: string }) {
  const go = useGo();
  return (
    <View style={{ alignSelf: 'flex-start' }}>
      <Button
        small
        variant="ghost"
        icon="upload"
        onPress={() => go(`/recap?section=${encodeURIComponent(section)}`)}
      >
        {label}
      </Button>
    </View>
  );
}
