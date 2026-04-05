import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from 'react-native';
import { FAB } from 'react-native-paper';
import { router } from 'expo-router';
import { useGroupsStore } from '../../store/groupsStore';
import { Group } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { colors } from '../../theme/colors';

export default function GroupsListScreen() {
  const { groups, loading, fetchGroups } = useGroupsStore();

  useEffect(() => {
    fetchGroups();
  }, []);

  const onPressGroup = (group: Group) => {
    router.push(`/groups/${group.id}`);
  };

  const renderItem = ({ item }: { item: Group }) => (
    <TouchableOpacity style={styles.card} onPress={() => onPressGroup(item)}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {item.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.cardInfo}>
          <Text style={styles.cardName} numberOfLines={1}>{item.name}</Text>
          <Text style={styles.cardMembers}>
            {item.members?.length ?? 0} membro(s)
          </Text>
        </View>
        <Text style={styles.cardCurrency}>{item.currency}</Text>
      </View>
      {item.description ? (
        <Text style={styles.cardDescription} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={fetchGroups} />
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🧾</Text>
              <Text style={styles.emptyTitle}>Nenhum grupo ainda</Text>
              <Text style={styles.emptyText}>
                Crie um grupo ou entre com um código de convite
              </Text>
              <TouchableOpacity
                style={styles.joinButton}
                onPress={() => router.push('/groups/join')}
              >
                <Text style={styles.joinButtonText}>Entrar com código</Text>
              </TouchableOpacity>
            </View>
          ) : null
        }
      />
      <FAB
        icon="plus"
        style={styles.fab}
        color="#fff"
        onPress={() => router.push('/groups/create')}
        label="Novo Grupo"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: 100 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '700', color: colors.primary },
  cardInfo: { flex: 1 },
  cardName: { fontSize: 16, fontWeight: '700', color: colors.text },
  cardMembers: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  cardCurrency: { fontSize: 12, color: colors.textSecondary, fontWeight: '600' },
  cardDescription: { fontSize: 13, color: colors.textSecondary, marginTop: 8 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 8 },
  emptyIcon: { fontSize: 56 },
  emptyTitle: { fontSize: 20, fontWeight: '700', color: colors.text },
  emptyText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  joinButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.primary,
  },
  joinButtonText: { color: colors.primary, fontWeight: '700', fontSize: 15 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: colors.primary,
    borderRadius: 16,
  },
});
