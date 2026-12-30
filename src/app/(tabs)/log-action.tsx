import { Redirect } from 'expo-router';

// Native taps open QuickLog without selecting this route. Direct links safely
// return home instead of showing an empty tab.
export default function LogAction() {
  return <Redirect href="/(tabs)/tab-1" />;
}
