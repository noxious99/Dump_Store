const { Expense, Income, MonthlyBudget, BudgetAllocation, Category, RecurringRule } = require('../Schemas/expenseSchema');


// ── Expense ──────────────────────────────────────────────

const insertExpense = async (userId, amount, categoryId, note, date, recurringRuleId, clientId) => {
    const data = { userId, amount, categoryId, note };
    if (clientId) data.clientId = clientId;
    if (date) data.date = date;
    if (recurringRuleId) data.recurringRuleId = recurringRuleId;
    return Expense.create(data);
};

const findExpenseByClientId = async (userId, clientId) => Expense.findOne({ userId, clientId });
const findIncomeByClientId = async (userId, clientId) => Income.findOne({ userId, clientId });

const deleteExpenseById = async (userId, expenseId) => {
    return Expense.findOneAndDelete({ userId, _id: expenseId });
};

const updateExpenseById = async (userId, expenseId, updateData) => {
    return Expense.findOneAndUpdate(
        { userId, _id: expenseId },
        { $set: updateData },
        { new: true, runValidators: true }
    );
};


// ── Income ───────────────────────────────────────────────

const insertIncome = async (userId, amount, source, note, extra = {}) => {
    // extra may carry createdAt + recurringRuleId for materialized records —
    // income has no date field, so month totals key off createdAt
    return Income.create({ userId, amount, source, note, ...extra });
};

const findIncomeRecordsInRange = async (userId, start, end) => {
    return Income.find({ userId, createdAt: { $gte: start, $lte: end } })
        .sort({ createdAt: -1 })
        .select('_id amount source note createdAt recurringRuleId');
};

// createdAt doubles as the income date. Mongoose treats it as immutable and
// drops it from updates, so a date change goes through the driver directly.
const updateIncomeById = async (userId, incomeId, { createdAt, ...updateData }) => {
    const updated = await Income.findOneAndUpdate(
        { userId, _id: incomeId },
        { $set: updateData },
        { new: true, runValidators: true }
    );
    if (!updated || !createdAt) return updated;
    await Income.collection.updateOne({ _id: updated._id }, { $set: { createdAt } });
    return Income.findById(updated._id);
};

const deleteIncomeById = async (userId, incomeId) => {
    return Income.findOneAndDelete({ userId, _id: incomeId });
};


// ── Recurring Rules ──────────────────────────────────────

const insertRecurringRule = async (ruleData) => {
    return RecurringRule.create(ruleData);
};

const findRecurringRulesByUser = async (userId) => {
    return RecurringRule.find({ userId }).populate('categoryId', 'name').sort({ createdAt: -1 });
};

const findRecurringRuleById = async (userId, ruleId) => {
    return RecurringRule.findOne({ _id: ruleId, userId });
};

const findDueRecurringRules = async (userId, now) => {
    return RecurringRule.find({ userId, isActive: true, nextRunDate: { $lte: now } });
};

// Atomically advance nextRunDate — only succeeds if no parallel request
// already claimed this run, so concurrent reads can't double-materialize.
const claimRecurringRun = async (ruleId, expectedNextRunDate, newNextRunDate) => {
    return RecurringRule.findOneAndUpdate(
        { _id: ruleId, nextRunDate: expectedNextRunDate },
        { $set: { nextRunDate: newNextRunDate } },
        { new: false }
    );
};

// Put the pointer back after a failed insert so the missed run is retried on
// the next read. Conditional on our own claim still being the latest one.
const releaseRecurringRun = async (ruleId, claimedNextRunDate, retryFrom) => {
    return RecurringRule.updateOne(
        { _id: ruleId, nextRunDate: claimedNextRunDate },
        { $set: { nextRunDate: retryFrom } }
    );
};

const updateRecurringRuleById = async (userId, ruleId, updateData) => {
    return RecurringRule.findOneAndUpdate(
        { _id: ruleId, userId },
        { $set: updateData },
        { new: true, runValidators: true }
    ).populate('categoryId', 'name');
};

const deleteRecurringRuleById = async (userId, ruleId) => {
    return RecurringRule.findOneAndDelete({ _id: ruleId, userId });
};

const findActiveRecurringRuleMatch = async (userId, categoryId, minAmount, maxAmount) => {
    return RecurringRule.findOne({
        userId,
        kind: 'expense',
        isActive: true,
        categoryId,
        amount: { $gte: minAmount, $lte: maxAmount },
    });
};

// Used by the "make it automatic?" detection: was there a similar expense
// in the given (previous-month) window?
const findSimilarExpenseInRange = async (userId, categoryId, minAmount, maxAmount, start, end) => {
    return Expense.findOne({
        userId,
        categoryId,
        amount: { $gte: minAmount, $lte: maxAmount },
        date: { $gte: start, $lte: end },
    });
};


// ── Monthly Budget ───────────────────────────────────────

const insertMonthlyBudget = async (budgetData) => {
    return MonthlyBudget.create(budgetData);
};

const findMonthlyBudget = async (userId, month, year) => {
    return MonthlyBudget.findOne({ userId, month, year });
};

// Most recent budget set before the given moment, for carrying it forward.
// Month names don't sort, so creation order stands in for calendar order.
const findLatestBudgetBefore = async (userId, before) => {
    return MonthlyBudget.findOne({ userId, createdAt: { $lt: before } }).sort({ createdAt: -1 });
};

const insertBudgetAllocations = async (rows) => {
    return BudgetAllocation.insertMany(rows);
};

const findBudgetById = async (budgetId) => {
    return MonthlyBudget.findById(budgetId);
};

const updateMonthlyBudget = async (userId, budgetId, updateData) => {
    return MonthlyBudget.findOneAndUpdate(
        { _id: budgetId, userId },
        updateData,
        { new: true, runValidators: true }
    );
};


// ── Budget Allocation ────────────────────────────────────

const insertBudgetAllocation = async (allocationData) => {
    const allocation = await BudgetAllocation.create(allocationData);
    return BudgetAllocation.findById(allocation._id).populate('categoryId', 'name');
};

const findBudgetAllocation = async (userId, budgetId, categoryId) => {
    return BudgetAllocation.findOne({ userId, budgetId, categoryId });
};

const findBudgetAllocationsByBudgetId = async (budgetId) => {
    return BudgetAllocation.find({ budgetId }).populate('categoryId', 'name');
};

const updateBudgetAllocation = async (userId, budgetId, categoryId, allocatedAmount) => {
    return BudgetAllocation.findOneAndUpdate(
        { userId, budgetId, categoryId },
        { allocatedAmount },
        { new: true, runValidators: true }
    ).populate('categoryId', 'name');
};


// ── Category ─────────────────────────────────────────────

// A category the user may log against: a default one or their own
const findCategoryById = async (userId, categoryId) => {
    return Category.findOne({
        _id: categoryId,
        $or: [{ isDefault: true }, { userId: null }, { userId }],
    }).select('name isDefault userId');
};

const findCategoriesForUser = async (userId) => {
    return Category.find({ $or: [{ isDefault: true }, { userId }] })
        .select('_id name isDefault')
        .sort({ isDefault: -1, createdAt: 1 });
};

const insertCategory = async (userId, name) => {
    return Category.create({ name, userId, isDefault: false });
};

const deleteCategoryForUser = async (userId, categoryId) => {
    return Category.findOneAndDelete({ _id: categoryId, userId, isDefault: false });
};

const findDefaultCategoryByName = async (name) => {
    return Category.findOne({ name, isDefault: true }).select('_id name');
};

// Move everything filed under one category to another before it is deleted
const reassignCategory = async (userId, fromId, toId) => {
    await Promise.all([
        Expense.updateMany({ userId, categoryId: fromId }, { $set: { categoryId: toId } }),
        RecurringRule.updateMany({ userId, categoryId: fromId }, { $set: { categoryId: toId } }),
        BudgetAllocation.deleteMany({ userId, categoryId: fromId }),
    ]);
};


// ── Search ───────────────────────────────────────────────

const searchExpenses = async (match, limit) => {
    return Expense.aggregate([
        { $match: match },
        { $facet: {
            rows: [
                { $sort: { date: -1, createdAt: -1 } },
                { $limit: limit },
                { $lookup: { from: 'categories', localField: 'categoryId', foreignField: '_id', as: 'category' } },
                { $unwind: { path: '$category', preserveNullAndEmptyArrays: true } },
                { $project: { amount: 1, note: 1, date: 1, createdAt: 1, recurringRuleId: 1, 'category._id': 1, 'category.name': 1 } },
            ],
            summary: [{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }],
        } },
    ]);
};

const searchIncome = async (match, limit) => {
    return Income.aggregate([
        { $match: match },
        { $facet: {
            rows: [
                { $sort: { createdAt: -1 } },
                { $limit: limit },
                { $project: { amount: 1, source: 1, note: 1, createdAt: 1, recurringRuleId: 1 } },
            ],
            summary: [{ $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }],
        } },
    ]);
};

// Resolve a category by name, preferring an existing default or the user's own;
// create a user-scoped one if none exists. Used by the IOU→cash-flow bridge so
// a repayment can be logged as an expense without forcing a category picker.
const findOrCreateCategory = async (userId, name) => {
    const existing = await Category.findOne({
        name,
        $or: [{ userId }, { userId: null }, { isDefault: true }],
    }).select('_id name');
    if (existing) return existing;
    return Category.create({ name, userId, isDefault: false });
};


module.exports = {
    insertExpense,
    findExpenseByClientId,
    findIncomeByClientId,
    deleteExpenseById,
    updateExpenseById,
    insertIncome,
    findIncomeRecordsInRange,
    updateIncomeById,
    deleteIncomeById,
    insertRecurringRule,
    findRecurringRulesByUser,
    findRecurringRuleById,
    findDueRecurringRules,
    claimRecurringRun,
    releaseRecurringRun,
    updateRecurringRuleById,
    deleteRecurringRuleById,
    findActiveRecurringRuleMatch,
    findSimilarExpenseInRange,
    insertMonthlyBudget,
    findMonthlyBudget,
    findLatestBudgetBefore,
    insertBudgetAllocations,
    findBudgetById,
    updateMonthlyBudget,
    insertBudgetAllocation,
    findBudgetAllocation,
    findBudgetAllocationsByBudgetId,
    updateBudgetAllocation,
    findCategoryById,
    findCategoriesForUser,
    insertCategory,
    deleteCategoryForUser,
    findDefaultCategoryByName,
    reassignCategory,
    searchExpenses,
    searchIncome,
    findOrCreateCategory,
};
