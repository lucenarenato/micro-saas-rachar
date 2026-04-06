import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TextInput, Button, HelperText } from 'react-native-paper';
import { router } from 'expo-router';
import { useGroupsStore } from '../../store/groupsStore';
import { colors } from '../../theme/colors';

const schema = z.object({
  invite_code: z
    .string()
    .min(6, 'Código inválido')
    .max(12)
    .transform((v) => v.trim().toUpperCase()),
  nickname: z.string().min(2, 'Nome muito curto').max(30),
});

type FormData = z.infer<typeof schema>;

export default function JoinGroupScreen() {
  const { joinGroup, loading } = useGroupsStore();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (values: FormData) => {
    const groupId = await joinGroup(values.invite_code, values.nickname);
    if (groupId) {
      router.replace(`/groups/${groupId}`);
    } else {
      Alert.alert('Erro', 'Código inválido ou você já é membro deste grupo.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Text style={styles.icon}>🔗</Text>
        <Text style={styles.title}>Entrar em um Grupo</Text>
        <Text style={styles.subtitle}>
          Insira o código de convite compartilhado por alguém do grupo.
        </Text>

        <Controller
          control={control}
          name="invite_code"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Código de convite"
                mode="outlined"
                value={value}
                onChangeText={(t) => onChange(t.toUpperCase())}
                onBlur={onBlur}
                autoCapitalize="characters"
                error={!!errors.invite_code}
                placeholder="Ex: AB3F7C2D"
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.invite_code}>
                {errors.invite_code?.message}
              </HelperText>
            </View>
          )}
        />

        <Controller
          control={control}
          name="nickname"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Como quer ser chamado"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.nickname}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.nickname}>
                {errors.nickname?.message}
              </HelperText>
            </View>
          )}
        />

        <Button
          mode="contained"
          onPress={handleSubmit(onSubmit)}
          loading={isSubmitting || loading}
          disabled={isSubmitting || loading}
          style={styles.button}
          buttonColor={colors.primary}
        >
          Entrar no Grupo
        </Button>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 48 },
  icon: { fontSize: 48, textAlign: 'center', marginBottom: 16 },
  title: { fontSize: 24, fontWeight: '800', color: colors.text, textAlign: 'center' },
  subtitle: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
  },
  field: { marginBottom: 4 },
  button: { marginTop: 16, borderRadius: 12, paddingVertical: 4 },
});
