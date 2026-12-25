const expenseService = require('./expenseServices');
const iouService = require('./iouService');

/**
 * Split a bill the user paid for: only their own share counts as spending, and
 * each other person becomes an IOU they owe back.
 *
 * IOUs are written first and rolled back if a later write fails, so a split is
 * never left half recorded.
 */
const splitBill = async (userId, { myShare, categoryId, note, date, people, currency }) => {
    const share = Number(myShare);
    if (!Number.isFinite(share) || share < 0) throw new Error('Your share is not valid');

    const others = (Array.isArray(people) ? people : [])
        .map((p) => ({ name: String(p?.name || '').trim(), amount: Number(p?.amount) }))
        .filter((p) => p.name);
    if (others.length === 0) throw new Error('Add at least one person to split with');
    if (others.length > 20) throw new Error('Split between 20 people at most');
    if (others.some((p) => !(p.amount > 0))) throw new Error('Everyone needs a share above 0');

    const created = [];
    try {
        for (const person of others) {
            const iou = await iouService.createIou(userId, {
                counterpartyName: person.name,
                type: 'lent',
                amount: person.amount,
                currency,
                transactionDate: date,
                note,
            });
            created.push(iou);
        }
        const expense = share > 0
            ? await expenseService.addExpense(userId, share, categoryId, note, date)
            : null;
        return { expense, ious: created };
    } catch (error) {
        await Promise.all(created.map((iou) => iouService.deleteIou(userId, iou._id).catch(() => {})));
        throw error;
    }
};

module.exports = { splitBill };
