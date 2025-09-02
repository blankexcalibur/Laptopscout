import React from 'react';
import Skeleton from './Skeleton';

export default function DetailPageSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header skeleton */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <Skeleton variant="button" width="60px" height="32px" />
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6">
        {/* Main content skeleton */}
        <div className="flex flex-col md:flex-row md:items-start gap-6">
          {/* Image gallery skeleton */}
          <div className="w-full md:w-1/2">
            <Skeleton variant="image" height="400px" className="mb-3" />
            <div className="grid grid-cols-5 gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} variant="image" height="64px" />
              ))}
            </div>
          </div>

          {/* Content skeleton */}
          <div className="w-full md:w-1/2">
            <Skeleton variant="text" lines={1} height="32px" className="mb-2" />
            <Skeleton variant="text" width="60%" className="mb-4" />
            
            <div className="flex items-center gap-3 mb-4">
              <Skeleton variant="text" width="120px" height="36px" />
              <Skeleton variant="text" width="80px" height="36px" />
            </div>
            
            <div className="flex gap-3 mb-6">
              <Skeleton variant="button" width="140px" height="40px" />
              <Skeleton variant="button" width="140px" height="40px" />
            </div>
            
            {/* Key specs skeleton */}
            <div className="bg-white border rounded-lg p-4">
              <Skeleton variant="text" width="80px" height="20px" className="mb-3" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} variant="text" width="100%" />
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Specs table skeleton */}
        <div className="mt-8 bg-white border rounded-lg p-4">
          <Skeleton variant="text" width="120px" height="24px" className="mb-4" />
          <div className="space-y-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="flex justify-between py-2">
                <Skeleton variant="text" width="100px" />
                <Skeleton variant="text" width="150px" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
