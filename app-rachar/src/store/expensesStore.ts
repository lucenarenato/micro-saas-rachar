import { create } from 'zustand';
import { expensesApi, settlementsApi, summaryApi } from '../lib/api';
import { Expense, Settlement, GroupSummary } from '../types';

interface ExpensesState {
  expenses: Expense[];
  settlements: Settlement[];
  summary: GroupSummary | null;
  loading: boolean;
  error: string | null;

  fetchExpenses: (groupId: string) => Promise<void>;
  fetchSettlements: (groupId: string) => Promise<void>;
  createExpense: (
    groupId: string,
    data: {
      description: string;
      amount: number;
      paid_by: string;
      split_type: 'equal' | 'custom' | 'percentage';
      category: string;
      date: string;
      notes?: string;
      splits?: { member_id: string; amount: number }[];
    },
    memberIds: string[],
  ) => Promise<boolean>;
  updateExpense: (
    groupId: string,
    expenseId: string,
    data: Partial<Omit<Expense, 'id' | 'created_at' | 'updated_at'>>,
    splits?: { member_id: string; amount: number }[],
  ) => Promise<boolean>;
  deleteExpense: (expenseId: string, groupId: string) => Promise<void>;
  createSettlement: (
    groupId: string,
    payerId: string,
    receiverId: string,
    amount: number,
    notes?: string,
  ) => Promise<boolean>;
  fetchSummary: (groupId: string) => Promise<void>;
  clearError: () => void;
}

export const useExpensesStore = create<ExpensesState>((set, get) => ({
  expenses: [],
  settlements: [],
  summary: null,
  loading: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchExpenses: async (groupId) => {
    set({ loading: true, error: null });
    const { data, error } = await expensesApi.list(groupId);

    if (error) {
      set({ error, loading: false });
      return;
    }
    set({ expenses: data ?? [], loading: false });
  },

  fetchSettlements: async (groupId) => {
    const { data, error } = await settlementsApi.list(groupId);
    if (!error) {
      set({ settlements: data ?? [] });
    }
  },

  createExpense: async (groupId, data, _memberIds) => {
    set({ loading: true, error: null });

    const { error } = await expensesApi.create(groupId, data);

    if (error) {
      set({ error, loading: false });
      return false;
    }

    await get().fetchExpenses(groupId);
    set({ loading: false });
    return true;
  },

  updateExpense: async (groupId, expenseId, data, splits) => {
    set({ loading: true, error: null });

    const payload = splits ? { ...data, splits } : data;
    const { error } = await expensesApi.update(groupId, expenseId, payload);

    if (error) {
      set({ error, loading: false });
      return false;
    }

    await get().fetchExpenses(groupId);
    set({ loading: false });
    return true;
  },

  deleteExpense: async (expenseId, groupId) => {
    const { error } = await expensesApi.delete(groupId, expenseId);

    if (!error) {
      await get().fetchExpenses(groupId);
    } else {
      set({ error });
    }
  },

  createSettlement: async (groupId, payerId, receiverId, amount, notes) => {
    const { error } = await settlementsApi.create(groupId, {
      payer_id: payerId,
      receiver_id: receiverId,
      amount,
      notes,
    });

    if (error) {
      set({ error });
      return false;
    }

    await get().fetchSettlements(groupId);
    return true;
  },

  fetchSummary: async (groupId) => {
    const { data, error } = await summaryApi.get(groupId);
    if (!error && data) {
      set({ summary: data });
    }
  },
}));
