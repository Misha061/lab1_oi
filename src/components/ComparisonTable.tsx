import React from 'react';
import { Asset, PortfolioResult } from '../types/portfolio';

interface ComparisonTableProps {
  assets: Asset[];
  markowitz: PortfolioResult;
  portfolios: PortfolioResult[];
  riskLimit: number;
}

export const ComparisonTable: React.FC<ComparisonTableProps> = ({
  assets,
  markowitz,
  portfolios,
  riskLimit,
}) => {
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Зведена таблиця порівняння методів оптимізації
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Оцінка точності ройових алгоритмів відносно точного розв’язку Марковіца при обмеженні ризику σ_max ={' '}
            <span className="font-mono tabular-nums">{riskLimit.toFixed(2)}%</span>
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4">Метод оптимізації</th>
                <th className="py-2.5 px-4 text-right">Прибутковість E(R), %</th>
                <th className="py-2.5 px-4 text-right">Ризик σ, %</th>
                <th className="py-2.5 px-4 text-right">Коеф. Шарпа</th>
                <th className="py-2.5 px-4 text-right">Відхилення від Марковіца</th>
                <th className="py-2.5 px-4">Обмеження σ ≤ σ_max</th>
                <th className="py-2.5 px-4 text-right">Час, мс</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {portfolios.map((p) => {
                const delta = p.expectedReturn - markowitz.expectedReturn;
                const relCapture =
                  markowitz.expectedReturn > 0
                    ? (p.expectedReturn / markowitz.expectedReturn) * 100
                    : 100;

                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {p.name}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {p.expectedReturn.toFixed(3)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {p.risk.toFixed(3)}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {p.sharpeRatio.toFixed(3)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {p.id === 'markowitz'
                        ? '0.000% (еталон)'
                        : `${delta >= 0 ? '+' : ''}${delta.toFixed(3)} в.п. (${relCapture.toFixed(1)}%)`}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {p.feasible ? (
                        <span className="text-emerald-700 font-medium">Виконано</span>
                      ) : (
                        <span className="text-red-700 font-medium">Перевищено</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600">
                      {p.executionMs.toFixed(2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Матриця ваг активів в оптимальних портфелях (%)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Точний розподіл часток w_i (умова повної інвестиції: ∑w_i = 100%, w_i ≥ 0)
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4">Актив</th>
                <th className="py-2.5 px-4 text-right">Очік. дохідність</th>
                <th className="py-2.5 px-4 text-right">Власний ризик</th>
                {portfolios.map((p) => (
                  <th key={p.id} className="py-2.5 px-4 text-right whitespace-nowrap">
                    {p.shortName}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {assets.map((asset, idx) => (
                <tr key={asset.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-4">
                    <span className="font-mono text-xs font-semibold text-slate-800 mr-2">
                      {asset.ticker}
                    </span>
                    <span className="text-slate-700">{asset.name}</span>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    {asset.expectedReturn.toFixed(1)}%
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-slate-600">
                    {asset.risk.toFixed(1)}%
                  </td>
                  {portfolios.map((p) => {
                    const wPct = (p.weights[idx] ?? 0) * 100;
                    return (
                      <td
                        key={p.id}
                        className={`py-2.5 px-4 text-right font-mono tabular-nums ${
                          wPct >= 1 ? 'text-slate-900 font-medium' : 'text-slate-400'
                        }`}
                      >
                        {wPct.toFixed(2)}%
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
