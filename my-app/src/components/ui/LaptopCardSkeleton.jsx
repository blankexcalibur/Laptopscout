import React from 'react';
import Skeleton from './Skeleton';

export default function LaptopCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
      {/* Image skeleton */}
      <Skeleton variant="image" height="192px" className="mb-4" />
      
      {/* Title skeleton */}
      <Skeleton variant="text" lines={2} className="mb-3" />
      
      {/* Price skeleton */}
      <Skeleton variant="text" width="120px" height="24px" className="mb-3" />
      
      {/* Specs skeleton */}
      <div className="space-y-2 mb-4">
        <Skeleton variant="text" width="80%" />
        <Skeleton variant="text" width="70%" />
        <Skeleton variant="text" width="60%" />
      </div>
      
      {/* Badges skeleton */}
      <div className="flex gap-2">
        <Skeleton variant="button" width="60px" height="24px" />
        <Skeleton variant="button" width="70px" height="24px" />
      </div>
    </div>
  );
}
