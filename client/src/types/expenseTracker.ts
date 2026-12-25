export interface ExpenseRecord {
    _id: string;
    userId: string;
    amount: number;
    category: {
        _id: string,
        name: string
    };
    date: string;
    createdAt: string;
    updatedAt: string;
    note: string;
    // Present when the record was materialized from a recurring rule
    recurringRuleId?: string;
    // Server sets this on create when a similar expense existed last month
    recurringSuggestion?: boolean;
}

export interface ExpenseDetails {
    totalSpend?: {
        amount: number;
    };
    totalIncome?: {
        amount: number;
    };
    topCategory?: Array<{
        categoryId: string,
        name: string;
        amount: number;
    }>;
    expenseRecords?: ExpenseRecord[];
    incomeRecords?: IncomeRecord[];
    monthlyBudget: {
        _id: string,
        amount: number,
        alertThreshold: number,
        allocationCount: number
    };
    carryOverBudget?: CarryOverBudget | null;
    // Lazy-materialization result for this fetch (skipped = beyond backfill cap)
    recurring?: {
        materialized: number;
        skipped: number;
    };
}

export interface ExpensePayload {
    amount: number;
    categoryId: string;
    note: string;
    /** YYYY-MM-DD, or a full time for entries that waited for a connection. */
    date?: string;
    clientId?: string;
}

export interface IncomePayload {
    amount: number;
    source: string;
    note: string;
    date?: string; // YYYY-MM-DD; defaults to now on the server
    clientId?: string;
}

/** A bill the user paid for: their share is spending, the rest become IOUs. */
export interface SplitPayload {
    myShare: number;
    categoryId: string;
    note: string;
    date?: string;
    currency: string;
    people: { name: string; amount: number }[];
}

/** Last budget on record, offered as a one-tap start for a month without one. */
export interface CarryOverBudget {
    amount: number;
    month: string;
    year: string;
    allocationCount: number;
}

export interface SearchResult {
    expenses: ExpenseRecord[];
    incomes: IncomeRecord[];
    spendTotal: number;
    incomeTotal: number;
    count: number;
    limited: boolean;
}

export interface IncomeRecord {
    _id: string;
    amount: number;
    source: string;
    note?: string;
    createdAt: string;
    recurringRuleId?: string;
}

/** Either side of the ledger, for screens that show both. */
export type LedgerEntry =
    | { kind: 'expense'; record: ExpenseRecord }
    | { kind: 'income'; record: IncomeRecord };

/** Changes to a saved record; `group` is the category id or income source. */
export interface LedgerEdit {
    amount: number;
    note: string;
    group: string;
    date: string;
}

export interface BudgetAllocation {
    _id: string;
    budgetId: string;
    categoryId: string;
    categoryName: string;
    allocatedAmount: number;
    spent: number;
    remaining: number;
    // Server-computed row for a category with spending but no saved
    // allocation; editing it creates the real allocation.
    isVirtual?: boolean;
}

export interface TopCategoryItem {
    categoryId: string;
    name: string;
    amount: number;
}

export interface CategoryOption {
    _id: string;
    name: string;
    /** false = the user's own category */
    isDefault?: boolean;
}

export type AnalyticsRange = 'this-month' | 'last-month' | '3-months' | '6-months';

export interface AnalyticsCategory {
    categoryId: string;
    name: string;
    total: number;
    pct: number;
}

export interface AnalyticsSeriesPoint {
    label: string;
    fullLabel: string;
    spend: number;
    income: number;
}

export interface AnalyticsInsight {
    id: string;
    tone: 'good' | 'warn' | 'neutral';
    icon: string;
    text: string;
    action?: 'budget';
}

export interface AnalyticsData {
    range: { key: AnalyticsRange; label: string; granularity: 'day' | 'month' };
    totals: { spend: number; income: number; balance: number };
    budget: number;
    categories: AnalyticsCategory[];
    series: AnalyticsSeriesPoint[];
    insights: AnalyticsInsight[];
}

// 'weekdays' is legacy — new daily rules narrow days via daysOfWeek instead
export type RecurringFrequency = 'daily' | 'weekdays' | 'weekly' | 'monthly';

export const RECURRING_FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
    monthly: 'Monthly',
    weekly: 'Weekly',
    weekdays: 'Mon–Fri',
    daily: 'Daily',
};

// Mon-first display order; values are JS weekday numbers (0=Sun..6=Sat)
export const WEEKDAY_ORDER: { value: number; label: string }[] = [
    { value: 1, label: 'M' },
    { value: 2, label: 'T' },
    { value: 3, label: 'W' },
    { value: 4, label: 'T' },
    { value: 5, label: 'F' },
    { value: 6, label: 'S' },
    { value: 0, label: 'S' },
];

export interface RecurringRulePayload {
    kind: 'expense' | 'income';
    amount: number;
    categoryId?: string;
    source?: string;
    note?: string;
    frequency: RecurringFrequency;
    anchorDate?: string; // YYYY-MM-DD; defaults to today on the server
    daysOfWeek?: number[]; // daily only; 0=Sun..6=Sat; omit = every day
}

export interface RecurringRule {
    _id: string;
    kind: 'expense' | 'income';
    amount: number;
    categoryId?: { _id: string; name: string } | null;
    source?: string;
    note?: string;
    frequency: RecurringFrequency;
    anchorDay: number;
    daysOfWeek?: number[];
    nextRunDate: string;
    isActive: boolean;
}