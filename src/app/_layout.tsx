import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

export default function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: '#0B1220' }, headerTintColor: '#FFFFFF' }}>
        <Stack.Screen name="index" options={{ title: 'M0 Urdu render lab' }} />
      </Stack>
    </>
  );
}
