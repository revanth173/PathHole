import { useState } from 'react';
import { Complaint } from '../types';
import { formatDateTime } from '../utils/formatters';
import { SafeImage } from './SafeImage';

export function ProgressTracker({ complaint }: { complaint: Complaint }) {
  const [activeTab, setActiveTab] = useState<'BEFORE' | 'WIP' | 'COMPLETED'>(
    complaint.completedPhotos.length > 0
      ? 'COMPLETED'
      : complaint.wipPhotos.length > 0
        ? 'WIP'
        : 'BEFORE'
  );

  const stagePhotos =
    activeTab === 'BEFORE'
      ? complaint.beforePhotos
      : activeTab === 'WIP'
        ? complaint.wipPhotos
        : complaint.completedPhotos;

  const tabs: { id: 'BEFORE' | 'WIP' | 'COMPLETED'; label: string; count: number }[] = [
    { id: 'BEFORE', label: 'Before Repair', count: complaint.beforePhotos.length },
    { id: 'WIP', label: 'Work in Progress', count: complaint.wipPhotos.length },
    { id: 'COMPLETED', label: 'Completed Work', count: complaint.completedPhotos.length },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Photographic Repair Progress
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Stage-by-stage field documentation uploaded by assigned contractor
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          ))}
        </div>
      </div>

      {stagePhotos.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stagePhotos.map((photo, idx) => (
            <div
              key={`${activeTab}-${idx}`}
              className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50"
            >
              <SafeImage
                src={photo}
                alt={`${activeTab} stage photograph ${idx + 1}`}
                className="w-full h-44 object-cover"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="border border-dashed border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
          No photographs uploaded for this repair stage yet.
        </div>
      )}

      {complaint.progressUpdates.length > 0 && (
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <h4 className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
            Field Engineering Logs
          </h4>
          <div className="space-y-2.5">
            {complaint.progressUpdates.map((upd) => (
              <div
                key={upd.id}
                className="p-3.5 rounded-lg bg-slate-50 border border-slate-200"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#142B49]">
                    {upd.stage.replaceAll('_', ' ')}
                  </span>
                  <span className="font-mono text-slate-500 tabular-nums">
                    {formatDateTime(upd.timestamp)}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-700">{upd.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
