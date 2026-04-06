import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TextInput, Button, HelperText } from 'react-native-paper';
import { router } from 'expo-router';
import { authApi, tokenStorage } from '../../lib/api';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../theme/colors';

const schema = z.object({
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});

type FormData = z.infer<typeof schema>;

export default function LoginScreen() {
  const { setToken, fetchProfile } = useAuthStore();
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormData) => {
    const { data, error } = await authApi.login({
      email: values.email.trim().toLowerCase(),
      password: values.password,
    });
    if (error || !data) {
      Alert.alert('Erro ao entrar', error ?? 'Tente novamente.');
      return;
    }
    await tokenStorage.set(data.token);
    setToken(data.token);
    await fetchProfile();
    router.replace('/');
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Rachar Conta</Text>
        <Text style={styles.subtitle}>Divida despesas sem complicação</Text>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="E-mail"
                mode="outlined"
                keyboardType="email-address"
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.email}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.email}>
                {errors.email?.message}
              </HelperText>
            </View>
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Senha"
                mode="outlined"
                secureTextEntry
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.password}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.password}>
                {errors.password?.message}
              </HelperText>
            </View>
          )}
        />

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting}
          disabled={isSubmitting}
          style={styles.button}
          buttonColor={colors.primary}
        >
          Entrar
        </Button>

        <TouchableOpacity
          style={styles.link}
          onPress={() => router.push('/forgot-password')}
        >
          <Text style={styles.linkText}>Esqueci minha senha</Text>
        </TouchableOpacity>

        <View style={styles.separator}>
          <View style={styles.line} />
          <Text style={styles.separatorText}>ou</Text>
          <View style={styles.line} />
        </View>

        <TouchableOpacity
          style={styles.registerLink}
          onPress={() => router.push('/register')}
        >
          <Text style={styles.registerText}>
            Não tem conta?{' '}
            <Text style={styles.registerTextBold}>Cadastre-se grátis</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 40,
  },
  field: { marginBottom: 4 },
  button: { marginTop: 8, borderRadius: 12, paddingVertical: 4 },
  link: { alignItems: 'center', marginTop: 16 },
  linkText: { color: colors.primary, fontSize: 14 },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
    gap: 12,
  },
  line: { flex: 1, height: 1, backgroundColor: colors.border },
  separatorText: { color: colors.textSecondary, fontSize: 14 },
  registerLink: { alignItems: 'center' },
  registerText: { color: colors.textSecondary, fontSize: 15 },
  registerTextBold: { color: colors.primary, fontWeight: '700' },
});
