import React from 'react'

const ExpenseTrackerSkeleton: React.FC = () => (
  <div aria-busy aria-label="Loading expenses" className="space-y-6 lg:grid lg:grid-cols-[2fr_3fr] lg:gap-8 lg:space-y-0">
    <div className="space-y-6">
      <div className="skeleton h-56 rounded-3xl" />
      <div className="skeleton h-52 rounded-2xl" />
    </div>
    <div className="space-y-3">
      <div className="skeleton h-12 rounded-xl" />
      <div className="skeleton h-96 rounded-2xl" />
    </div>
  </div>
)

export default ExpenseTrackerSkeleton
