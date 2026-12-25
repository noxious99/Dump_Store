const mongoose = require("mongoose");

const Schema = mongoose.Schema;

const GOAL_KIND = ['save', 'do'];

// One movement of money into (or, when negative, out of) a savings goal.
const contributionSchema = new Schema({
  amount: { type: Number, required: true },
  note: { type: String, trim: true, maxlength: 120 },
  date: { type: Date, default: Date.now },
}, { timestamps: { createdAt: true, updatedAt: false } });

// A one-off step on the way to the goal, ticked once and done.
const stepSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  isCompleted: { type: Boolean, default: false },
  completedAt: { type: Date, default: null },
});

const goalSchema = new Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },
  author: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  // 'save' = a money target filled by contributions.
  // 'do'   = something to get done, tracked by steps and habits.
  // Goals created before this field existed read as 'do'.
  kind: {
    type: String,
    enum: GOAL_KIND,
    default: 'do',
  },
  targetAmount: {
    type: Number,
    min: 0,
  },
  contributions: { type: [contributionSchema], default: [] },
  steps: { type: [stepSchema], default: [] },
  // Repeating habits (Daily / Weekly / Monthly), stored in their own collection
  tasks: [{
    type: Schema.Types.ObjectId,
    ref: 'Task'
  }],
  category: {
    type: String,
    enum: ['longTerm', 'shortTerm'],
  },
  isCompleted: {
    type: Boolean,
    default: false,
  },
  // Optional: plenty of savings goals have no deadline
  targetDate: {
    type: Date,
    default: null,
  },
  completionDate: {
    type: Date,
  }
}, { timestamps: true });

const Goal = mongoose.model("Goal", goalSchema);

module.exports = { Goal, GOAL_KIND };
