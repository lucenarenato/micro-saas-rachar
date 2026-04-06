import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Avatar, Divider } from 'react-native-paper';
import { router } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { colors } from '../../theme/colors';

const PLAN_LABELS: Record<string, string> = {
  free: 'Gratuito',
  pro: 'Pro 🚀',
  business: 'Business 💼',
};

export default function ProfileScreen() {
  const { profile, signOut } = useAuthStore();

  const handleSignOut = () => {
    Alert.alert('Sair', 'Deseja sair da conta?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: signOut },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.inner}>
      {/* Avatar */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {(profile?.full_name ?? profile?.email ?? '?').charAt(0).toUpperCase()}
          </Text>
        </View>
        <Text style={styles.name}>{profile?.full_name ?? 'Sem nome'}</Text>
        <Text style={styles.email}>{profile?.email}</Text>
        <View style={styles.planBadge}>
          <Text style={styles.planBadgeText}>
            Plano {PLAN_LABELS[profile?.plan ?? 'free']}
          </Text>
        </View>
      </View>

      <Divider style={styles.divider} />

      {/* Opções */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Conta</Text>
        <TouchableOpacity style={styles.option} onPress={() => router.push('/profile/edit')}>
          <Text style={styles.optionText}>Editar perfil</Text>
          <Text style={styles.optionArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.option} onPress={() => router.push('/profile/change-password')}>
          <Text style={styles.optionText}>Alterar senha</Text>
          <Text style={styles.optionArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <Divider style={styles.divider} />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Plano</Text>
        <View style={styles.option}>
          <View>
            <Text style={styles.optionText}>Plano atual</Text>
            <Text style={styles.optionSub}>{PLAN_LABELS[profile?.plan ?? 'free']}</Text>
          </View>
          {profile?.plan === 'free' && (
            <TouchableOpacity
              style={styles.upgradeButton}
              onPress={() => router.push('/upgrade')}
            >
              <Text style={styles.upgradeText}>Fazer upgrade</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.limitsBox}>
          <Text style={styles.limitItem}>
            ✅ Grupos: {profile?.plan === 'free' ? '3 máx.' : 'Ilimitado'}
          </Text>
          <Text style={styles.limitItem}>
            ✅ Despesas:{' '}
            {profile?.plan === 'free' ? '50/mês' : 'Ilimitado'}
          </Text>
          {profile?.plan !== 'free' && (
            <Text style={styles.limitItem}>✅ Exportação de dados</Text>
          )}
        </View>
      </View>

      <Divider style={styles.divider} />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Suporte</Text>
        <TouchableOpacity style={styles.option}>
          <Text style={styles.optionText}>Ajuda e FAQ</Text>
          <Text style={styles.optionArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.option}>
          <Text style={styles.optionText}>Política de Privacidade</Text>
          <Text style={styles.optionArrow}>›</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.option}>
          <Text style={styles.optionText}>Termos de Uso</Text>
          <Text style={styles.optionArrow}>›</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.signOutButton} onPress={handleSignOut}>
        <Text style={styles.signOutText}>Sair da conta</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  inner: { paddingBottom: 48 },
  avatarSection: { alignItems: 'center', paddingVertical: 32, backgroundColor: colors.surface },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarText: { fontSize: 36, fontWeight: '800', color: colors.primary },
  name: { fontSize: 22, fontWeight: '700', color: colors.text },
  email: { fontSize: 14, color: colors.textSecondary, marginTop: 4 },
  planBadge: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
  },
  planBadgeText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  divider: { backgroundColor: colors.divider, height: 1 },
  section: { paddingHorizontal: 20, paddingVertical: 16 },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  optionText: { fontSize: 15, color: colors.text },
  optionSub: { fontSize: 12, color: colors.textSecondary, marginTop: 2 },
  optionArrow: { fontSize: 20, color: colors.textSecondary },
  upgradeButton: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  upgradeText: { fontSize: 13, fontWeight: '700', color: '#fff' },
  limitsBox: {
    backgroundColor: colors.divider,
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    gap: 6,
  },
  limitItem: { fontSize: 14, color: colors.text },
  signOutButton: {
    marginHorizontal: 20,
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.danger,
    alignItems: 'center',
  },
  signOutText: { fontSize: 15, fontWeight: '700', color: colors.danger },
});
