import React from 'react'

const ExpenseTrackerSkeleton: React.FC = () => (
  <div aria-busy aria-label="Loading expenses" className="space-y-6 lg:grid lg:grid-cols-[5fr_3fr] lg:gap-6 lg:space-y-0">
    <div className="skeleton h-56 rounded-3xl lg:col-span-2 lg:h-80" />
    <div className="skeleton h-52 rounded-2xl lg:order-2" />
    <div className="space-y-3 lg:order-1">
      <div className="skeleton h-12 rounded-xl" />
      <div className="skeleton h-96 rounded-2xl" />
    </div>
  </div>
)

export default ExpenseTrackerSkeleton
