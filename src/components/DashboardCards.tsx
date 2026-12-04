import { LucideIcon } from 'lucide-react';

export interface StatCardItem {
  label: string;
  value: string | number;
  detail?: string;
  icon: LucideIcon;
  tone?: 'navy' | 'amber' | 'green' | 'red' | 'slate';
}

const TONE_CLASSES: Record<NonNullable<StatCardItem['tone']>, string> = {
  navy: 'bg-[#142B49]/8 text-[#142B49]',
  amber: 'bg-amber-50 text-amber-700',
  green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-700',
  slate: 'bg-slate-100 text-slate-700',
};

export function DashboardCards({ items }: { items: StatCardItem[] }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      {items.map((item) => {
        const Icon = item.icon;
        const toneClass = TONE_CLASSES[item.tone || 'navy'];
        return (
          <div
            key={item.label}
            className="bg-white border border-slate-200 rounded-lg p-5 flex items-start justify-between gap-4"
          >
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 truncate">
                {item.label}
              </p>
              <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 font-mono tabular-nums">
                {item.value}
              </p>
              {item.detail && (
                <p className="mt-1.5 text-xs text-slate-500">{item.detail}</p>
              )}
            </div>
            <div
              className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${toneClass}`}
            >
              <Icon className="w-5 h-5" aria-hidden="true" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
