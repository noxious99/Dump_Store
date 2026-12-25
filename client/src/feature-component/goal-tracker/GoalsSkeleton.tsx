import React from 'react'

const GoalsSkeleton: React.FC = () => (
  <div aria-busy aria-label="Loading goals" className="space-y-6 lg:grid lg:grid-cols-[2fr_3fr] lg:gap-8 lg:space-y-0">
    <div className="skeleton h-48 rounded-3xl" />
    <div className="grid content-start gap-3 sm:grid-cols-2">
      {[1, 2, 3].map((i) => <div key={i} className="skeleton h-44 rounded-2xl" />)}
    </div>
  </div>
)

export default GoalsSkeleton
