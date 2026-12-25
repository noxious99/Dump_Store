const goalRepository = require("../db/goal");
const { GOAL_KIND } = require("../Schemas/goal/goalSchema");

const DAY_MS = 24 * 60 * 60 * 1000;
// A goal is "behind" only once it trails the calendar by a clear margin
const PACE_MARGIN = 10;


// ── Internal helpers ─────────────────────────────────────

const clampPct = (n) => Math.max(0, Math.min(100, Math.round(n)));

/** % of the time between createdAt and targetDate that has passed; null without a deadline. */
const computeTimePct = (createdAt, targetDate) => {
    if (!createdAt || !targetDate) return null;
    const start = new Date(createdAt).getTime();
    const end = new Date(targetDate).getTime();
    if (end <= start) return 100;
    return clampPct(((Date.now() - start) / (end - start)) * 100);
};

const PERIOD_DAYS = { Daily: 1, Weekly: 7, Monthly: 30 };

/** Check-offs done vs expected so far, across every habit on the goal. */
const computeHabitPct = (tasks) => {
    let expected = 0;
    let done = 0;
    for (const t of tasks) {
        const start = new Date(t.startDate).getTime();
        const end = Math.min(Date.now(), t.repeatUntil ? new Date(t.repeatUntil).getTime() + DAY_MS : Infinity);
        const periods = Math.max(1, Math.ceil((end - start) / (PERIOD_DAYS[t.type] * DAY_MS)));
        expected += periods;
        done += Math.min((t.completedDates || []).length, periods);
    }
    return expected > 0 ? clampPct((done / expected) * 100) : 0;
};

/**
 * Real progress, from whatever the goal is measured in:
 *   money  - saved vs target          steps - ticked vs total
 *   habits - kept vs expected so far  none  - nothing to measure yet
 * `timePct` is reported next to it so the client can compare the two; elapsed
 * time is never presented as progress on its own.
 */
const computeProgress = (goal) => {
    const tasks = goal.tasks || [];
    const steps = goal.steps || [];
    const timePct = computeTimePct(goal.createdAt, goal.targetDate);
    const saved = (goal.contributions || []).reduce((sum, c) => sum + c.amount, 0);
    const stepsDone = steps.filter((s) => s.isCompleted).length;

    let basis = 'none';
    let pct = 0;
    if (goal.kind === 'save') {
        basis = 'money';
        pct = goal.targetAmount > 0 ? clampPct((saved / goal.targetAmount) * 100) : 0;
    } else if (steps.length > 0) {
        basis = 'steps';
        pct = clampPct((stepsDone / steps.length) * 100);
    } else if (tasks.length > 0) {
        basis = 'habits';
        pct = computeHabitPct(tasks);
    }
    if (goal.isCompleted) pct = 100;

    let pace = 'none';
    if (goal.isCompleted) pace = 'done';
    else if (goal.targetDate && new Date(goal.targetDate).getTime() + DAY_MS < Date.now()) pace = 'overdue';
    else if (basis === 'habits') pace = pct >= 60 ? 'on-track' : 'behind';
    else if (basis !== 'none' && timePct !== null) pace = pct + PACE_MARGIN >= timePct ? 'on-track' : 'behind';

    const remaining = goal.kind === 'save' ? Math.max((goal.targetAmount || 0) - saved, 0) : null;
    let monthlyNeeded = null;
    if (remaining > 0 && goal.targetDate) {
        const daysLeft = (new Date(goal.targetDate).getTime() - Date.now()) / DAY_MS;
        if (daysLeft > 0) monthlyNeeded = Math.ceil(remaining / Math.max(daysLeft / 30.4, 1));
    }

    return {
        basis,
        pct,
        timePct,
        pace,
        saved,
        remaining,
        monthlyNeeded,
        stepsTotal: steps.length,
        stepsDone,
        tasksTotal: tasks.length,
        tasksStarted: tasks.filter((t) => (t.completedDates || []).length > 0).length,
    };
};

/** Project a goal doc into the shape the client consumes. */
const projectGoal = (goal) => ({
    _id: goal._id,
    title: goal.title,
    kind: goal.kind || 'do',
    category: goal.category,
    targetAmount: goal.targetAmount ?? null,
    isCompleted: goal.isCompleted,
    targetDate: goal.targetDate ?? null,
    completionDate: goal.completionDate,
    createdAt: goal.createdAt,
    progress: computeProgress(goal),
    contributions: [...(goal.contributions || [])].sort((a, b) => new Date(b.date) - new Date(a.date)),
    steps: goal.steps || [],
    tasks: goal.tasks || [],
});

const parseTargetDate = (value) => {
    if (!value) return null;
    const date = new Date(value);
    if (isNaN(date)) throw new Error("Invalid target date");
    return date;
};

const cleanTitles = (list, max) =>
    (Array.isArray(list) ? list : []).map((t) => String(t).trim()).filter(Boolean).slice(0, max);


// ── Goal ─────────────────────────────────────────────────

const createGoal = async (userId, { title, kind = 'do', category, targetDate, targetAmount, startingAmount, steps }) => {
    if (!GOAL_KIND.includes(kind)) throw new Error("Invalid goal kind");

    const date = parseTargetDate(targetDate);
    if (date && date.getTime() <= Date.now()) throw new Error("Target date must be in the future");

    const data = { title, userId, kind, category, targetDate: date };
    if (kind === 'save') {
        const amount = Number(targetAmount);
        if (!(amount > 0)) throw new Error("Enter how much you want to save");
        data.targetAmount = amount;
        const starting = Number(startingAmount);
        if (starting > 0) data.contributions = [{ amount: starting, note: 'Already saved' }];
        if (starting >= amount) {
            data.isCompleted = true;
            data.completionDate = new Date();
        }
    } else {
        data.steps = cleanTitles(steps, 20).map((t) => ({ title: t }));
    }

    const goal = await goalRepository.insertGoal(data);
    return projectGoal(goal.toObject());
};

const getUserGoals = async (userId) => {
    const goals = await goalRepository.findGoalsByUserId(userId);
    return { goals: goals.map(projectGoal) };
};

const requireGoal = async (userId, goalId) => {
    const goal = await goalRepository.findGoalByIdForUser(goalId, userId);
    if (!goal) throw new Error("Goal not found");
    return goal;
};

const getGoal = async (userId, goalId) => projectGoal(await requireGoal(userId, goalId));

const updateGoal = async (userId, goalId, updates) => {
    const allowed = ['title', 'category', 'isCompleted'];
    const payload = {};
    for (const key of allowed) {
        if (updates[key] !== undefined) payload[key] = updates[key];
    }
    if (updates.targetDate !== undefined) payload.targetDate = parseTargetDate(updates.targetDate);
    if (updates.targetAmount !== undefined && updates.targetAmount !== null) {
        const amount = Number(updates.targetAmount);
        if (!(amount > 0)) throw new Error("Enter how much you want to save");
        payload.targetAmount = amount;
    }
    if (payload.isCompleted === true) payload.completionDate = new Date();
    if (payload.isCompleted === false) payload.completionDate = null;

    let goal = await goalRepository.updateGoalForUser(goalId, userId, payload);
    if (!goal) throw new Error("Goal not found");
    // Lowering the target can finish a savings goal; raising it can reopen one
    if (payload.targetAmount !== undefined && payload.isCompleted === undefined) {
        goal = await syncSavingsCompletion(userId, goal);
    }
    return projectGoal(goal);
};

const deleteGoal = async (userId, goalId) => {
    const goal = await goalRepository.deleteGoalForUser(goalId, userId);
    if (!goal) throw new Error("Goal not found");
    return { message: "Deleted successfully" };
};


// ── Savings contributions ────────────────────────────────

// A savings goal is complete exactly when the money is there, so completion
// follows the balance in both directions.
const syncSavingsCompletion = async (userId, goal) => {
    if (goal.kind !== 'save') return goal;
    const saved = (goal.contributions || []).reduce((sum, c) => sum + c.amount, 0);
    const reached = goal.targetAmount > 0 && saved >= goal.targetAmount;
    if (reached === goal.isCompleted) return goal;
    return goalRepository.updateGoalForUser(goal._id, userId, {
        isCompleted: reached,
        completionDate: reached ? new Date() : null,
    });
};

const addContribution = async (userId, goalId, { amount, note, date }) => {
    const value = Number(amount);
    if (!value || !Number.isFinite(value)) throw new Error("Enter an amount");

    const goal = await requireGoal(userId, goalId);
    if (goal.kind !== 'save') throw new Error("This goal doesn't track money");

    const saved = (goal.contributions || []).reduce((sum, c) => sum + c.amount, 0);
    if (value < 0 && saved + value < 0) throw new Error("You can't take out more than you've saved");

    const updated = await goalRepository.pushContribution(goalId, userId, {
        amount: value,
        note,
        ...(date ? { date: new Date(date) } : {}),
    });
    const synced = await syncSavingsCompletion(userId, updated);
    return { goal: projectGoal(synced), justReached: !goal.isCompleted && synced.isCompleted };
};

const deleteContribution = async (userId, goalId, contributionId) => {
    const goal = await requireGoal(userId, goalId);
    if (!goal.contributions?.some((c) => String(c._id) === contributionId)) {
        throw new Error("Contribution not found");
    }
    const updated = await goalRepository.pullContribution(goalId, userId, contributionId);
    return projectGoal(await syncSavingsCompletion(userId, updated));
};


// ── Steps ────────────────────────────────────────────────

const addStep = async (userId, goalId, title) => {
    const clean = String(title || '').trim();
    if (!clean) throw new Error("Give the step a name");
    const goal = await goalRepository.pushStep(goalId, userId, clean);
    if (!goal) throw new Error("Goal not found");
    return projectGoal(goal);
};

const updateStep = async (userId, goalId, stepId, { title, isCompleted }) => {
    const updates = {};
    if (title !== undefined) {
        if (!String(title).trim()) throw new Error("Give the step a name");
        updates.title = String(title).trim();
    }
    if (isCompleted !== undefined) {
        updates.isCompleted = Boolean(isCompleted);
        updates.completedAt = isCompleted ? new Date() : null;
    }
    if (Object.keys(updates).length === 0) throw new Error("Nothing to update");
    const goal = await goalRepository.updateStep(goalId, userId, stepId, updates);
    if (!goal) throw new Error("Step not found");
    return projectGoal(goal);
};

const deleteStep = async (userId, goalId, stepId) => {
    const goal = await goalRepository.pullStep(goalId, userId, stepId);
    if (!goal) throw new Error("Goal not found");
    return projectGoal(goal);
};


// ── Task ─────────────────────────────────────────────────

const createTask = async (userId, goalId, { title, type, startDate, repeatUntil }) => {
    const goal = await goalRepository.findGoalByIdForUser(goalId, userId);
    if (!goal) throw new Error("Goal not found");

    return goalRepository.insertTask({ title, goalId, type, startDate, repeatUntil });
};

const getGoalTasks = async (userId, goalId) => {
    const tasks = await goalRepository.findTasksByGoalForUser(goalId, userId);
    if (tasks === null) throw new Error("Goal not found");
    return { tasks };
};

const updateTask = async (userId, goalId, taskId, updates) => {
    const existing = await goalRepository.findTaskByIdForUser(taskId, goalId, userId);
    if (!existing) throw new Error("Task not found");

    const allowed = ['title', 'type', 'startDate', 'repeatUntil'];
    const payload = {};
    for (const key of allowed) {
        if (updates[key] !== undefined) payload[key] = updates[key];
    }
    return goalRepository.updateTask(taskId, payload);
};

const toggleTaskCompletion = async (userId, goalId, taskId, date) => {
    const task = await goalRepository.findTaskByIdForUser(taskId, goalId, userId);
    if (!task) throw new Error("Task not found");

    const target = new Date(date);
    target.setUTCHours(0, 0, 0, 0);
    const targetMs = target.getTime();

    const existing = (task.completedDates || []).map(d => {
        const dt = new Date(d);
        dt.setUTCHours(0, 0, 0, 0);
        return dt.getTime();
    });

    const isCompleted = existing.includes(targetMs);
    const nextDates = isCompleted
        ? existing.filter(ms => ms !== targetMs).map(ms => new Date(ms))
        : [...task.completedDates, target];

    return goalRepository.updateTask(taskId, { completedDates: nextDates });
};

const deleteTask = async (userId, goalId, taskId) => {
    const existing = await goalRepository.findTaskByIdForUser(taskId, goalId, userId);
    if (!existing) throw new Error("Task not found");

    await goalRepository.deleteTask(taskId, goalId);
    return { message: "Deleted successfully" };
};


module.exports = {
    createGoal,
    getUserGoals,
    getGoal,
    updateGoal,
    deleteGoal,
    addContribution,
    deleteContribution,
    addStep,
    updateStep,
    deleteStep,
    createTask,
    getGoalTasks,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
};
