export { default } from '@/components/app-tabs';

// The root stack can enter this group without going through index.tsx.
// Select the first pinned section for startup and nested deep-link history.
export const unstable_settings = { anchor: 'tab-1' };
