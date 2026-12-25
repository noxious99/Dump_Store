// Domain types for the Goal Tracker feature.
// Framework-agnostic: these transfer directly to the future RN app.

/** 'save' = a money target. 'do' = something to get done, by steps and habits. */
export type GoalKind = 'save' | 'do'
export type GoalCategory = 'longTerm' | 'shortTerm'
export type TaskType = 'Daily' | 'Weekly' | 'Monthly'

export interface GoalProgress {
  /** What `pct` is measured in. 'none' = nothing to measure yet. */
  basis: 'money' | 'steps' | 'habits' | 'none'
  pct: number
  /** Share of the time to the deadline that has passed; null without one. */
  timePct: number | null
  pace: 'done' | 'on-track' | 'behind' | 'overdue' | 'none'
  saved: number
  remaining: number | null
  /** To reach the target on time; null without a deadline. */
  monthlyNeeded: number | null
  stepsTotal: number
  stepsDone: number
  tasksTotal: number
  tasksStarted: number
}

export interface Contribution {
  _id: string
  /** Negative = money taken back out. */
  amount: number
  note?: string
  date: string
}

export interface GoalStep {
  _id: string
  title: string
  isCompleted: boolean
  completedAt?: string | null
}

export interface Task {
  _id: string
  title: string
  goalId: string
  type: TaskType
  startDate: string
  repeatUntil?: string | null
  completedDates: string[]
}

export interface Goal {
  _id: string
  title: string
  kind: GoalKind
  category?: GoalCategory
  targetAmount: number | null
  isCompleted: boolean
  targetDate: string | null
  completionDate?: string | null
  createdAt?: string
  progress: GoalProgress
  contributions: Contribution[]
  steps: GoalStep[]
  tasks: Task[]
}

export interface GoalPayload {
  title: string
  kind?: GoalKind
  targetAmount?: number
  startingAmount?: number
  targetDate?: string | null
  steps?: string[]
}

export interface TaskPayload {
  title: string
  type: TaskType
  startDate: string
  repeatUntil?: string | null
}
