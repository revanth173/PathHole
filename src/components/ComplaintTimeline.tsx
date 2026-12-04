import { Check } from 'lucide-react';
import { TimelineEvent } from '../types';
import { formatDateTime } from '../utils/formatters';
import { ROLE_LABELS } from '../utils/statusConfig';
import { StatusBadge } from './StatusBadge';

export function ComplaintTimeline({ events }: { events: TimelineEvent[] }) {
  return (
    <div className="space-y-0">
      {events.map((evt, idx) => {
        const isLast = idx === events.length - 1;
        return (
          <div key={evt.id} className="relative pl-8 pb-6 last:pb-0">
            {!isLast && (
              <span
                className="absolute left-3 top-6 bottom-0 w-px bg-slate-200"
                aria-hidden="true"
              />
            )}
            <span
              className={`absolute left-0 top-1 w-6 h-6 rounded-full flex items-center justify-center border ${
                isLast
                  ? 'bg-[#142B49] border-[#142B49] text-white'
                  : 'bg-white border-slate-300 text-slate-600'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
            </span>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  {evt.title}
                </h4>
                <StatusBadge status={evt.status} compact />
              </div>
              <time className="text-xs font-mono text-slate-500 tabular-nums">
                {formatDateTime(evt.timestamp)}
              </time>
            </div>

            <p className="mt-1 text-sm text-slate-600 leading-relaxed">
              {evt.description}
            </p>

            <p className="mt-1 text-xs text-slate-500">
              {evt.actorName} ·{' '}
              {evt.actorRole === 'SYSTEM'
                ? 'System'
                : ROLE_LABELS[evt.actorRole]}
            </p>
          </div>
        );
      })}
    </div>
  );
}
