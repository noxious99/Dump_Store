const iouRepository = require('../db/iou');
const expenseRepository = require('../db/expense');
const expenseService = require('./expenseServices');

// Category used when a borrowed-IOU repayment is mirrored into the expense
// ledger via the cash-flow bridge.
const IOU_EXPENSE_CATEGORY = 'Loan Repayment';

// Mirror a settlement payment into the expense/income ledger.
// 'lent'    → the money came back to the user → record as income.
// 'borrowed'→ the user paid someone back        → record as expense.
// Bridge only: an IOU is not itself a budget line, so this is opt-in per settle.
const recordIouCashFlow = async (userId, iou, amount, paidOn) => {
    if (iou.type === 'lent') {
        const record = await expenseService.addIncome(
            userId, amount, `Repayment from ${iou.counterpartyName}`, iou.note || '',
            paidOn ? new Date(paidOn) : undefined
        );
        return { kind: 'income', record };
    }
    const category = await expenseRepository.findOrCreateCategory(userId, IOU_EXPENSE_CATEGORY);
    const record = await expenseService.addExpense(
        userId, amount, category._id, `Repaid ${iou.counterpartyName}`, paidOn ? new Date(paidOn) : undefined
    );
    return { kind: 'expense', record };
};


// ── Internal helpers ─────────────────────────────────────

const computeStatus = (amount, amountPaid) => {
    if ((amountPaid || 0) <= 0) return 'pending';
    if (amountPaid >= amount) return 'settled';
    return 'partial';
};

// The repository reads with .lean(), and there's no mongoose-lean-virtuals
// plugin, so the schema's `amountRemaining` / `isOverdue` virtuals are dropped.
// The client treats both as guaranteed, so recompute them here to match the
// schema definitions exactly. (Full-document paths via toJSON already carry them.)
const withVirtuals = (iou) => {
    if (!iou) return iou;
    const closed = iou.status === 'settled' || iou.status === 'cancelled';
    return {
        ...iou,
        amountRemaining: Math.max(iou.amount - (iou.amountPaid || 0), 0),
        isOverdue: !closed && iou.expectedPaybackDate
            ? new Date(iou.expectedPaybackDate) < new Date()
            : false,
    };
};


// ── CRUD ─────────────────────────────────────────────────

const createIou = async (userId, payload) => {
    const { counterpartyName, type, amount } = payload;
    if (!counterpartyName || !type || !amount) {
        throw new Error("counterpartyName, type and amount are required");
    }
    if (amount <= 0) throw new Error("amount must be greater than 0");

    const data = {
        userId,
        counterpartyName: counterpartyName.trim(),
        counterpartyPhone: payload.counterpartyPhone,
        type,
        amount,
        amountPaid: 0,
        currency: payload.currency,
        transactionDate: payload.transactionDate,
        expectedPaybackDate: payload.expectedPaybackDate,
        note: payload.note,
        status: 'pending',
    };
    const iou = await iouRepository.insertIou(data);
    return iou.toJSON();
};

const getUserIous = async (userId, filters) => {
    const ious = await iouRepository.findIousByUser(userId, filters);
    return { ious: ious.map(withVirtuals) };
};

const getIou = async (userId, iouId) => {
    const iou = await iouRepository.findIouByIdForUser(iouId, userId);
    if (!iou) throw new Error("IOU not found");
    return iou.toJSON();
};

const updateIou = async (userId, iouId, updates) => {
    // Fields safe to patch. Payment progression flows through settleIou instead.
    const allowed = [
        'counterpartyName', 'counterpartyPhone', 'type', 'amount', 'currency',
        'transactionDate', 'expectedPaybackDate', 'note',
    ];
    const payload = {};
    for (const key of allowed) {
        if (updates[key] !== undefined) payload[key] = updates[key];
    }
    if (payload.amount !== undefined && payload.amount <= 0) {
        throw new Error("amount must be greater than 0");
    }

    // If amount changed, re-evaluate status against the existing amountPaid.
    if (payload.amount !== undefined) {
        const existing = await iouRepository.findIouByIdForUser(iouId, userId);
        if (!existing) throw new Error("IOU not found");
        if (existing.status !== 'cancelled') {
            payload.status = computeStatus(payload.amount, existing.amountPaid);
            if (payload.status !== 'settled') payload.actualPaybackDate = null;
        }
    }

    const iou = await iouRepository.updateIouForUser(iouId, userId, payload);
    if (!iou) throw new Error("IOU not found");
    return withVirtuals(iou);
};

const deleteIou = async (userId, iouId) => {
    const iou = await iouRepository.deleteIouForUser(iouId, userId);
    if (!iou) throw new Error("IOU not found");
    return { message: "Deleted successfully" };
};


// ── State transitions ────────────────────────────────────

/**
 * Record a (possibly partial) settlement.
 *  - paidAmount omitted → settle in full
 *  - paidAmount < remaining → partial, status = 'partial'
 *  - paidAmount >= remaining → status = 'settled', stamp actualPaybackDate
 */
const settleIou = async (userId, iouId, { paidAmount, paidOn, recordCashFlow } = {}) => {
    const existing = await iouRepository.findIouByIdForUser(iouId, userId);
    if (!existing) throw new Error("IOU not found");
    if (existing.status === 'cancelled') throw new Error("Cannot settle a cancelled IOU");
    if (existing.status === 'settled') throw new Error("IOU is already settled");

    const remaining = Math.max(existing.amount - (existing.amountPaid || 0), 0);
    const requested = paidAmount !== undefined ? Number(paidAmount) : remaining;
    if (!(requested > 0)) throw new Error("Enter an amount greater than 0");
    // Never book more than was still owed, here or in the cash-flow record
    const settleBy = Math.min(requested, remaining);

    const nextPaid = (existing.amountPaid || 0) + settleBy;
    const nextStatus = computeStatus(existing.amount, nextPaid);

    const when = paidOn ? new Date(paidOn) : new Date();
    const update = {
        amountPaid: nextPaid,
        status: nextStatus,
        $push: { payments: { amount: settleBy, paidOn: when } },
    };
    if (nextStatus === 'settled') {
        update.actualPaybackDate = when;
    }

    const iou = await iouRepository.updateIouForUser(iouId, userId, update);

    // Optional cash-flow bridge: mirror the amount that actually moved into the
    // expense/income ledger. Reflects this exact payment (settleBy), so partial
    // payments record only what was paid. Failure here must not undo the settle.
    let cashFlow = null;
    if (recordCashFlow) {
        try {
            cashFlow = await recordIouCashFlow(userId, existing, settleBy, paidOn);
        } catch (error) {
            console.error('IOU cash-flow bridge failed:', error.message);
        }
    }

    return { iou: withVirtuals(iou), cashFlow };
};

const cancelIou = async (userId, iouId) => {
    const existing = await iouRepository.findIouByIdForUser(iouId, userId);
    if (!existing) throw new Error("IOU not found");
    if (existing.status === 'settled') throw new Error("Cannot cancel a settled IOU");

    const iou = await iouRepository.updateIouForUser(iouId, userId, { status: 'cancelled' });
    return withVirtuals(iou);
};


// ── Dashboard summary ────────────────────────────────────

const getDashboardSummary = async (userId) => {
    const [agg] = await iouRepository.getOutstandingSummary(userId);
    const totals = agg?.totals ?? [];
    const perPerson = agg?.perPerson ?? [];

    const owedToYou = totals.find(t => t._id === 'lent')?.amount ?? 0;
    const youOwe = totals.find(t => t._id === 'borrowed')?.amount ?? 0;
    const pendingCount = agg?.pending?.[0]?.value ?? 0;
    const overdueCount = agg?.overdue?.[0]?.value ?? 0;

    const people = perPerson
        .filter(p => p.net !== 0)
        .slice(0, 5)
        .map(p => ({
            name: p._id,
            initial: (p._id?.[0] ?? '?').toUpperCase(),
            net: p.net,
        }));

    return {
        youOwe,
        owedToYou,
        net: owedToYou - youOwe,
        pendingCount,
        overdueCount,
        people,
    };
};


module.exports = {
    createIou,
    getUserIous,
    getIou,
    updateIou,
    deleteIou,
    settleIou,
    cancelIou,
    getDashboardSummary,
};
