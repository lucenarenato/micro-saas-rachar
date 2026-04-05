import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { FAB, Portal, Modal, TextInput, Button } from 'react-native-paper';
import { useGroupsStore } from '../../store/groupsStore';
import { GroupMember } from '../../types';
import { colors } from '../../theme/colors';
import { supabase } from '../../lib/supabase';

export default function MembersScreen() {
  const { currentGroup, currentMembers, addExternalMember, removeMember, loading } =
    useGroupsStore();
  const [showAdd, setShowAdd] = useState(false);
  const [nickname, setNickname] = useState('');
  const [email, setEmail] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  React.useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id ?? null);
    });
  }, []);

  const handleAdd = async () => {
    if (!currentGroup || nickname.trim().length < 2) return;
    await addExternalMember(currentGroup.id, nickname.trim(), email.trim() || undefined);
    setNickname('');
    setEmail('');
    setShowAdd(false);
  };

  const handleRemove = (member: GroupMember) => {
    if (member.user_id === currentUserId) {
      Alert.alert('Atenção', 'Para sair do grupo use a opção "Sair do grupo".');
      return;
    }
    Alert.alert(
      'Remover membro',
      `Remover ${member.nickname} do grupo?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Remover', style: 'destructive', onPress: () => removeMember(member.id) },
      ],
    );
  };

  const renderMember = ({ item }: { item: GroupMember }) => (
    <View style={styles.memberRow}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.nickname.charAt(0).toUpperCase()}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.nickname}</Text>
        <Text style={styles.role}>
          {item.role === 'admin' ? '👑 Admin' : item.is_external ? '👤 Externo' : '✅ Membro'}
        </Text>
      </View>
      {item.user_id !== currentUserId && (
        <TouchableOpacity onPress={() => handleRemove(item)}>
          <Text style={styles.removeText}>Remover</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={currentMembers}
        keyExtractor={(item) => item.id}
        renderItem={renderMember}
        contentContainerStyle={styles.list}
      />

      <Portal>
        <Modal
          visible={showAdd}
          onDismiss={() => setShowAdd(false)}
          contentContainerStyle={styles.modal}
        >
          <Text style={styles.modalTitle}>Adicionar membro externo</Text>
          <Text style={styles.modalSubtitle}>
            Pessoa sem conta no app que participou das despesas.
          </Text>
          <TextInput
            label="Apelido / Nome"
            mode="outlined"
            value={nickname}
            onChangeText={setNickname}
            style={styles.input}
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
          />
          <TextInput
            label="E-mail (opcional)"
            mode="outlined"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            style={styles.input}
            outlineColor={colors.border}
            activeOutlineColor={colors.primary}
          />
          <Button
            mode="contained"
            onPress={handleAdd}
            loading={loading}
            disabled={loading || nickname.trim().length < 2}
            buttonColor={colors.primary}
            style={styles.addButton}
          >
            Adicionar
          </Button>
        </Modal>
      </Portal>

      <FAB
        icon="account-plus"
        style={styles.fab}
        color="#fff"
        onPress={() => setShowAdd(true)}
        label="Adicionar"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  list: { padding: 16, paddingBottom: 100 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: colors.primary },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: colors.text },
  role: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  removeText: { fontSize: 13, color: colors.danger, fontWeight: '600' },
  modal: {
    backgroundColor: colors.surface,
    margin: 24,
    borderRadius: 20,
    padding: 24,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: colors.textSecondary, marginBottom: 16 },
  input: { marginBottom: 12 },
  addButton: { borderRadius: 12, marginTop: 4 },
  fab: {
    position: 'absolute',
    bottom: 24,
    right: 24,
    backgroundColor: colors.primary,
    borderRadius: 16,
  },
});
