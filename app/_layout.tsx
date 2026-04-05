import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { PaperProvider, MD3LightTheme } from 'react-native-paper';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { supabase } from '../src/lib/supabase';
import { useAuthStore } from '../src/store/authStore';
import { colors } from '../src/theme/colors';

const theme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: colors.primary,
    background: colors.background,
    surface: colors.surface,
  },
};

export default function RootLayout() {
  const { setSession, session, initialized } = useAuthStore();

  useEffect(() => {
    // Escutar mudanças de sessão
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
    });

    // Carregar sessão inicial
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (!initialized) return null; // splash enquanto inicializa

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <PaperProvider theme={theme}>
        <StatusBar style="auto" />
        <Stack screenOptions={{ headerShown: false }}>
          {session ? (
            // Usuário logado
            <Stack.Screen name="(tabs)" />
          ) : (
            // Usuário não logado
            <Stack.Screen name="(auth)" />
          )}
          <Stack.Screen name="groups/[id]/index" options={{ headerShown: true, title: '' }} />
          <Stack.Screen name="groups/[id]/summary" options={{ headerShown: true, title: 'Resumo / Saldo' }} />
          <Stack.Screen name="groups/[id]/members" options={{ headerShown: true, title: 'Membros' }} />
          <Stack.Screen name="groups/create" options={{ headerShown: true, title: 'Novo Grupo' }} />
          <Stack.Screen name="groups/join" options={{ headerShown: true, title: 'Entrar em Grupo' }} />
          <Stack.Screen name="expenses/create" options={{ headerShown: true, title: 'Nova Despesa' }} />
          <Stack.Screen name="expenses/[id]" options={{ headerShown: true, title: 'Despesa' }} />
        </Stack>
      </PaperProvider>
    </GestureHandlerRootView>
  );
}
