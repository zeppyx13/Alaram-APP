import { Redirect } from 'expo-router';

// TODO: later check the stored auth token here and redirect to
// "/(auth)/login" when absent. For the UI foundation we go straight home.
export default function Index() {
  return <Redirect href="/(tabs)/home" />;
}
