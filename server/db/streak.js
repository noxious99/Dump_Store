const mongoose = require('mongoose');
const { Expense, Income } = require('../Schemas/expenseSchema');
const Iou = require('../Schemas/iouSchema');
const { Goal } = require('../Schemas/goal/goalSchema');

// Group timestamps into UTC day-strings ('YYYY-MM-DD'). UTC keeps this aligned
// with how expense/recurring dates are stamped elsewhere (per the timezone
// decision on record) — per-user local days are deferred.
const DAY = { format: '%Y-%m-%d', timezone: 'UTC' };

/**
 * The distinct UTC day-strings on which the user took *any* action across the
 * app: expense/income logged, IOU created or updated, goal created or
 * completed, money added to a savings goal, habit checked off. This is the raw
 * material for the activity streak.
 *
 * Auto-logged recurring expenses/income are excluded (recurringRuleId set):
 * the app materializing a rule isn't the user "showing up", so it must not keep
 * a streak alive on its own.
 */
const getActivityDays = async (userId, since) => {
  const dayGroup = (dateExpr) => ({
    $group: { _id: { $dateToString: { ...DAY, date: dateExpr } } },
  });

  const author = new mongoose.Types.ObjectId(userId);
  const [exp, inc, iou, goal, saved, habits] = await Promise.all([
    Expense.aggregate([
      { $match: { userId, recurringRuleId: null, createdAt: { $gte: since } } },
      dayGroup('$createdAt'),
    ]),
    Income.aggregate([
      { $match: { userId, recurringRuleId: null, createdAt: { $gte: since } } },
      dayGroup('$createdAt'),
    ]),
    // Both creation and last-update days (created / settled / partial payment / edit).
    Iou.aggregate([
      { $match: { userId } },
      { $project: { dates: ['$createdAt', '$updatedAt'] } },
      { $unwind: '$dates' },
      { $match: { dates: { $gte: since } } },
      dayGroup('$dates'),
    ]),
    Goal.aggregate([
      { $match: { author } },
      { $project: { dates: ['$createdAt', '$completionDate'] } },
      { $unwind: '$dates' },
      { $match: { dates: { $ne: null, $gte: since } } },
      dayGroup('$dates'),
    ]),
    Goal.aggregate([
      { $match: { author, 'contributions.0': { $exists: true } } },
      { $unwind: '$contributions' },
      { $match: { 'contributions.createdAt': { $gte: since } } },
      dayGroup('$contributions.createdAt'),
    ]),
    // Tasks carry no userId, so reach them through the goals that own them
    Goal.aggregate([
      { $match: { author, 'tasks.0': { $exists: true } } },
      { $lookup: { from: 'tasks', localField: 'tasks', foreignField: '_id', as: 'habit' } },
      { $unwind: '$habit' },
      { $unwind: '$habit.completedDates' },
      { $match: { 'habit.completedDates': { $gte: since } } },
      dayGroup('$habit.completedDates'),
    ]),
  ]);

  const days = new Set();
  for (const rows of [exp, inc, iou, goal, saved, habits]) {
    for (const r of rows) if (r._id) days.add(r._id);
  }
  return days;
};

module.exports = { getActivityDays };
