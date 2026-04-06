export type Plan = 'free' | 'pro' | 'business';
export type MemberRole = 'admin' | 'member';
export type SplitType = 'equal' | 'custom' | 'percentage';
export type ExpenseCategory =
  | 'alimentacao'
  | 'transporte'
  | 'hospedagem'
  | 'lazer'
  | 'compras'
  | 'saude'
  | 'outros';

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  plan: Plan;
  groups_created: number;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  name: string;
  description: string | null;
  currency: string;
  invite_code: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // relações carregadas
  members?: GroupMember[];
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string | null;
  nickname: string;
  is_external: boolean;
  external_email: string | null;
  role: MemberRole;
  joined_at: string;
  // relação carregada
  profile?: Profile;
}

export interface Expense {
  id: string;
  group_id: string;
  description: string;
  amount: number;
  paid_by: string; // group_member id
  split_type: SplitType;
  category: ExpenseCategory;
  date: string;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  // relações carregadas
  payer?: GroupMember;
  splits?: ExpenseSplit[];
}

export interface ExpenseSplit {
  id: string;
  expense_id: string;
  member_id: string;
  amount: number;
  percentage: number | null;
  // relação carregada
  member?: GroupMember;
}

export interface Settlement {
  id: string;
  group_id: string;
  payer_id: string;
  receiver_id: string;
  amount: number;
  notes: string | null;
  settled_at: string;
  created_by: string | null;
  // relações carregadas
  payer?: GroupMember;
  receiver?: GroupMember;
}

// =============================================
// Tipos para cálculo de saldo
// =============================================

export interface MemberBalance {
  memberId: string;
  nickname: string;
  totalPaid: number;    // quanto pagou
  totalOwes: number;    // quanto deve ao total
  netBalance: number;   // positivo = a receber, negativo = deve
}

export interface DebtTransaction {
  fromMemberId: string;
  fromNickname: string;
  toMemberId: string;
  toNickname: string;
  amount: number;
}

export interface GroupSummary {
  totalExpenses: number;
  memberBalances: MemberBalance[];
  simplifiedDebts: DebtTransaction[];
}

// =============================================
// Tipos de formulários
// =============================================

export interface CreateGroupForm {
  name: string;
  description?: string;
  currency: string;
  nickname: string;
}

export interface AddMemberForm {
  nickname: string;
  email?: string;
}

export interface CreateExpenseForm {
  description: string;
  amount: string;
  paid_by: string;
  split_type: SplitType;
  category: ExpenseCategory;
  date: string;
  notes?: string;
  customSplits?: { member_id: string; amount: string }[];
  percentageSplits?: { member_id: string; percentage: string }[];
}

export interface SettlementForm {
  payer_id: string;
  receiver_id: string;
  amount: string;
  notes?: string;
}
