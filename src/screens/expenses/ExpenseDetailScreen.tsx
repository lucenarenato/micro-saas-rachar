import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Button, Divider } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import { useExpensesStore } from '../../store/expensesStore';
import { useGroupsStore } from '../../store/groupsStore';
import { formatCurrency } from '../../utils/calculations';
import { colors } from '../../theme/colors';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const CATEGORY_ICONS: Record<string, string> = {
  alimentacao: '🍽️',
  transporte: '🚗',
  hospedagem: '🏨',
  lazer: '🎉',
  compras: '🛍️',
  saude: '💊',
  outros: '📎',
};

export default function ExpenseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { expenses, deleteExpense, loading } = useExpensesStore();
  const { currentGroup } = useGroupsStore();

  const expense = expenses.find((e) => e.id === id);

  if (!expense) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Despesa não encontrada.</Text>
      </View>
    );
  }

  const handleDelete = () => {
    Alert.alert(
      'Excluir despesa',
      `Deseja excluir "${expense.description}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            await deleteExpense(expense.id, expense.group_id);
            router.back();
          },
        },
      ],
    );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.inner}>
      {/* Ícone e valor */}
      <View style={styles.hero}>
        <Text style={styles.heroIcon}>{CATEGORY_ICONS[expense.category] ?? '📎'}</Text>
        <Text style={styles.heroAmount}>
          {formatCurrency(expense.amount, currentGroup?.currency)}
        </Text>
        <Text style={styles.heroDesc}>{expense.description}</Text>
        <Text style={styles.heroMeta}>
          {format(new Date(expense.date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR })}
        </Text>
      </View>

      <Divider style={styles.divider} />

      {/* Quem pagou */}
      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Pago por</Text>
        <Text style={styles.sectionValue}>{expense.payer?.nickname ?? '—'}</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Divisão</Text>
        <Text style={styles.sectionValue}>
          {expense.split_type === 'equal' ? 'Igualmente' : 'Personalizado'}
        </Text>
      </View>

      {/* Detalhes dos splits */}
      {expense.splits && expense.splits.length > 0 && (
        <View style={styles.splitsBox}>
          <Text style={styles.splitsTitle}>Como foi dividido</Text>
          {expense.splits.map((split) => (
            <View key={split.id} style={styles.splitRow}>
              <Text style={styles.splitName}>{split.member?.nickname ?? split.member_id}</Text>
              <Text style={styles.splitAmount}>
                {formatCurrency(split.amount, currentGroup?.currency)}
              </Text>
            </View>
          ))}
        </View>
      )}

      {expense.notes ? (
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Observações</Text>
          <Text style={styles.sectionValue}>{expense.notes}</Text>
        </View>
      ) : null}

      <Divider style={styles.divider} />

      <Button
        mode="outlined"
        onPress={handleDelete}
        loading={loading}
        textColor={colors.danger}
        style={styles.deleteButton}
      >
        Excluir despesa
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { padding: 24, paddingBottom: 48 },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: colors.textSecondary },
  hero: { alignItems: 'center', paddingVertical: 24 },
  heroIcon: { fontSize: 56, marginBottom: 12 },
  heroAmount: { fontSize: 36, fontWeight: '800', color: colors.text },
  heroDesc: { fontSize: 18, color: colors.textSecondary, marginTop: 4 },
  heroMeta: { fontSize: 13, color: colors.textSecondary, marginTop: 8 },
  divider: { marginVertical: 16, backgroundColor: colors.divider },
  section: { marginBottom: 16 },
  sectionLabel: { fontSize: 12, fontWeight: '700', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5 },
  sectionValue: { fontSize: 16, color: colors.text, marginTop: 4 },
  splitsBox: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  splitsTitle: { fontSize: 13, fontWeight: '700', color: colors.textSecondary, marginBottom: 12 },
  splitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  splitName: { fontSize: 15, color: colors.text },
  splitAmount: { fontSize: 15, fontWeight: '700', color: colors.text },
  deleteButton: { borderColor: colors.danger, borderRadius: 12 },
});
