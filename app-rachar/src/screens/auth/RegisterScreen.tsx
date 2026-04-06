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
  full_name: z.string().min(2, 'Nome muito curto'),
  email: z.string().email('E-mail inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Senhas não coincidem',
  path: ['confirmPassword'],
});

type FormData = z.infer<typeof schema>;

export default function RegisterScreen() {
  const { setToken, fetchProfile } = useAuthStore();
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormData) => {
    const { data, error } = await authApi.register({
      full_name: values.full_name.trim(),
      email: values.email.trim().toLowerCase(),
      password: values.password,
      password_confirmation: values.confirmPassword,
    });
    if (error || !data) {
      Alert.alert('Erro ao cadastrar', error ?? 'Tente novamente.');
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
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Text style={styles.backText}>← Voltar</Text>
        </TouchableOpacity>

        <Text style={styles.title}>Criar Conta</Text>
        <Text style={styles.subtitle}>Grátis para sempre</Text>

        <Controller
          control={control}
          name="full_name"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Seu nome"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.full_name}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.full_name}>
                {errors.full_name?.message}
              </HelperText>
            </View>
          )}
        />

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

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Confirmar Senha"
                mode="outlined"
                secureTextEntry
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.confirmPassword}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.confirmPassword}>
                {errors.confirmPassword?.message}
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
          Cadastrar
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  back: { marginBottom: 24 },
  backText: { color: colors.primary, fontSize: 16 },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: colors.textSecondary,
    marginBottom: 32,
  },
  field: { marginBottom: 4 },
  button: { marginTop: 8, borderRadius: 12, paddingVertical: 4 },
});
