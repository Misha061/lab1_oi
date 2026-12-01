import React, { useMemo, useState } from 'react';
import { Asset, FrontierPoint, PortfolioResult } from '../types/portfolio';

interface RiskReturnChartProps {
  title: string;
  subtitle?: string;
  assets: Asset[];
  frontier: FrontierPoint[];
  riskLimit: number;
  markowitz: PortfolioResult;
  portfolios: PortfolioResult[];
  distributionResult?: PortfolioResult;
  height?: number;
  showAssets?: boolean;
}

const METHOD_COLORS: Record<string, string> = {
  markowitz: '#0F172A',
  abc: '#D97706',
  aco: '#0284C7',
  firefly: '#059669',
};

interface HoverTarget {
  x: number;
  y: number;
  label: string;
  risk: number;
  expectedReturn: number;
  extra?: string;
}

export const RiskReturnChart: React.FC<RiskReturnChartProps> = ({
  title,
  subtitle,
  assets,
  frontier,
  riskLimit,
  markowitz,
  portfolios,
  distributionResult,
  height = 360,
  showAssets = true,
}) => {
  const [hover, setHover] = useState<HoverTarget | null>(null);

  const width = 640;
  const pad = { top: 22, right: 24, bottom: 44, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const bounds = useMemo(() => {
    const allRisks: number[] = [riskLimit, markowitz.risk];
    const allReturns: number[] = [markowitz.expectedReturn];

    for (const f of frontier) {
      allRisks.push(f.risk);
      allReturns.push(f.expectedReturn);
    }
    if (showAssets) {
      for (const a of assets) {
        allRisks.push(a.risk);
        allReturns.push(a.expectedReturn);
      }
    }
    for (const p of portfolios) {
      allRisks.push(p.risk);
      allReturns.push(p.expectedReturn);
    }
    if (distributionResult) {
      for (const s of distributionResult.samples) {
        allRisks.push(s.risk);
        allReturns.push(s.expectedReturn);
      }
    }

    const minR = Math.max(0, Math.min(...allRisks) * 0.88);
    const maxR = Math.max(...allRisks) * 1.08;
    const minRet = Math.max(0, Math.min(...allReturns) * 0.85);
    const maxRet = Math.max(...allReturns) * 1.08;

    return {
      minX: minR,
      maxX: maxR > minR ? maxR : minR + 5,
      minY: minRet,
      maxY: maxRet > minRet ? maxRet : minRet + 5,
    };
  }, [assets, distributionResult, frontier, markowitz, portfolios, riskLimit, showAssets]);

  const scaleX = (r: number) =>
    pad.left + ((r - bounds.minX) / (bounds.maxX - bounds.minX)) * plotW;
  const scaleY = (ret: number) =>
    pad.top + plotH - ((ret - bounds.minY) / (bounds.maxY - bounds.minY)) * plotH;

  const xTicks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count + 1 }, (_, i) => {
      const val = bounds.minX + (i / count) * (bounds.maxX - bounds.minX);
      return { val, pos: scaleX(val) };
    });
  }, [bounds]);

  const yTicks = useMemo(() => {
    const count = 5;
    return Array.from({ length: count + 1 }, (_, i) => {
      const val = bounds.minY + (i / count) * (bounds.maxY - bounds.minY);
      return { val, pos: scaleY(val) };
    });
  }, [bounds]);

  const frontierPath = useMemo(() => {
    if (frontier.length === 0) return '';
    return frontier
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${scaleX(pt.risk).toFixed(2)} ${scaleY(pt.expectedReturn).toFixed(2)}`)
      .join(' ');
  }, [frontier, bounds]);

  const riskLineX = scaleX(riskLimit);
  const clampedRiskLineX = Math.max(pad.left, Math.min(pad.left + plotW, riskLineX));

  const renderPortfolioMarker = (p: PortfolioResult) => {
    const cx = scaleX(p.risk);
    const cy = scaleY(p.expectedReturn);
    const color = METHOD_COLORS[p.id] || '#334155';

    const onEnter = () =>
      setHover({
        x: cx,
        y: cy,
        label: p.shortName,
        risk: p.risk,
        expectedReturn: p.expectedReturn,
        extra: `Шарп: ${p.sharpeRatio.toFixed(2)}${p.feasible ? '' : ' · поза обмеженням'}`,
      });

    if (p.id === 'markowitz') {
      const size = 6.5;
      const pts = `${cx},${cy - size} ${cx + size},${cy} ${cx},${cy + size} ${cx - size},${cy}`;
      return (
        <polygon
          key={p.id}
          points={pts}
          fill={color}
          stroke="#FFFFFF"
          strokeWidth={1.5}
          className="cursor-pointer transition-transform duration-150 hover:scale-125"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          onMouseEnter={onEnter}
          onMouseLeave={() => setHover(null)}
        />
      );
    }

    if (p.id === 'abc') {
      const s = 6;
      const pts = `${cx},${cy - s} ${cx + s},${cy + s * 0.8} ${cx - s},${cy + s * 0.8}`;
      return (
        <polygon
          key={p.id}
          points={pts}
          fill={color}
          stroke="#FFFFFF"
          strokeWidth={1.5}
          className="cursor-pointer transition-transform duration-150 hover:scale-125"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          onMouseEnter={onEnter}
          onMouseLeave={() => setHover(null)}
        />
      );
    }

    if (p.id === 'aco') {
      const s = 9;
      return (
        <rect
          key={p.id}
          x={cx - s / 2}
          y={cy - s / 2}
          width={s}
          height={s}
          rx={1.5}
          fill={color}
          stroke="#FFFFFF"
          strokeWidth={1.5}
          className="cursor-pointer transition-transform duration-150 hover:scale-125"
          style={{ transformOrigin: `${cx}px ${cy}px` }}
          onMouseEnter={onEnter}
          onMouseLeave={() => setHover(null)}
        />
      );
    }

    return (
      <circle
        key={p.id}
        cx={cx}
        cy={cy}
        r={5.5}
        fill={color}
        stroke="#FFFFFF"
        strokeWidth={1.5}
        className="cursor-pointer transition-transform duration-150 hover:scale-125"
        style={{ transformOrigin: `${cx}px ${cy}px` }}
        onMouseEnter={onEnter}
        onMouseLeave={() => setHover(null)}
      />
    );
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        {distributionResult && (
          <div className="text-xs text-slate-600 font-mono tabular-nums">
            R = {distributionResult.expectedReturn.toFixed(2)}% · σ ={' '}
            {distributionResult.risk.toFixed(2)}%
          </div>
        )}
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none overflow-visible"
          role="img"
          aria-label={title}
        >
          {/* Feasible region fill */}
          {riskLineX > pad.left && (
            <rect
              x={pad.left}
              y={pad.top}
              width={Math.max(0, clampedRiskLineX - pad.left)}
              height={plotH}
              fill="#F1F5F9"
              opacity={0.7}
            />
          )}

          {/* Grid lines */}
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
                {t.val.toFixed(1)}
              </text>
            </g>
          ))}

          {/* Axes border */}
          <rect
            x={pad.left}
            y={pad.top}
            width={plotW}
            height={plotH}
            fill="none"
            stroke="#CBD5E1"
            strokeWidth={1}
          />

          {/* Axis labels */}
          <text
            x={pad.left + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-medium"
          >
            Ризик (стандартне відхилення σ, %)
          </text>
          <text
            x={14}
            y={pad.top + plotH / 2}
            textAnchor="middle"
            transform={`rotate(-90, 14, ${pad.top + plotH / 2})`}
            className="fill-slate-600 text-[11px] font-medium"
          >
            Прибутковість E(R), %
          </text>

          {/* Risk limit line */}
          {riskLineX >= pad.left && riskLineX <= pad.left + plotW && (
            <g>
              <line
                x1={riskLineX}
                y1={pad.top}
                x2={riskLineX}
                y2={pad.top + plotH}
                stroke="#DC2626"
                strokeWidth={1.25}
                strokeDasharray="4 3"
              />
              <text
                x={Math.min(pad.left + plotW - 4, riskLineX + 5)}
                y={pad.top + 13}
                className="fill-red-600 text-[10px] font-mono font-medium"
              >
                σ_max={riskLimit.toFixed(1)}%
              </text>
            </g>
          )}

          {/* Markowitz Efficient Frontier */}
          {frontierPath && (
            <path
              d={frontierPath}
              fill="none"
              stroke="#0F172A"
              strokeWidth={2}
              strokeDasharray={distributionResult ? '5 3' : undefined}
              opacity={distributionResult ? 0.65 : 0.9}
            />
          )}

          {/* Distribution samples for single-algorithm chart */}
          {distributionResult &&
            distributionResult.samples.map((s, idx) => {
              const cx = scaleX(s.risk);
              const cy = scaleY(s.expectedReturn);
              const accent = METHOD_COLORS[distributionResult.id] || '#0284C7';
              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={2.7}
                  fill={s.feasible ? accent : '#94A3B8'}
                  opacity={s.feasible ? 0.45 : 0.28}
                  className="cursor-pointer"
                  onMouseEnter={() =>
                    setHover({
                      x: cx,
                      y: cy,
                      label: `Ітерація ${s.iteration}`,
                      risk: s.risk,
                      expectedReturn: s.expectedReturn,
                      extra: s.feasible ? 'Допустиме рішення' : 'Перевищення ризику',
                    })
                  }
                  onMouseLeave={() => setHover(null)}
                />
              );
            })}

          {/* Individual assets */}
          {showAssets &&
            assets.map((a) => {
              const cx = scaleX(a.risk);
              const cy = scaleY(a.expectedReturn);
              return (
                <g key={a.id}>
                  <circle
                    cx={cx}
                    cy={cy}
                    r={3.5}
                    fill="#64748B"
                    stroke="#FFFFFF"
                    strokeWidth={1}
                    className="cursor-pointer"
                    onMouseEnter={() =>
                      setHover({
                        x: cx,
                        y: cy,
                        label: `${a.ticker} — ${a.name}`,
                        risk: a.risk,
                        expectedReturn: a.expectedReturn,
                        extra: 'Окремий актив (100%)',
                      })
                    }
                    onMouseLeave={() => setHover(null)}
                  />
                  <text
                    x={cx + 6}
                    y={cy + 3}
                    className="fill-slate-600 text-[9.5px] font-mono pointer-events-none"
                  >
                    {a.ticker}
                  </text>
                </g>
              );
            })}

          {/* Markowitz optimal marker */}
          {renderPortfolioMarker(markowitz)}

          {/* Swarm portfolio markers */}
          {portfolios.map((p) => renderPortfolioMarker(p))}

          {/* Interactive Tooltip inside SVG */}
          {hover && (
            <g className="pointer-events-none">
              <rect
                x={Math.min(width - 195, Math.max(pad.left, hover.x + 10))}
                y={Math.max(pad.top, hover.y - 48)}
                width={185}
                height={hover.extra ? 52 : 38}
                rx={6}
                fill="#0F172A"
                opacity={0.94}
              />
              <text
                x={Math.min(width - 185, Math.max(pad.left + 8, hover.x + 18))}
                y={Math.max(pad.top + 15, hover.y - 33)}
                className="fill-white text-[10.5px] font-semibold"
              >
                {hover.label.slice(0, 26)}
              </text>
              <text
                x={Math.min(width - 185, Math.max(pad.left + 8, hover.x + 18))}
                y={Math.max(pad.top + 29, hover.y - 19)}
                className="fill-slate-200 text-[10px] font-mono tabular-nums"
              >
                E(R)={hover.expectedReturn.toFixed(2)}% · σ={hover.risk.toFixed(2)}%
              </text>
              {hover.extra && (
                <text
                  x={Math.min(width - 185, Math.max(pad.left + 8, hover.x + 18))}
                  y={Math.max(pad.top + 42, hover.y - 6)}
                  className="fill-slate-400 text-[9.5px]"
                >
                  {hover.extra}
                </text>
              )}
            </g>
          )}
        </svg>
      </div>

      {/* Legend */}
      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 h-0.5 bg-slate-900 inline-block" />
          Межа Марковіца
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rotate-45 bg-slate-900 inline-block" />
          Оптимум Марковіца
        </span>
        {portfolios.some((p) => p.id === 'abc') && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-amber-600 inline-block" style={{ clipPath: 'polygon(50% 0%, 100% 100%, 0% 100%)' }} />
            ABC (Бджоли)
          </span>
        )}
        {portfolios.some((p) => p.id === 'aco') && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-sky-600 inline-block" />
            ACO (Мурахи)
          </span>
        )}
        {portfolios.some((p) => p.id === 'firefly') && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            Firefly (Світляки)
          </span>
        )}
        {distributionResult && (
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-400 opacity-60 inline-block" />
            Поза обмеженням σ_max
          </span>
        )}
      </div>
    </div>
  );
};
