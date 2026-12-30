import { createContext, useContext, useLayoutEffect } from 'react';

export type PageHeadingAction = { icon: string; label: string; onPress: () => void };
export type PageHeading = {
  title: string;
  subtitle: string;
  // A frequent task (add, start, save), never a second page-settings control.
  action?: PageHeadingAction;
  // Page-specific configuration lives inside the shared sliders sheet.
  secondaryAction?: PageHeadingAction;
};

// Each screen owns its provider, including screens preloaded by native tabs.
// Compact layouts put the page heading in the app bar instead of repeating it below.
export const CompactPageHeadingContext = createContext<{
  compact: boolean;
  register?: (heading: PageHeading | null) => void;
}>({ compact: false });
export const useCompactPageHeading = () => useContext(CompactPageHeadingContext).compact;

// Keep action.onPress stable with useCallback so publishing a header action
// does not repeat whenever the shell renders or the workout clock ticks.
export function usePageHeading(
  title: string,
  subtitle: string,
  action?: PageHeadingAction,
  secondaryAction?: PageHeadingAction,
) {
  const { compact, register } = useContext(CompactPageHeadingContext);
  const icon = action?.icon;
  const label = action?.label;
  const onPress = action?.onPress;
  const secondaryIcon = secondaryAction?.icon;
  const secondaryLabel = secondaryAction?.label;
  const secondaryPress = secondaryAction?.onPress;
  useLayoutEffect(() => {
    if (!register) return;
    register({
      title,
      subtitle,
      secondaryAction:
        secondaryIcon && secondaryLabel && secondaryPress
          ? { icon: secondaryIcon, label: secondaryLabel, onPress: secondaryPress }
          : undefined,
      action: icon && label && onPress ? { icon, label, onPress } : undefined,
    });
    return () => register(null);
  }, [
    register,
    title,
    subtitle,
    icon,
    label,
    onPress,
    secondaryIcon,
    secondaryLabel,
    secondaryPress,
  ]);
  return compact;
}
