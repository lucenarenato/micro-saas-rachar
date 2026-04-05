import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useForm, Controller, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { TextInput, Button, HelperText, SegmentedButtons } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useGroupsStore } from '../../store/groupsStore';
import { useExpensesStore } from '../../store/expensesStore';
import { generateEqualSplits, validateCustomSplits } from '../../utils/calculations';
import { ExpenseCategory } from '../../types';
import { colors } from '../../theme/colors';
import { format } from 'date-fns';

const schema = z.object({
  description: z.string().min(2, 'Descrição muito curta').max(100),
  amount: z
    .string()
    .min(1, 'Valor obrigatório')
    .refine((v) => !isNaN(parseFloat(v.replace(',', '.'))) && parseFloat(v.replace(',', '.')) > 0, {
      message: 'Valor inválido',
    }),
  paid_by: z.string().min(1, 'Selecione quem pagou'),
  split_type: z.enum(['equal', 'custom', 'percentage']),
  category: z.string(),
  date: z.string(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const CATEGORIES: { value: ExpenseCategory; label: string; icon: string }[] = [
  { value: 'alimentacao', label: 'Alimentação', icon: '🍽️' },
  { value: 'transporte', label: 'Transporte', icon: '🚗' },
  { value: 'hospedagem', label: 'Hospedagem', icon: '🏨' },
  { value: 'lazer', label: 'Lazer', icon: '🎉' },
  { value: 'compras', label: 'Compras', icon: '🛍️' },
  { value: 'saude', label: 'Saúde', icon: '💊' },
  { value: 'outros', label: 'Outros', icon: '📎' },
];

export default function CreateExpenseScreen() {
  const { groupId } = useLocalSearchParams<{ groupId: string }>();
  const { currentGroup, currentMembers, fetchGroup } = useGroupsStore();
  const { createExpense, loading } = useExpensesStore();

  const [customSplits, setCustomSplits] = useState<Record<string, string>>({});

  useEffect(() => {
    if (groupId && (!currentGroup || currentGroup.id !== groupId)) {
      fetchGroup(groupId);
    }
  }, [groupId]);

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      split_type: 'equal',
      category: 'outros',
      date: format(new Date(), 'yyyy-MM-dd'),
    },
  });

  const splitType = watch('split_type');
  const amountStr = watch('amount');

  // Inicializar splits customizados quando membros carregam
  useEffect(() => {
    if (currentMembers.length > 0) {
      const initial: Record<string, string> = {};
      currentMembers.forEach((m) => {
        initial[m.id] = '';
      });
      setCustomSplits(initial);
    }
  }, [currentMembers]);

  const onSubmit = async (values: FormData) => {
    if (!groupId) return;

    const amount = parseFloat(values.amount.replace(',', '.'));
    const memberIds = currentMembers.map((m) => m.id);

    let splitsPayload: { member_id: string; amount: number }[] | undefined;

    if (values.split_type === 'custom') {
      const parsed = currentMembers.map((m) => ({
        member_id: m.id,
        amount: parseFloat((customSplits[m.id] ?? '0').replace(',', '.')) || 0,
      }));
      if (!validateCustomSplits(amount, parsed)) {
        Alert.alert('Erro', 'A soma dos valores personalizados deve ser igual ao total.');
        return;
      }
      splitsPayload = parsed;
    }

    const ok = await createExpense(
      groupId,
      {
        description: values.description,
        amount,
        paid_by: values.paid_by,
        split_type: values.split_type,
        category: values.category,
        date: values.date,
        notes: values.notes,
        splits: splitsPayload,
      },
      values.split_type === 'equal' ? memberIds : [],
    );

    if (ok) {
      router.back();
    } else {
      Alert.alert('Erro', 'Não foi possível salvar a despesa.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">

        {/* Descrição */}
        <Controller
          control={control}
          name="description"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Descrição"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={!!errors.description}
                placeholder="Ex: Jantar no restaurante"
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.description}>
                {errors.description?.message}
              </HelperText>
            </View>
          )}
        />

        {/* Valor */}
        <Controller
          control={control}
          name="amount"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label={`Valor (${currentGroup?.currency ?? 'BRL'})`}
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                keyboardType="decimal-pad"
                error={!!errors.amount}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
              <HelperText type="error" visible={!!errors.amount}>
                {errors.amount?.message}
              </HelperText>
            </View>
          )}
        />

        {/* Quem pagou */}
        <Text style={styles.label}>Quem pagou?</Text>
        <Controller
          control={control}
          name="paid_by"
          render={({ field: { onChange, value } }) => (
            <>
              <View style={styles.memberGrid}>
                {currentMembers.map((m) => (
                  <TouchableOpacity
                    key={m.id}
                    style={[
                      styles.memberOption,
                      value === m.id && styles.memberOptionSelected,
                    ]}
                    onPress={() => onChange(m.id)}
                  >
                    <Text style={[styles.memberOptionText, value === m.id && styles.memberOptionTextSelected]}>
                      {m.nickname}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              {errors.paid_by && (
                <Text style={styles.errorText}>{errors.paid_by.message}</Text>
              )}
            </>
          )}
        />

        {/* Como dividir */}
        <Text style={styles.label}>Como dividir?</Text>
        <Controller
          control={control}
          name="split_type"
          render={({ field: { onChange, value } }) => (
            <SegmentedButtons
              value={value}
              onValueChange={onChange}
              buttons={[
                { value: 'equal', label: 'Igualmente' },
                { value: 'custom', label: 'Personalizado' },
              ]}
              style={styles.segmented}
            />
          )}
        />

        {/* Splits customizados */}
        {splitType === 'custom' && (
          <View style={styles.customSplits}>
            <Text style={styles.customSplitsTitle}>
              Defina quanto cada um deve pagar:
            </Text>
            {currentMembers.map((m) => (
              <View key={m.id} style={styles.splitRow}>
                <Text style={styles.splitName}>{m.nickname}</Text>
                <TextInput
                  mode="outlined"
                  value={customSplits[m.id] ?? ''}
                  onChangeText={(v) =>
                    setCustomSplits((prev) => ({ ...prev, [m.id]: v }))
                  }
                  keyboardType="decimal-pad"
                  style={styles.splitInput}
                  dense
                  outlineColor={colors.border}
                  activeOutlineColor={colors.primary}
                  placeholder="0,00"
                />
              </View>
            ))}
            {amountStr && (
              <Text style={styles.splitTotal}>
                Total: {currentGroup?.currency}{' '}
                {parseFloat(amountStr.replace(',', '.') || '0').toFixed(2)} · Distribuído:{' '}
                {Object.values(customSplits)
                  .reduce((s, v) => s + (parseFloat(v.replace(',', '.')) || 0), 0)
                  .toFixed(2)}
              </Text>
            )}
          </View>
        )}

        {/* Categoria */}
        <Text style={styles.label}>Categoria</Text>
        <Controller
          control={control}
          name="category"
          render={({ field: { onChange, value } }) => (
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.value}
                  style={[
                    styles.categoryOption,
                    value === cat.value && styles.categoryOptionSelected,
                  ]}
                  onPress={() => onChange(cat.value)}
                >
                  <Text style={styles.categoryIcon}>{cat.icon}</Text>
                  <Text
                    style={[
                      styles.categoryLabel,
                      value === cat.value && styles.categoryLabelSelected,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        />

        {/* Data */}
        <Controller
          control={control}
          name="date"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Data (AAAA-MM-DD)"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
            </View>
          )}
        />

        {/* Notas */}
        <Controller
          control={control}
          name="notes"
          render={({ field: { onChange, value, onBlur } }) => (
            <View style={styles.field}>
              <TextInput
                label="Observações (opcional)"
                mode="outlined"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                multiline
                numberOfLines={2}
                outlineColor={colors.border}
                activeOutlineColor={colors.primary}
              />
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
          Salvar Despesa
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { padding: 20, paddingBottom: 48 },
  field: { marginBottom: 4 },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: { fontSize: 12, color: colors.danger, marginTop: 4 },
  segmented: { marginBottom: 8 },
  memberGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  memberOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  memberOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  memberOptionText: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  memberOptionTextSelected: { color: colors.primary },
  customSplits: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
  },
  customSplitsTitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 12 },
  splitRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 12 },
  splitName: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  splitInput: { width: 100 },
  splitTotal: { fontSize: 12, color: colors.primary, marginTop: 8, fontWeight: '600' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  categoryOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  categoryOptionSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  categoryIcon: { fontSize: 16 },
  categoryLabel: { fontSize: 13, color: colors.textSecondary, fontWeight: '600' },
  categoryLabelSelected: { color: colors.primary },
  button: { marginTop: 24, borderRadius: 12, paddingVertical: 4 },
});
