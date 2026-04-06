<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreExpenseRequest;
use App\Http\Resources\Api\ExpenseResource;
use App\Models\Expense;
use App\Models\ExpenseSplit;
use App\Models\GroupMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

class ExpenseController extends Controller
{
    public function index(Request $request, string $groupId): AnonymousResourceCollection
    {
        $this->assertMembership($request, $groupId);

        $expenses = Expense::where('group_id', $groupId)
            ->with(['payer', 'splits.member'])
            ->orderByDesc('date')
            ->get();

        return ExpenseResource::collection($expenses);
    }

    public function store(StoreExpenseRequest $request, string $groupId): JsonResponse
    {
        $this->assertMembership($request, $groupId);

        $expense = DB::transaction(function () use ($request, $groupId) {
            $expense = Expense::create([
                'group_id'    => $groupId,
                'description' => $request->description,
                'amount'      => $request->amount,
                'paid_by'     => $request->paid_by,
                'split_type'  => $request->split_type,
                'category'    => $request->category ?? 'outros',
                'date'        => $request->date,
                'notes'       => $request->notes,
                'created_by'  => $request->user()->id,
            ]);

            $splits = $this->resolveSplits($request, $expense->id, $groupId);

            if (! empty($splits)) {
                ExpenseSplit::insert($splits);
            }

            return $expense;
        });

        return response()->json(
            new ExpenseResource($expense->load(['payer', 'splits.member'])),
            201,
        );
    }

    public function update(Request $request, string $groupId, string $expenseId): JsonResponse
    {
        $this->assertMembership($request, $groupId);

        $expense = Expense::where('group_id', $groupId)->findOrFail($expenseId);

        abort_unless(
            $expense->created_by === $request->user()->id
                || GroupMember::where('group_id', $groupId)
                    ->where('user_id', $request->user()->id)
                    ->where('role', 'admin')
                    ->exists(),
            403,
        );

        $validated = $request->validate([
            'description' => ['sometimes', 'string', 'max:255'],
            'amount'      => ['sometimes', 'numeric', 'min:0.01'],
            'paid_by'     => ['sometimes', 'uuid', 'exists:group_members,id'],
            'split_type'  => ['sometimes', 'in:equal,custom,percentage'],
            'category'    => ['sometimes', 'string', 'max:50'],
            'date'        => ['sometimes', 'date_format:Y-m-d'],
            'notes'       => ['nullable', 'string', 'max:1000'],
            'splits'      => ['sometimes', 'array'],
            'splits.*.member_id' => ['required_with:splits', 'uuid', 'exists:group_members,id'],
            'splits.*.amount'    => ['required_with:splits', 'numeric', 'min:0'],
        ]);

        DB::transaction(function () use ($validated, $expense, $request, $groupId) {
            $expense->update($validated);

            if ($request->has('splits')) {
                ExpenseSplit::where('expense_id', $expense->id)->delete();
                $splits = $this->resolveSplits($request, $expense->id, $groupId);
                if (! empty($splits)) {
                    ExpenseSplit::insert($splits);
                }
            }
        });

        return response()->json(
            new ExpenseResource($expense->fresh()->load(['payer', 'splits.member'])),
        );
    }

    public function destroy(Request $request, string $groupId, string $expenseId): JsonResponse
    {
        $this->assertMembership($request, $groupId);

        $expense = Expense::where('group_id', $groupId)->findOrFail($expenseId);

        abort_unless(
            $expense->created_by === $request->user()->id
                || GroupMember::where('group_id', $groupId)
                    ->where('user_id', $request->user()->id)
                    ->where('role', 'admin')
                    ->exists(),
            403,
        );

        $expense->delete();

        return response()->json(null, 204);
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private function resolveSplits(Request $request, string $expenseId, string $groupId): array
    {
        if ($request->split_type === 'equal') {
            $members  = GroupMember::where('group_id', $groupId)->pluck('id')->toArray();
            $count    = count($members);

            if ($count === 0) {
                return [];
            }

            $share     = round((float) $request->amount / $count, 2);
            $remainder = round((float) $request->amount - ($share * $count), 2);

            return array_map(function (string $memberId, int $idx) use ($expenseId, $share, $remainder): array {
                return [
                    'id'         => \Illuminate\Support\Str::uuid()->toString(),
                    'expense_id' => $expenseId,
                    'member_id'  => $memberId,
                    'amount'     => $idx === 0 ? $share + $remainder : $share,
                    'percentage' => null,
                ];
            }, $members, array_keys($members));
        }

        if ($request->has('splits')) {
            return array_map(fn (array $s): array => [
                'id'         => \Illuminate\Support\Str::uuid()->toString(),
                'expense_id' => $expenseId,
                'member_id'  => $s['member_id'],
                'amount'     => $s['amount'],
                'percentage' => $s['percentage'] ?? null,
            ], $request->splits);
        }

        return [];
    }

    private function assertMembership(Request $request, string $groupId): void
    {
        abort_unless(
            GroupMember::where('group_id', $groupId)->where('user_id', $request->user()->id)->exists(),
            403,
        );
    }
}
