import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { UI_FONT } from '@/ui/theme';

export default function RootLayout() {
  // Chrome font: the same bundled Noto Sans the renderer uses, so Android and iOS match.
  const [fontsLoaded, fontError] = useFonts({ [UI_FONT]: require('../../assets/fonts/noto-sans/NotoSans-Variable.ttf') });
  if (!fontsLoaded && !fontError) return null;
  return (
    <GestureHandlerRootView style={styles.root}>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: '#0B1220' }, headerTintColor: '#FFFFFF' }}>
        <Stack.Screen name="index" options={{ title: 'M0 Urdu render lab' }} />
        <Stack.Screen
          name="create"
          options={{ presentation: 'transparentModal', headerShown: false, animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
        />
        <Stack.Screen name="editor" options={{ headerShown: false }} />
      </Stack>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({ root: { flex: 1 } });
