import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Group, GroupMember } from '../types';

interface GroupsState {
  groups: Group[];
  currentGroup: Group | null;
  currentMembers: GroupMember[];
  loading: boolean;
  error: string | null;

  fetchGroups: () => Promise<void>;
  fetchGroup: (id: string) => Promise<void>;
  createGroup: (
    name: string,
    description: string,
    currency: string,
    nickname: string,
  ) => Promise<string | null>;
  joinGroup: (inviteCode: string, nickname: string) => Promise<string | null>;
  leaveGroup: (groupId: string) => Promise<void>;
  addExternalMember: (groupId: string, nickname: string, email?: string) => Promise<void>;
  removeMember: (memberId: string) => Promise<void>;
  setCurrentGroup: (group: Group | null) => void;
  clearError: () => void;
}

export const useGroupsStore = create<GroupsState>((set, get) => ({
  groups: [],
  currentGroup: null,
  currentMembers: [],
  loading: false,
  error: null,

  setCurrentGroup: (group) => set({ currentGroup: group }),
  clearError: () => set({ error: null }),

  fetchGroups: async () => {
    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from('groups')
      .select(`
        *,
        members:group_members(
          *,
          profile:profiles(id, full_name, avatar_url, email)
        )
      `)
      .order('created_at', { ascending: false });

    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    set({ groups: (data as Group[]) ?? [], loading: false });
  },

  fetchGroup: async (id) => {
    set({ loading: true, error: null });
    const { data, error } = await supabase
      .from('groups')
      .select(`
        *,
        members:group_members(
          *,
          profile:profiles(id, full_name, avatar_url, email)
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    const group = data as Group;
    set({
      currentGroup: group,
      currentMembers: group.members ?? [],
      loading: false,
    });
  },

  createGroup: async (name, description, currency, nickname) => {
    set({ loading: true, error: null });
    const { data, error } = await supabase.rpc('create_group_with_admin', {
      p_name: name,
      p_description: description,
      p_currency: currency,
      p_nickname: nickname,
    });

    if (error) {
      set({ error: error.message, loading: false });
      return null;
    }
    await get().fetchGroups();
    set({ loading: false });
    return data as string;
  },

  joinGroup: async (inviteCode, nickname) => {
    set({ loading: true, error: null });
    const { data, error } = await supabase.rpc('join_group_by_invite', {
      p_invite_code: inviteCode,
      p_nickname: nickname,
    });

    if (error) {
      set({ error: error.message, loading: false });
      return null;
    }
    await get().fetchGroups();
    set({ loading: false });
    return data as string;
  },

  leaveGroup: async (groupId) => {
    set({ loading: true, error: null });
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('group_id', groupId)
      .eq('user_id', user.id);

    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    set((state) => ({
      groups: state.groups.filter((g) => g.id !== groupId),
      loading: false,
    }));
  },

  addExternalMember: async (groupId, nickname, email) => {
    set({ loading: true, error: null });
    const { error } = await supabase.from('group_members').insert({
      group_id: groupId,
      nickname,
      is_external: true,
      external_email: email ?? null,
      role: 'member',
    });

    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    await get().fetchGroup(groupId);
  },

  removeMember: async (memberId) => {
    const groupId = get().currentGroup?.id;
    const { error } = await supabase
      .from('group_members')
      .delete()
      .eq('id', memberId);

    if (error) {
      set({ error: error.message });
      return;
    }
    if (groupId) await get().fetchGroup(groupId);
  },
}));
