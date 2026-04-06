import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { Appbar, FAB, Chip, Divider } from 'react-native-paper';
import { router, useLocalSearchParams } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useGroupsStore } from '../../store/groupsStore';
import { useExpensesStore } from '../../store/expensesStore';
import { Expense } from '../../types';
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

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { currentGroup, currentMembers, fetchGroup } = useGroupsStore();
  const { expenses, loading, fetchExpenses } = useExpensesStore();
  const [activeTab, setActiveTab] = useState<'expenses' | 'summary'>('expenses');

  useEffect(() => {
    if (id) {
      fetchGroup(id);
      fetchExpenses(id);
    }
  }, [id]);

  const handleCopyInvite = async () => {
    if (!currentGroup) return;
    await Clipboard.setStringAsync(currentGroup.invite_code);
    Alert.alert('Copiado!', `Código: ${currentGroup.invite_code}`);
  };

  const handleShare = async () => {
    if (!currentGroup) return;
    await Share.share({
      message: `Entre no grupo "${currentGroup.name}"!\nCódigo: ${currentGroup.invite_code}\nBaixe o app Rachar Conta.`,
    });
  };

  const renderExpense = ({ item }: { item: Expense }) => (
    <TouchableOpacity
      style={styles.expenseCard}
      onPress={() => router.push(`/expenses/${item.id}`)}
    >
      <View style={styles.expenseIcon}>
        <Text style={styles.expenseIconText}>
          {CATEGORY_ICONS[item.category] ?? '📎'}
        </Text>
      </View>
      <View style={styles.expenseInfo}>
        <Text style={styles.expenseDesc} numberOfLines={1}>{item.description}</Text>
        <Text style={styles.expenseMeta}>
          {item.payer?.nickname} · {format(new Date(item.date), 'dd MMM', { locale: ptBR })}
        </Text>
      </View>
      <Text style={styles.expenseAmount}>
        {formatCurrency(item.amount, currentGroup?.currency)}
      </Text>
    </TouchableOpacity>
  );

  if (!currentGroup) {
    return (
      <View style={styles.loading}>
        <Text style={styles.loadingText}>Carregando...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.groupAvatar}>
          <Text style={styles.groupAvatarText}>
            {currentGroup.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.groupName}>{currentGroup.name}</Text>
        {currentGroup.description ? (
          <Text style={styles.groupDesc}>{currentGroup.description}</Text>
        ) : null}

        {/* Membros */}
        <View style={styles.membersRow}>
          {currentMembers.slice(0, 5).map((m) => (
            <View key={m.id} style={styles.memberChip}>
              <Text style={styles.memberChipText}>{m.nickname.charAt(0).toUpperCase()}</Text>
            </View>
          ))}
          {currentMembers.length > 5 && (
            <Text style={styles.membersMore}>+{currentMembers.length - 5}</Text>
          )}
          <TouchableOpacity onPress={() => router.push(`/groups/${id}/members`)}>
            <Text style={styles.manageMembersText}>Gerenciar</Text>
          </TouchableOpacity>
        </View>

        {/* Convite */}
        <View style={styles.inviteRow}>
          <TouchableOpacity style={styles.inviteButton} onPress={handleCopyInvite}>
            <Text style={styles.inviteCode}>{currentGroup.invite_code}</Text>
            <Text style={styles.inviteCopy}>Copiar código</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
            <Text style={styles.shareText}>Compartilhar</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Tabs */}
      <View style={styles.tabs}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'expenses' && styles.tabActive]}
          onPress={() => setActiveTab('expenses')}
        >
          <Text style={[styles.tabText, activeTab === 'expenses' && styles.tabTextActive]}>
            Despesas ({expenses.length})
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'summary' && styles.tabActive]}
          onPress={() => {
            setActiveTab('summary');
            router.push(`/groups/${id}/summary`);
          }}
        >
          <Text style={[styles.tabText, activeTab === 'summary' && styles.tabTextActive]}>
            Resumo / Saldo
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={renderExpense}
        contentContainerStyle={styles.list}
        refreshing={loading}
        onRefresh={() => id && fetchExpenses(id)}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>💸</Text>
            <Text style={styles.emptyTitle}>Sem despesas</Text>
            <Text style={styles.emptyText}>Adicione a primeira despesa do grupo</Text>
          </View>
        }
      />

      <FAB
        icon="plus"
        style={styles.fab}
        color="#fff"
        onPress={() => router.push(`/expenses/create?groupId=${id}`)}
        label="Despesa"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { color: colors.textSecondary },
  header: {
    backgroundColor: colors.surface,
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  groupAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  groupAvatarText: { fontSize: 28, fontWeight: '800', color: colors.primary },
  groupName: { fontSize: 22, fontWeight: '800', color: colors.text, textAlign: 'center' },
  groupDesc: { fontSize: 14, color: colors.textSecondary, marginTop: 4, textAlign: 'center' },
  membersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
    gap: 6,
  },
  memberChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  memberChipText: { fontSize: 14, fontWeight: '700', color: colors.primary },
  membersMore: { fontSize: 13, color: colors.textSecondary },
  manageMembersText: { fontSize: 13, color: colors.primary, fontWeight: '600', marginLeft: 4 },
  inviteRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    alignItems: 'center',
  },
  inviteButton: {
    flex: 1,
    backgroundColor: colors.primaryLight,
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
  },
  inviteCode: { fontSize: 18, fontWeight: '800', color: colors.primary, letterSpacing: 2 },
  inviteCopy: { fontSize: 11, color: colors.textSecondary, marginTop: 2 },
  shareButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  shareText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: { borderBottomColor: colors.primary },
  tabText: { fontSize: 14, color: colors.textSecondary, fontWeight: '600' },
  tabTextActive: { color: colors.primary },
  list: { padding: 16, paddingBottom: 100 },
  expenseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
    gap: 12,
  },
  expenseIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.divider,
    justifyContent: 'center',
    alignItems: 'center',
  },
  expenseIconText: { fontSize: 22 },
  expenseInfo: { flex: 1 },
  expenseDesc: { fontSize: 15, fontWeight: '600', color: colors.text },
  expenseMeta: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  expenseAmount: { fontSize: 16, fontWeight: '700', color: colors.text },
  empty: { alignItems: 'center', paddingTop: 60, gap: 8 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: 14, color: colors.textSecondary },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: colors.primary,
    borderRadius: 16,
  },
});
