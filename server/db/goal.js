const { Goal } = require("../Schemas/goal/goalSchema");
const Task = require("../Schemas/goal/taskSchema");


// ── Goal ─────────────────────────────────────────────────

const insertGoal = async ({ userId, ...data }) => {
    return Goal.create({ ...data, author: userId });
};

const findGoalsByUserId = async (userId) => {
    return Goal.find({ author: userId })
        .sort({ createdAt: -1 })
        .populate('tasks')
        .lean();
};

const findGoalByIdForUser = async (goalId, userId) => {
    return Goal.findOne({ _id: goalId, author: userId })
        .populate('tasks')
        .lean();
};

const updateGoalForUser = async (goalId, userId, updateData) => {
    return Goal.findOneAndUpdate(
        { _id: goalId, author: userId },
        updateData,
        { new: true, runValidators: true }
    ).populate('tasks').lean();
};

// Tasks live in their own collection, so they go with the goal
const deleteGoalForUser = async (goalId, userId) => {
    const goal = await Goal.findOneAndDelete({ _id: goalId, author: userId });
    if (goal) await Task.deleteMany({ goalId: goal._id });
    return goal;
};


// ── Contributions & steps (embedded) ─────────────────────

const pushContribution = async (goalId, userId, contribution) => {
    return updateGoalForUser(goalId, userId, { $push: { contributions: contribution } });
};

const pullContribution = async (goalId, userId, contributionId) => {
    return updateGoalForUser(goalId, userId, { $pull: { contributions: { _id: contributionId } } });
};

const pushStep = async (goalId, userId, title) => {
    return updateGoalForUser(goalId, userId, { $push: { steps: { title } } });
};

const updateStep = async (goalId, userId, stepId, updates) => {
    const set = {};
    for (const [key, value] of Object.entries(updates)) set[`steps.$.${key}`] = value;
    return Goal.findOneAndUpdate(
        { _id: goalId, author: userId, 'steps._id': stepId },
        { $set: set },
        { new: true, runValidators: true }
    ).populate('tasks').lean();
};

const pullStep = async (goalId, userId, stepId) => {
    return updateGoalForUser(goalId, userId, { $pull: { steps: { _id: stepId } } });
};


// ── Task ─────────────────────────────────────────────────

const insertTask = async (taskData) => {
    const task = await Task.create(taskData);
    await Goal.findByIdAndUpdate(taskData.goalId, { $push: { tasks: task._id } });
    return task;
};

const findTaskByIdForUser = async (taskId, goalId, userId) => {
    const goal = await Goal.findOne({ _id: goalId, author: userId }).select('_id').lean();
    if (!goal) return null;
    return Task.findOne({ _id: taskId, goalId }).lean();
};

const findTasksByGoalForUser = async (goalId, userId) => {
    const goal = await Goal.findOne({ _id: goalId, author: userId }).select('_id').lean();
    if (!goal) return null;
    return Task.find({ goalId }).sort({ startDate: 1 }).lean();
};

const updateTask = async (taskId, updateData) => {
    return Task.findByIdAndUpdate(taskId, updateData, { new: true, runValidators: true }).lean();
};

const deleteTask = async (taskId, goalId) => {
    const task = await Task.findOneAndDelete({ _id: taskId, goalId });
    if (task) {
        await Goal.findByIdAndUpdate(goalId, { $pull: { tasks: taskId } });
    }
    return task;
};


module.exports = {
    insertGoal,
    findGoalsByUserId,
    findGoalByIdForUser,
    updateGoalForUser,
    deleteGoalForUser,
    pushContribution,
    pullContribution,
    pushStep,
    updateStep,
    pullStep,
    insertTask,
    findTaskByIdForUser,
    findTasksByGoalForUser,
    updateTask,
    deleteTask,
};
