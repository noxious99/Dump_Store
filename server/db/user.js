const User = require("../Schemas/userSchema");
const { Goal } = require("../Schemas/goal/goalSchema");
const Task = require("../Schemas/goal/taskSchema");
const { Expense, Income, RecurringRule, MonthlyBudget, BudgetAllocation, Category } = require("../Schemas/expenseSchema");
const Iou = require("../Schemas/iouSchema");
const AiInsight = require("../Schemas/aiInsightSchema");
const ExportJob = require("../Schemas/exportJobSchema");


/**
 * Insert a new user into the database
 * @param {String} username - Username
 * @param {String} email - Email address
 * @param {String} avatar - Avatar URL
 * @param {String} hashedPassword - Hashed password
 * @param {String} currency - Preferred currency code (e.g. "USD", "BDT")
 * @returns {Promise<Object>} Created user document
 */
const insertUser = async (username, email, avatar, hashedPassword, currency) => {
    const user = new User({
        username,
        email,
        avatar,
        password: hashedPassword,
        preferences: { currency },
    });
    await user.save();
    return user;
};


/**
 * Find a user by identifier (email or username)
 * @param {String} identifier - Email or username
 * @returns {Promise<Object|null>} User document or null
 */
const findUserByIdentifier = async (identifier) => {
    let user;
    if (!identifier.includes('@')) {
        user = await User.findOne({ username: identifier });
    } else {
        user = await User.findOne({ email: identifier });
    }
    return user;
};


/**
 * Find a user by email
 * @param {String} email - Email address
 * @returns {Promise<Object|null>} User document or null
 */
const findUserByEmail = async (email) => {
    const user = await User.findOne({ email });
    return user;
};


/**
 * Find a user by username
 * @param {String} username - Username
 * @returns {Promise<Object|null>} User document or null
 */
const findUserByUsername = async (username) => {
    const user = await User.findOne({ username });
    return user;
};


/**
 * Find a user by ID
 * @param {String} userId - User ID
 * @returns {Promise<Object|null>} User document or null
 */
const findUserById = async (userId) => {
    const user = await User.findById(userId);
    return user;
};


/**
 * Update user profile information
 * @param {String} userId - User ID
 * @param {Object} updateData - Data to update
 * @returns {Promise<Object|null>} Updated user document or null
 */
const updateUserById = async (userId, updateData) => {
    const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updateData },
        { new: true, runValidators: true }
    );
    return updatedUser;
};


/**
 * Remove a user and every record they own. The user document goes last, so an
 * interrupted run leaves an account that can still sign in and try again.
 * @param {String} userId - User ID
 */
const deleteUserData = async (userId) => {
    const goals = await Goal.find({ author: userId }).select("_id").lean();
    await Promise.all([
        Task.deleteMany({ goalId: { $in: goals.map((g) => g._id) } }),
        Goal.deleteMany({ author: userId }),
        Expense.deleteMany({ userId }),
        Income.deleteMany({ userId }),
        RecurringRule.deleteMany({ userId }),
        MonthlyBudget.deleteMany({ userId }),
        BudgetAllocation.deleteMany({ userId }),
        Category.deleteMany({ userId, isDefault: false }),
        Iou.deleteMany({ userId }),
        AiInsight.deleteMany({ userId }),
        ExportJob.deleteMany({ userId }),
    ]);
    await User.findByIdAndDelete(userId);
};


/** How much the user has recorded, for the profile page. */
const countUserRecords = async (userId) => {
    const [expenses, incomes, goals, ious] = await Promise.all([
        Expense.countDocuments({ userId }),
        Income.countDocuments({ userId }),
        Goal.countDocuments({ author: userId }),
        Iou.countDocuments({ userId }),
    ]);
    return { records: expenses + incomes, goals, ious };
};


module.exports = {
    countUserRecords,
    deleteUserData,
    insertUser,
    findUserByIdentifier,
    findUserByEmail,
    findUserByUsername,
    findUserById,
    updateUserById
};