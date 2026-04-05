import { MemberBalance, DebtTransaction, GroupSummary, Expense, ExpenseSplit, GroupMember } from '../types';

/**
 * Calcula os saldos de cada membro com base nas despesas
 */
export function calculateMemberBalances(
  expenses: Expense[],
  members: GroupMember[],
): MemberBalance[] {
  const balanceMap: Record<string, MemberBalance> = {};

  members.forEach((m) => {
    balanceMap[m.id] = {
      memberId: m.id,
      nickname: m.nickname,
      totalPaid: 0,
      totalOwes: 0,
      netBalance: 0,
    };
  });

  expenses.forEach((expense) => {
    // Quem pagou recebe crédito
    if (balanceMap[expense.paid_by]) {
      balanceMap[expense.paid_by].totalPaid += expense.amount;
    }

    // Quem deve quanto
    const splits: ExpenseSplit[] = expense.splits ?? [];

    if (splits.length > 0) {
      splits.forEach((split) => {
        if (balanceMap[split.member_id]) {
          balanceMap[split.member_id].totalOwes += split.amount;
        }
      });
    } else if (expense.split_type === 'equal') {
      // Fallback: divisão igual se splits não estão carregados
      const share = expense.amount / members.length;
      members.forEach((m) => {
        if (balanceMap[m.id]) {
          balanceMap[m.id].totalOwes += share;
        }
      });
    }
  });

  // Calcular saldo líquido: positivo = a receber, negativo = deve
  Object.values(balanceMap).forEach((b) => {
    b.netBalance = b.totalPaid - b.totalOwes;
  });

  return Object.values(balanceMap);
}

/**
 * Algoritmo de simplificação de dívidas (Minimum Cash Flow)
 * Reduz o número de transações necessárias para acertar tudo
 */
export function simplifyDebts(balances: MemberBalance[]): DebtTransaction[] {
  const transactions: DebtTransaction[] = [];

  // Clonar saldos para não mutar o original
  const working = balances.map((b) => ({ ...b }));

  // Separar quem deve (negativo) e quem tem a receber (positivo)
  const debtors = working
    .filter((b) => b.netBalance < -0.01)
    .sort((a, b) => a.netBalance - b.netBalance); // mais devedor primeiro

  const creditors = working
    .filter((b) => b.netBalance > 0.01)
    .sort((a, b) => b.netBalance - a.netBalance); // maior credor primeiro

  let di = 0;
  let ci = 0;

  while (di < debtors.length && ci < creditors.length) {
    const debtor = debtors[di];
    const creditor = creditors[ci];

    const amount = Math.min(Math.abs(debtor.netBalance), creditor.netBalance);

    if (amount > 0.01) {
      transactions.push({
        fromMemberId: debtor.memberId,
        fromNickname: debtor.nickname,
        toMemberId: creditor.memberId,
        toNickname: creditor.nickname,
        amount: Math.round(amount * 100) / 100,
      });
    }

    debtor.netBalance += amount;
    creditor.netBalance -= amount;

    if (Math.abs(debtor.netBalance) < 0.01) di++;
    if (creditor.netBalance < 0.01) ci++;
  }

  return transactions;
}

/**
 * Gera um resumo completo do grupo
 */
export function buildGroupSummary(
  expenses: Expense[],
  members: GroupMember[],
): GroupSummary {
  const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
  const memberBalances = calculateMemberBalances(expenses, members);
  const simplifiedDebts = simplifyDebts(memberBalances);

  return { totalExpenses, memberBalances, simplifiedDebts };
}

/**
 * Gera splits iguais para uma despesa
 */
export function generateEqualSplits(
  amount: number,
  memberIds: string[],
): { member_id: string; amount: number }[] {
  if (memberIds.length === 0) return [];
  const base = Math.floor((amount / memberIds.length) * 100) / 100;
  const remainder = Math.round((amount - base * memberIds.length) * 100) / 100;

  return memberIds.map((id, index) => ({
    member_id: id,
    amount: index === 0 ? base + remainder : base,
  }));
}

/**
 * Valida splits customizados (soma deve ser igual ao total)
 */
export function validateCustomSplits(
  total: number,
  splits: { amount: number }[],
): boolean {
  const sum = splits.reduce((acc, s) => acc + s.amount, 0);
  return Math.abs(sum - total) < 0.01;
}

/**
 * Formata valor monetário
 */
export function formatCurrency(value: number, currency = 'BRL'): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
  }).format(value);
}
