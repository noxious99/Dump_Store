import React from 'react'

const IouListSkeleton: React.FC = () => (
  <div aria-busy aria-label="Loading IOUs" className="space-y-6 lg:grid lg:grid-cols-2 lg:gap-6 lg:space-y-0">
    <div className="skeleton h-48 rounded-3xl lg:col-span-2 lg:h-64" />
    <div className="space-y-3">
      <div className="skeleton h-12 rounded-xl" />
      <div className="skeleton h-72 rounded-2xl" />
    </div>
  </div>
)

export default IouListSkeleton
