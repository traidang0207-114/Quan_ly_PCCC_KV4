import React from 'react';

export function LoadingSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-72 bg-slate-200 rounded" />
          <div className="h-4 w-96 bg-slate-200/80 rounded" />
        </div>
        <div className="h-10 w-44 bg-slate-200 rounded-lg" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
          >
            <div className="h-4 w-36 bg-slate-200 rounded" />
            <div className="h-8 w-20 bg-slate-200 rounded" />
            <div className="h-3 w-full bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div className="h-5 w-52 bg-slate-200 rounded" />
        <div className="space-y-2.5 pt-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-10 w-full bg-slate-100 rounded" />
          ))}
        </div>
      </div>
    </div>
  );
}
