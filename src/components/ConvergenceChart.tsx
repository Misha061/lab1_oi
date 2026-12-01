import React, { useMemo, useState } from 'react';
import { PortfolioResult } from '../types/portfolio';

interface ConvergenceChartProps {
  markowitzReturn: number;
  abc: PortfolioResult;
  aco: PortfolioResult;
  firefly: PortfolioResult;
}

export const ConvergenceChart: React.FC<ConvergenceChartProps> = ({
  markowitzReturn,
  abc,
  aco,
  firefly,
}) => {
  const [hoverIter, setHoverIter] = useState<number | null>(null);

  const width = 640;
  const height = 280;
  const pad = { top: 20, right: 24, bottom: 40, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxIter = Math.max(
    abc.convergence.length,
    aco.convergence.length,
    firefly.convergence.length,
    1
  );

  const { minY, maxY } = useMemo(() => {
    const vals: number[] = [markowitzReturn];
    for (const c of abc.convergence) vals.push(c.bestReturn);
    for (const c of aco.convergence) vals.push(c.bestReturn);
    for (const c of firefly.convergence) vals.push(c.bestReturn);

    const low = Math.min(...vals);
    const high = Math.max(...vals);
    const margin = Math.max(0.5, (high - low) * 0.15);
    return {
      minY: Math.max(0, low - margin),
      maxY: high + margin,
    };
  }, [abc.convergence, aco.convergence, firefly.convergence, markowitzReturn]);

  const scaleX = (iter: number) =>
    pad.left + ((iter - 1) / Math.max(1, maxIter - 1)) * plotW;
  const scaleY = (val: number) =>
    pad.top + plotH - ((val - minY) / Math.max(1e-6, maxY - minY)) * plotH;

  const buildPath = (pts: { iteration: number; bestReturn: number }[]) =>
    pts
      .map(
        (p, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${scaleX(p.iteration).toFixed(2)} ${scaleY(p.bestReturn).toFixed(2)}`
      )
      .join(' ');

  const yTicks = useMemo(() => {
    return Array.from({ length: 5 }, (_, i) => {
      const val = minY + (i / 4) * (maxY - minY);
      return { val, pos: scaleY(val) };
    });
  }, [minY, maxY]);

  const xTicks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count + 1 }, (_, i) => {
      const iter = Math.round(1 + (i / count) * (maxIter - 1));
      return { iter, pos: scaleX(iter) };
    });
  }, [maxIter]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    if (relX < pad.left || relX > pad.left + plotW) {
      setHoverIter(null);
      return;
    }
    const frac = (relX - pad.left) / plotW;
    const iter = Math.max(1, Math.min(maxIter, Math.round(1 + frac * (maxIter - 1))));
    setHoverIter(iter);
  };

  const hoverValues = useMemo(() => {
    if (hoverIter === null) return null;
    const idx = hoverIter - 1;
    return {
      iter: hoverIter,
      abc: abc.convergence[idx]?.bestReturn,
      aco: aco.convergence[idx]?.bestReturn,
      firefly: firefly.convergence[idx]?.bestReturn,
    };
  }, [hoverIter, abc.convergence, aco.convergence, firefly.convergence]);

  const markowitzY = scaleY(markowitzReturn);

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            Динаміка збіжності алгоритмів
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Зростання найкращої знайденої прибутковості E(R) за ітераціями
          </p>
        </div>
        {hoverValues ? (
          <div className="text-xs font-mono tabular-nums text-slate-700 flex items-center gap-3">
            <span>Ітер. {hoverValues.iter}</span>
            {hoverValues.abc !== undefined && (
              <span className="text-amber-700">ABC: {hoverValues.abc.toFixed(2)}%</span>
            )}
            {hoverValues.aco !== undefined && (
              <span className="text-sky-700">ACO: {hoverValues.aco.toFixed(2)}%</span>
            )}
            {hoverValues.firefly !== undefined && (
              <span className="text-emerald-700">FA: {hoverValues.firefly.toFixed(2)}%</span>
            )}
          </div>
        ) : (
          <div className="text-xs font-mono tabular-nums text-slate-500">
            Орієнтир Марковіца: {markowitzReturn.toFixed(2)}%
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIter(null)}
        role="img"
        aria-label="Графік збіжності алгоритмів"
      >
        {yTicks.map((t, i) => (
          <g key={`y-${i}`}>
            <line
              x1={pad.left}
              y1={t.pos}
              x2={pad.left + plotW}
              y2={t.pos}
              stroke="#E2E8F0"
              strokeWidth={1}
            />
            <text
              x={pad.left - 8}
              y={t.pos + 3.5}
              textAnchor="end"
              className="fill-slate-500 text-[10px] font-mono tabular-nums"
            >
              {t.val.toFixed(1)}
            </text>
          </g>
        ))}

        {xTicks.map((t, i) => (
          <g key={`x-${i}`}>
            <line
              x1={t.pos}
              y1={pad.top}
              x2={t.pos}
              y2={pad.top + plotH}
              stroke="#E2E8F0"
              strokeWidth={1}
            />
            <text
              x={t.pos}
              y={pad.top + plotH + 16}
              textAnchor="middle"
              className="fill-slate-500 text-[10px] font-mono tabular-nums"
            >
              {t.iter}
            </text>
          </g>
        ))}

        <rect
          x={pad.left}
          y={pad.top}
          width={plotW}
          height={plotH}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth={1}
        />

        <text
          x={pad.left + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-slate-600 text-[11px] font-medium"
        >
          Номер ітерації
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90, 14, ${pad.top + plotH / 2})`}
          className="fill-slate-600 text-[11px] font-medium"
        >
          Прибутковість, %
        </text>

        {/* Markowitz benchmark */}
        <line
          x1={pad.left}
          y1={markowitzY}
          x2={pad.left + plotW}
          y2={markowitzY}
          stroke="#0F172A"
          strokeWidth={1.5}
          strokeDasharray="5 4"
        />

        <path d={buildPath(abc.convergence)} fill="none" stroke="#D97706" strokeWidth={2} />
        <path d={buildPath(aco.convergence)} fill="none" stroke="#0284C7" strokeWidth={2} />
        <path d={buildPath(firefly.convergence)} fill="none" stroke="#059669" strokeWidth={2} />

        {hoverIter !== null && (
          <line
            x1={scaleX(hoverIter)}
            y1={pad.top}
            x2={scaleX(hoverIter)}
            y2={pad.top + plotH}
            stroke="#94A3B8"
            strokeWidth={1}
            strokeDasharray="3 2"
          />
        )}
      </svg>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-slate-900 border-t border-dashed inline-block" />
          Межа Марковіца
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-amber-600 inline-block" />
          ABC (Бджоли)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-sky-600 inline-block" />
          ACO (Мурахи)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-emerald-600 inline-block" />
          Firefly (Світляки)
        </span>
      </div>
    </div>
  );
};
