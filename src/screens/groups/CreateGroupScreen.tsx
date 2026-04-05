import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TextInput, Button, HelperText, SegmentedButtons } from 'react-native-paper';
import { router } from 'expo-router';
import { useGroupsStore } from '../../store/groupsStore';
import { colors } from '../../theme/colors';

const schema = z.object({
  name: z.string().min(2, 'Nome muito curto').max(50),
  description: z.string().max(200).optional(),
  currency: z.string(),
  nickname: z.string().min(2, 'Nome muito curto').max(30),
});

type FormData = z.infer<typeof schema>;

const CURRENCIES = [
  { value: 'BRL', label: 'R$' },
  { value: 'USD', label: 'US$' },
  { value: 'EUR', label: '€' },
];

export default function CreateGroupScreen() {
  const { createGroup, loading } = useGroupsStore();

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { currency: 'BRL', nickname: '' },
  });

  const onSubmit = async (values: FormData) => {
    const groupId = await createGroup(
      values.name,
      values.description ?? '',
      values.currency,
      values.nickname,
    );
    if (groupId) {
      router.replace(`/groups/${groupId}`);
    } else {
      Alert.alert('Erro', 'Não foi possível criar o grupo.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.sectionTitle}>Informações do Grupo</Text>

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Nome do grupo"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.name}
                placeholder="Ex: Viagem para o nordeste"
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.name}>
                {errors.name?.message}
              </HelperText>
            </View>
          )}
        />

        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Descrição (opcional)"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={3}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
            </View>
          )}
        />

        <Text style={styles.label}>Moeda</Text>
        <Controller
          control={control}
          name="currency"
          render={({ field: { onChange, value } }) => (
            <SegmentedButtons
              value={value}
              onValueChange={onChange}
              buttons={CURRENCIES}
              style={styles.segmented}
            />
          )}
        />

        <Text style={styles.sectionTitle}>Seu perfil no grupo</Text>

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
                placeholder="Ex: João"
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
          Criar Grupo
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { padding: 20, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 16,
    marginBottom: 12,
  },
  field: { marginBottom: 4 },
  label: { fontSize: 14, fontWeight: '600', color: colors.textSecondary, marginBottom: 8 },
  segmented: { marginBottom: 16 },
  button: { marginTop: 24, borderRadius: 12, paddingVertical: 4 },
});
