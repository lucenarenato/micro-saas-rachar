import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Expense, ExpenseSplit, Settlement, GroupSummary } from '../types';
import {
  buildGroupSummary,
  generateEqualSplits,
} from '../utils/calculations';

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
  computeSummary: (groupId: string) => void;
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
    const { data, error } = await supabase
      .from('expenses')
      .select(`
        *,
        payer:group_members!paid_by(id, nickname, user_id),
        splits:expense_splits(*, member:group_members(id, nickname))
      `)
      .eq('group_id', groupId)
      .order('date', { ascending: false });

    if (error) {
      set({ error: error.message, loading: false });
      return;
    }
    set({ expenses: (data as Expense[]) ?? [], loading: false });
  },

  fetchSettlements: async (groupId) => {
    const { data, error } = await supabase
      .from('settlements')
      .select(`
        *,
        payer:group_members!payer_id(id, nickname),
        receiver:group_members!receiver_id(id, nickname)
      `)
      .eq('group_id', groupId)
      .order('settled_at', { ascending: false });

    if (!error) {
      set({ settlements: (data as Settlement[]) ?? [] });
    }
  },

  createExpense: async (groupId, data, memberIds) => {
    set({ loading: true, error: null });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      set({ loading: false, error: 'Usuário não autenticado' });
      return false;
    }

    // Inserir despesa
    const { data: expense, error: expenseError } = await supabase
      .from('expenses')
      .insert({
        group_id: groupId,
        description: data.description,
        amount: data.amount,
        paid_by: data.paid_by,
        split_type: data.split_type,
        category: data.category,
        date: data.date,
        notes: data.notes ?? null,
        created_by: user.id,
      })
      .select()
      .single();

    if (expenseError) {
      set({ error: expenseError.message, loading: false });
      return false;
    }

    // Gerar splits
    let splits: { member_id: string; amount: number }[] = [];

    if (data.split_type === 'equal') {
      splits = generateEqualSplits(data.amount, memberIds);
    } else if (data.splits && data.splits.length > 0) {
      splits = data.splits;
    }

    if (splits.length > 0) {
      const splitRows: Omit<ExpenseSplit, 'id' | 'member'>[] = splits.map((s) => ({
        expense_id: (expense as Expense).id,
        member_id: s.member_id,
        amount: s.amount,
        percentage: null,
      }));

      const { error: splitError } = await supabase
        .from('expense_splits')
        .insert(splitRows);

      if (splitError) {
        set({ error: splitError.message, loading: false });
        return false;
      }
    }

    await get().fetchExpenses(groupId);
    set({ loading: false });
    return true;
  },

  updateExpense: async (expenseId, data, splits) => {
    set({ loading: true, error: null });

    const { error } = await supabase
      .from('expenses')
      .update({ ...data, updated_at: new Date().toISOString() })
      .eq('id', expenseId);

    if (error) {
      set({ error: error.message, loading: false });
      return false;
    }

    if (splits && splits.length > 0) {
      // Deletar splits antigos e inserir novos
      await supabase.from('expense_splits').delete().eq('expense_id', expenseId);
      await supabase.from('expense_splits').insert(
        splits.map((s) => ({
          expense_id: expenseId,
          member_id: s.member_id,
          amount: s.amount,
          percentage: null,
        })),
      );
    }

    const groupId = data.group_id;
    if (groupId) await get().fetchExpenses(groupId);
    set({ loading: false });
    return true;
  },

  deleteExpense: async (expenseId, groupId) => {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', expenseId);

    if (!error) {
      await get().fetchExpenses(groupId);
    } else {
      set({ error: error.message });
    }
  },

  createSettlement: async (groupId, payerId, receiverId, amount, notes) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const { error } = await supabase.from('settlements').insert({
      group_id: groupId,
      payer_id: payerId,
      receiver_id: receiverId,
      amount,
      notes: notes ?? null,
      created_by: user.id,
    });

    if (error) {
      set({ error: error.message });
      return false;
    }

    await get().fetchSettlements(groupId);
    return true;
  },

  computeSummary: (groupId) => {
    // Importamos a store de grupos para pegar membros
    // Chamado após fetchExpenses + membros disponíveis
    const { expenses } = get();
    // Os membros são passados externamente via hook
    // Esse método é sobrescrito no hook useGroupSummary
    void groupId;
    set({ summary: null });
  },
}));
