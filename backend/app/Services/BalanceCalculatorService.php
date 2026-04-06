<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\Expense;
use App\Models\GroupMember;
use App\Models\Settlement;
use Illuminate\Support\Collection;

class BalanceCalculatorService
{
    /**
     * @param  Collection<int, Expense>    $expenses
     * @param  Collection<int, GroupMember> $members
     * @param  Collection<int, Settlement>  $settlements
     * @return array{balances: array<int, array<string, mixed>>, transactions: array<int, array<string, mixed>>}
     */
    public function calculate(
        Collection $expenses,
        Collection $members,
        Collection $settlements,
    ): array {
        $balanceMap = [];

        foreach ($members as $member) {
            $balanceMap[$member->id] = [
                'memberId'   => $member->id,
                'nickname'   => $member->nickname,
                'totalPaid'  => 0.0,
                'totalOwes'  => 0.0,
                'netBalance' => 0.0,
            ];
        }

        foreach ($expenses as $expense) {
            if (isset($balanceMap[$expense->paid_by])) {
                $balanceMap[$expense->paid_by]['totalPaid'] += (float) $expense->amount;
            }

            $splits = $expense->relationLoaded('splits') ? $expense->splits : collect();

            if ($splits->isNotEmpty()) {
                foreach ($splits as $split) {
                    if (isset($balanceMap[$split->member_id])) {
                        $balanceMap[$split->member_id]['totalOwes'] += (float) $split->amount;
                    }
                }
            } elseif ($expense->split_type === 'equal' && $members->isNotEmpty()) {
                $share = (float) $expense->amount / $members->count();
                foreach ($members as $member) {
                    if (isset($balanceMap[$member->id])) {
                        $balanceMap[$member->id]['totalOwes'] += $share;
                    }
                }
            }
        }

        // Apply settlements: payer gets credit back, receiver owes less
        foreach ($settlements as $settlement) {
            if (isset($balanceMap[$settlement->payer_id])) {
                $balanceMap[$settlement->payer_id]['totalPaid'] += (float) $settlement->amount;
            }
            if (isset($balanceMap[$settlement->receiver_id])) {
                $balanceMap[$settlement->receiver_id]['totalOwes'] += (float) $settlement->amount;
            }
        }

        foreach ($balanceMap as &$b) {
            $b['netBalance'] = round($b['totalPaid'] - $b['totalOwes'], 2);
            $b['totalPaid']  = round($b['totalPaid'], 2);
            $b['totalOwes']  = round($b['totalOwes'], 2);
        }
        unset($b);

        $balances = array_values($balanceMap);

        return [
            'balances'     => $balances,
            'transactions' => $this->simplifyDebts($balances),
        ];
    }

    /**
     * Minimum Cash Flow algorithm — reduces number of transactions needed.
     *
     * @param  array<int, array<string, mixed>> $balances
     * @return array<int, array<string, mixed>>
     */
    private function simplifyDebts(array $balances): array
    {
        $transactions = [];

        $debtors   = array_values(array_filter($balances, fn ($b) => $b['netBalance'] < -0.01));
        $creditors = array_values(array_filter($balances, fn ($b) => $b['netBalance'] > 0.01));

        usort($debtors, fn ($a, $b) => $a['netBalance'] <=> $b['netBalance']);
        usort($creditors, fn ($a, $b) => $b['netBalance'] <=> $a['netBalance']);

        $di = 0;
        $ci = 0;

        while ($di < count($debtors) && $ci < count($creditors)) {
            $debtor   = &$debtors[$di];
            $creditor = &$creditors[$ci];

            $amount = min(abs($debtor['netBalance']), $creditor['netBalance']);

            if ($amount > 0.01) {
                $transactions[] = [
                    'fromMemberId'  => $debtor['memberId'],
                    'fromNickname'  => $debtor['nickname'],
                    'toMemberId'    => $creditor['memberId'],
                    'toNickname'    => $creditor['nickname'],
                    'amount'        => round($amount, 2),
                ];
            }

            $debtor['netBalance']   += $amount;
            $creditor['netBalance'] -= $amount;

            if (abs($debtor['netBalance']) < 0.01) {
                $di++;
            }

            if ($creditor['netBalance'] < 0.01) {
                $ci++;
            }
        }

        return $transactions;
    }
}
