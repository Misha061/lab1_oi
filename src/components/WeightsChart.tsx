import React from 'react';
import { Asset, PortfolioResult } from '../types/portfolio';

interface WeightsChartProps {
  assets: Asset[];
  portfolios: PortfolioResult[];
}

const SEGMENT_COLORS = [
  '#0F172A',
  '#0284C7',
  '#D97706',
  '#059669',
  '#6366F1',
  '#E11D48',
  '#0D9488',
  '#7C3AED',
  '#CA8A04',
  '#475569',
  '#2563EB',
  '#DC2626',
];

export const WeightsChart: React.FC<WeightsChartProps> = ({ assets, portfolios }) => {
  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="mb-4">
        <h3 className="text-sm font-semibold text-slate-900">
          Структура розподілу капіталу за методами
        </h3>
        <p className="text-xs text-slate-500 mt-0.5">
          Частки активів у знайдених оптимальних портфелях (% від загального капіталу)
        </p>
      </div>

      <div className="space-y-4">
        {portfolios.map((p) => (
          <div key={p.id}>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-slate-800">{p.name}</span>
              <span className="font-mono tabular-nums text-slate-600">
                R = {p.expectedReturn.toFixed(2)}% · σ = {p.risk.toFixed(2)}%
              </span>
            </div>
            <div className="w-full h-6 bg-slate-100 rounded overflow-hidden flex border border-slate-200">
              {p.weights.map((w, idx) => {
                const pct = w * 100;
                if (pct < 0.4) return null;
                const asset = assets[idx];
                return (
                  <div
                    key={asset?.id ?? idx}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length],
                    }}
                    title={`${asset?.ticker ?? idx}: ${pct.toFixed(1)}%`}
                    className="h-full flex items-center justify-center text-[10px] font-mono text-white truncate px-1 border-r border-white/25 last:border-r-0"
                  >
                    {pct >= 7 ? `${asset?.ticker} ${pct.toFixed(0)}%` : ''}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 pt-3 border-t border-slate-100 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
        {assets.map((asset, idx) => (
          <span key={asset.id} className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-[2px] inline-block shrink-0"
              style={{ backgroundColor: SEGMENT_COLORS[idx % SEGMENT_COLORS.length] }}
            />
            <span className="font-mono text-slate-800">{asset.ticker}</span>
            <span className="text-slate-500">{asset.name}</span>
          </span>
        ))}
      </div>
    </div>
  );
};
