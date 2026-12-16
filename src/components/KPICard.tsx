import React from 'react';
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react';

interface KPICardProps {
  label: string;
  value: string;
  comparisonText: string;
  changePercent: number | null;
  positiveIsGood?: boolean;
  onClick?: () => void;
  actionHint?: string;
}

export const KPICard: React.FC<KPICardProps> = ({
  label,
  value,
  comparisonText,
  changePercent,
  positiveIsGood = true,
  onClick,
  actionHint,
}) => {
  const hasChange = changePercent !== null && Number.isFinite(changePercent);
  const isUp = hasChange && changePercent! > 0.05;
  const isDown = hasChange && changePercent! < -0.05;

  let trendColor = 'text-slate-600';
  if (isUp) {
    trendColor = positiveIsGood ? 'text-emerald-600' : 'text-rose-600';
  } else if (isDown) {
    trendColor = positiveIsGood ? 'text-rose-600' : 'text-emerald-600';
  }

  const Wrapper = onClick ? 'button' : 'div';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white border border-slate-200 rounded-xl p-4 transition-colors duration-150 ${
        onClick
          ? 'hover:border-blue-300 hover:bg-slate-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 cursor-pointer'
          : ''
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 truncate">{label}</span>
        {actionHint && (
          <span className="text-[11px] font-medium text-blue-600 whitespace-nowrap shrink-0">
            {actionHint}
          </span>
        )}
      </div>

      <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 font-mono-num tabular-nums truncate">
        {value}
      </div>

      <div className="mt-2.5 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 truncate">{comparisonText}</span>
        {hasChange ? (
          <span className={`inline-flex items-center gap-0.5 font-semibold font-mono-num tabular-nums shrink-0 ${trendColor}`}>
            {isUp ? (
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            ) : isDown ? (
              <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {isUp ? '+' : ''}
            {changePercent!.toFixed(1)}%
          </span>
        ) : (
          <span className="text-slate-400 font-mono-num shrink-0">—</span>
        )}
      </div>
    </Wrapper>
  );
};
