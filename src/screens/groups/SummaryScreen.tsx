import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Button, Portal, Modal, TextInput } from 'react-native-paper';
import { useLocalSearchParams } from 'expo-router';
import { useGroupsStore } from '../../store/groupsStore';
import { useExpensesStore } from '../../store/expensesStore';
import { buildGroupSummary, formatCurrency } from '../../utils/calculations';
import { DebtTransaction, GroupSummary, MemberBalance } from '../../types';
import { colors } from '../../theme/colors';

export default function SummaryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentGroup, currentMembers } = useGroupsStore();
  const { expenses, settlements, fetchExpenses, fetchSettlements, createSettlement } =
    useExpensesStore();

  const [summary, setSummary] = useState<GroupSummary | null>(null);
  const [settleModal, setSettleModal] = useState(false);
  const [selectedDebt, setSelectedDebt] = useState<DebtTransaction | null>(null);
  const [settleNotes, setSettleNotes] = useState('');
  const [settling, setSettling] = useState(false);

  useEffect(() => {
    if (id) {
      fetchExpenses(id);
      fetchSettlements(id);
    }
  }, [id]);

  useEffect(() => {
    if (currentMembers.length > 0 && expenses.length >= 0) {
      const s = buildGroupSummary(expenses, currentMembers);
      setSummary(s);
    }
  }, [expenses, currentMembers]);

  const handleSettle = (debt: DebtTransaction) => {
    setSelectedDebt(debt);
    setSettleModal(true);
  };

  const confirmSettle = async () => {
    if (!selectedDebt || !id) return;
    setSettling(true);

    const ok = await createSettlement(
      id,
      selectedDebt.fromMemberId,
      selectedDebt.toMemberId,
      selectedDebt.amount,
      settleNotes,
    );

    setSettling(false);
    setSettleModal(false);
    setSettleNotes('');
    setSelectedDebt(null);

    if (ok) {
      await fetchExpenses(id);
      Alert.alert('✅ Acerto registrado!', 'O saldo foi atualizado.');
    }
  };

  const currency = currentGroup?.currency ?? 'BRL';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.inner}>

      {/* Resumo geral */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Resumo do Grupo</Text>
        <View style={styles.statRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>
              {formatCurrency(summary?.totalExpenses ?? 0, currency)}
            </Text>
            <Text style={styles.statLabel}>Total gasto</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{expenses.length}</Text>
            <Text style={styles.statLabel}>Despesas</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{currentMembers.length}</Text>
            <Text style={styles.statLabel}>Membros</Text>
          </View>
        </View>
      </View>

      {/* Saldo por membro */}
      <Text style={styles.sectionTitle}>Saldo por membro</Text>
      {summary?.memberBalances.map((b: MemberBalance) => (
        <View key={b.memberId} style={styles.balanceCard}>
          <View style={styles.balanceAvatar}>
            <Text style={styles.balanceAvatarText}>
              {b.nickname.charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.balanceInfo}>
            <Text style={styles.balanceName}>{b.nickname}</Text>
            <Text style={styles.balanceSub}>
              Pagou {formatCurrency(b.totalPaid, currency)} · Deve {formatCurrency(b.totalOwes, currency)}
            </Text>
          </View>
          <View style={styles.balanceRight}>
            <Text
              style={[
                styles.balanceNet,
                b.netBalance >= 0 ? styles.positive : styles.negative,
              ]}
            >
              {b.netBalance >= 0 ? '+' : ''}
              {formatCurrency(b.netBalance, currency)}
            </Text>
            <Text style={styles.balanceNetLabel}>
              {b.netBalance > 0.01
                ? 'a receber'
                : b.netBalance < -0.01
                ? 'deve'
                : 'zerado'}
            </Text>
          </View>
        </View>
      ))}

      {/* Quem paga quem */}
      {summary && summary.simplifiedDebts.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Quem paga quem</Text>
          <Text style={styles.debtsSubtitle}>
            Dívidas simplificadas para o menor número de transações:
          </Text>
          {summary.simplifiedDebts.map((debt, i) => (
            <View key={i} style={styles.debtCard}>
              <View style={styles.debtInfo}>
                <Text style={styles.debtText}>
                  <Text style={styles.debtName}>{debt.fromNickname}</Text>
                  {' paga '}
                  <Text style={styles.debtAmount}>
                    {formatCurrency(debt.amount, currency)}
                  </Text>
                  {' para '}
                  <Text style={styles.debtName}>{debt.toNickname}</Text>
                </Text>
              </View>
              <TouchableOpacity
                style={styles.settleButton}
                onPress={() => handleSettle(debt)}
              >
                <Text style={styles.settleButtonText}>Marcar pago</Text>
              </TouchableOpacity>
            </View>
          ))}
        </>
      )}

      {summary?.simplifiedDebts.length === 0 && (
        <View style={styles.allSettled}>
          <Text style={styles.allSettledIcon}>🎉</Text>
          <Text style={styles.allSettledText}>Tudo acertado!</Text>
          <Text style={styles.allSettledSub}>Não há dívidas pendentes no grupo.</Text>
        </View>
      )}

      {/* Histórico de acertos */}
      {settlements.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>Histórico de acertos</Text>
          {settlements.map((s) => (
            <View key={s.id} style={styles.settlementRow}>
              <Text style={styles.settlementText}>
                <Text style={styles.debtName}>{s.payer?.nickname}</Text>
                {' pagou '}
                <Text style={styles.debtAmount}>{formatCurrency(s.amount, currency)}</Text>
                {' para '}
                <Text style={styles.debtName}>{s.receiver?.nickname}</Text>
              </Text>
            </View>
          ))}
        </>
      )}

      {/* Modal para confirmar acerto */}
      <Portal>
        <Modal
          visible={settleModal}
          onDismiss={() => setSettleModal(false)}
          contentContainerStyle={styles.modal}
        >
          <Text style={styles.modalTitle}>Confirmar Acerto</Text>
          {selectedDebt && (
            <Text style={styles.modalDesc}>
              {selectedDebt.fromNickname} paga{' '}
              <Text style={{ fontWeight: '800', color: colors.primary }}>
                {formatCurrency(selectedDebt.amount, currency)}
              </Text>{' '}
              para {selectedDebt.toNickname}
            </Text>
          )}
          <TextInput
            label="Observação (opcional)"
            mode="outlined"
            value={settleNotes}
            onChangeText={setSettleNotes}
            style={styles.modalInput}
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
          />
          <Button
            mode="contained"
            onPress={confirmSettle}
            loading={settling}
            disabled={settling}
            buttonColor={colors.success}
            style={styles.modalButton}
          >
            Confirmar pagamento
          </Button>
          <Button
            mode="text"
            onPress={() => setSettleModal(false)}
            textColor={colors.textSecondary}
          >
            Cancelar
          </Button>
        </Modal>
      </Portal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { padding: 16, paddingBottom: 48 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 16 },
  statRow: { flexDirection: 'row', justifyContent: 'space-around' },
  stat: { alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '800', color: colors.primary },
  statLabel: { fontSize: 12, color: colors.textSecondary, marginTop: 4 },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 16,
    marginBottom: 8,
  },
  debtsSubtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 12 },
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    gap: 12,
  },
  balanceAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceAvatarText: { fontSize: 18, fontWeight: '700', color: colors.primary },
  balanceInfo: { flex: 1 },
  balanceName: { fontSize: 15, fontWeight: '700', color: colors.text },
  balanceSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  balanceRight: { alignItems: 'flex-end' },
  balanceNet: { fontSize: 16, fontWeight: '800' },
  balanceNetLabel: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  positive: { color: colors.positive },
  negative: { color: colors.negative },
  debtCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  debtInfo: { flex: 1 },
  debtText: { fontSize: 14, color: colors.text, lineHeight: 20 },
  debtName: { fontWeight: '700', color: colors.text },
  debtAmount: { fontWeight: '800', color: colors.primary },
  settleButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.success,
  },
  settleButtonText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  allSettled: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  allSettledIcon: { fontSize: 56 },
  allSettledText: { fontSize: 22, fontWeight: '800', color: colors.text },
  allSettledSub: { fontSize: 14, color: colors.textSecondary },
  settlementRow: {
    backgroundColor: colors.surface,
    borderRadius: 10,
    padding: 12,
    marginBottom: 6,
  },
  settlementText: { fontSize: 14, color: colors.textSecondary, lineHeight: 20 },
  modal: {
    backgroundColor: colors.surface,
    margin: 24,
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12 },
  modalDesc: { fontSize: 15, color: colors.textSecondary, lineHeight: 22, marginBottom: 16 },
  modalInput: { marginBottom: 16 },
  modalButton: { borderRadius: 12, marginBottom: 8 },
});
