import { Redirect } from 'expo-router';
import { useLife } from '@/data/store';
export default function ActivityLink() {
  const { state, ready } = useLife();
  if (!ready) return null;
  const tracker = state.trackers.find((t) => t.templateId === 'badminton');
  return (
    <Redirect
      href={tracker ? { pathname: '/tracker/[id]', params: { id: tracker.id } } : '/activities'}
    />
  );
}
