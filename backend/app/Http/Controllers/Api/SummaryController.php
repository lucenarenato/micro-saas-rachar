<?php

declare(strict_types=1);

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\GroupMember;
use App\Models\Settlement;
use App\Services\BalanceCalculatorService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SummaryController extends Controller
{
    public function __construct(private readonly BalanceCalculatorService $calculator) {}

    public function __invoke(Request $request, string $groupId): JsonResponse
    {
        abort_unless(
            GroupMember::where('group_id', $groupId)->where('user_id', $request->user()->id)->exists(),
            403,
        );

        $members     = GroupMember::where('group_id', $groupId)->get();
        $expenses    = Expense::where('group_id', $groupId)->with('splits')->get();
        $settlements = Settlement::where('group_id', $groupId)->get();

        $result = $this->calculator->calculate($expenses, $members, $settlements);

        return response()->json([
            'totalExpenses'   => $expenses->sum('amount'),
            'memberBalances'  => $result['balances'],
            'simplifiedDebts' => $result['transactions'],
        ]);
    }
}
