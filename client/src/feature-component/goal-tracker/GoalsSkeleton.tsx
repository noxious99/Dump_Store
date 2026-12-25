import React from 'react'

const GoalsSkeleton: React.FC = () => (
  <div aria-busy aria-label="Loading goals" className="space-y-6 lg:grid lg:grid-cols-3 lg:gap-6 lg:space-y-0">
    <div className="skeleton h-48 rounded-3xl lg:col-span-3 lg:h-80" />
    <div className="grid content-start gap-3 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-3">
      {[1, 2, 3].map((i) => <div key={i} className="skeleton h-44 rounded-2xl" />)}
    </div>
  </div>
)

export default GoalsSkeleton
