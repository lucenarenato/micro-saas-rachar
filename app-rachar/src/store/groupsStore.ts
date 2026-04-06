import { create } from 'zustand';
import { groupsApi } from '../lib/api';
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
    const { data, error } = await groupsApi.list();

    if (error) {
      set({ error, loading: false });
      return;
    }
    set({ groups: data ?? [], loading: false });
  },

  fetchGroup: async (id) => {
    set({ loading: true, error: null });
    const { data, error } = await groupsApi.get(id);

    if (error) {
      set({ error, loading: false });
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
    const { data, error } = await groupsApi.create({ name, description, currency, nickname });

    if (error) {
      set({ error, loading: false });
      return null;
    }
    await get().fetchGroups();
    set({ loading: false });
    return data?.id ?? null;
  },

  joinGroup: async (inviteCode, nickname) => {
    set({ loading: true, error: null });
    const { data, error } = await groupsApi.join({ invite_code: inviteCode, nickname });

    if (error) {
      set({ error, loading: false });
      return null;
    }
    await get().fetchGroups();
    set({ loading: false });
    return data?.group_member_id ?? null;
  },

  leaveGroup: async (groupId) => {
    set({ loading: true, error: null });
    const { error } = await groupsApi.leave(groupId);

    if (error) {
      set({ error, loading: false });
      return;
    }
    set((state) => ({
      groups: state.groups.filter((g) => g.id !== groupId),
      loading: false,
    }));
  },

  addExternalMember: async (groupId, nickname, email) => {
    set({ loading: true, error: null });
    const { error } = await groupsApi.addExternalMember(groupId, {
      nickname,
      external_email: email,
    });

    if (error) {
      set({ error, loading: false });
      return;
    }
    await get().fetchGroup(groupId);
    set({ loading: false });
  },

  removeMember: async (memberId) => {
    const groupId = get().currentGroup?.id;
    if (!groupId) return;

    const { error } = await groupsApi.removeMember(groupId, memberId);

    if (error) {
      set({ error });
      return;
    }
    await get().fetchGroup(groupId);
  },
}));
