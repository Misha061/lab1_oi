import React from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Asset } from '../types/portfolio';

interface AssetsEditorProps {
  assets: Asset[];
  correlations: number[][];
  onUpdateAssets: (assets: Asset[], correlations: number[][]) => void;
  onResetPreset: () => void;
}

export const AssetsEditor: React.FC<AssetsEditorProps> = ({
  assets,
  correlations,
  onUpdateAssets,
  onResetPreset,
}) => {
  const handleAssetChange = (
    index: number,
    field: keyof Asset,
    rawValue: string
  ) => {
    const next = assets.map((a, i) => {
      if (i !== index) return a;
      if (field === 'expectedReturn' || field === 'risk') {
        const parsed = parseFloat(rawValue);
        const val = Number.isFinite(parsed)
          ? field === 'risk'
            ? Math.max(0.2, Math.min(100, parsed))
            : Math.max(-50, Math.min(100, parsed))
          : a[field];
        return { ...a, [field]: val };
      }
      return { ...a, [field]: rawValue };
    });
    onUpdateAssets(next, correlations);
  };

  const handleAddAsset = () => {
    if (assets.length >= 12) return;
    const idx = assets.length + 1;
    const newAsset: Asset = {
      id: `custom-${Date.now()}`,
      ticker: `AST${idx}`,
      name: `Новий актив ${idx}`,
      expectedReturn: 10.5,
      risk: 14.0,
    };
    const nextAssets = [...assets, newAsset];
    const nextCorr = correlations.map((row) => [...row, 0.15]);
    nextCorr.push([...new Array(assets.length).fill(0.15), 1.0]);
    onUpdateAssets(nextAssets, nextCorr);
  };

  const handleRemoveAsset = (index: number) => {
    if (assets.length <= 3) return;
    const nextAssets = assets.filter((_, i) => i !== index);
    const nextCorr = correlations
      .filter((_, i) => i !== index)
      .map((row) => row.filter((_, j) => j !== index));
    onUpdateAssets(nextAssets, nextCorr);
  };

  const handleCorrelationChange = (i: number, j: number, raw: string) => {
    if (i === j) return;
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(-0.95, Math.min(0.95, parsed));
    const nextCorr = correlations.map((row) => [...row]);
    nextCorr[i][j] = clamped;
    nextCorr[j][i] = clamped;
    onUpdateAssets(assets, nextCorr);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Перелік інвестиційних активів
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Задайте очікувану річну прибутковість та власний ризик (волатильність) для кожного активу
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetPreset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Скинути набір
            </button>
            <button
              type="button"
              onClick={handleAddAsset}
              disabled={assets.length >= 12}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Додати актив
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <th className="py-2.5 px-4 w-28">Тікер</th>
                <th className="py-2.5 px-4">Назва активу</th>
                <th className="py-2.5 px-4 text-right w-40">Прибутковість μ, %</th>
                <th className="py-2.5 px-4 text-right w-40">Ризик σ, %</th>
                <th className="py-2.5 px-4 text-right w-20">Дії</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {assets.map((asset, idx) => (
                <tr key={asset.id} className="hover:bg-slate-50/50">
                  <td className="py-2 px-4">
                    <input
                      type="text"
                      value={asset.ticker}
                      maxLength={6}
                      onChange={(e) =>
                        handleAssetChange(idx, 'ticker', e.target.value.toUpperCase())
                      }
                      className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold uppercase border border-slate-200 rounded bg-white text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </td>
                  <td className="py-2 px-4">
                    <input
                      type="text"
                      value={asset.name}
                      onChange={(e) => handleAssetChange(idx, 'name', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm border border-slate-200 rounded bg-white text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </td>
                  <td className="py-2 px-4">
                    <input
                      type="number"
                      step="0.1"
                      value={asset.expectedReturn}
                      onChange={(e) =>
                        handleAssetChange(idx, 'expectedReturn', e.target.value)
                      }
                      className="w-full px-2.5 py-1.5 text-sm text-right font-mono tabular-nums border border-slate-200 rounded bg-white text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </td>
                  <td className="py-2 px-4">
                    <input
                      type="number"
                      step="0.1"
                      min="0.2"
                      value={asset.risk}
                      onChange={(e) => handleAssetChange(idx, 'risk', e.target.value)}
                      className="w-full px-2.5 py-1.5 text-sm text-right font-mono tabular-nums border border-slate-200 rounded bg-white text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </td>
                  <td className="py-2 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => handleRemoveAsset(idx)}
                      disabled={assets.length <= 3}
                      title="Видалити актив"
                      className="p-1.5 text-slate-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="text-sm font-semibold text-slate-900">
            Кореляційна матриця активів (ρ_ij)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Симетрична матриця парних кореляцій у діапазоні від -0.95 до 0.95 (використовується для побудови коваріаційної матриці Σ)
          </p>
        </div>

        <div className="overflow-x-auto p-4">
          <table className="border-collapse text-xs">
            <thead>
              <tr>
                <th className="p-1.5 text-left text-slate-500 font-medium">Актив</th>
                {assets.map((a) => (
                  <th
                    key={a.id}
                    className="p-1.5 text-center font-mono font-semibold text-slate-700 min-w-[66px]"
                  >
                    {a.ticker}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assets.map((rowAsset, i) => (
                <tr key={rowAsset.id}>
                  <td className="p-1.5 font-mono font-semibold text-slate-700 pr-3">
                    {rowAsset.ticker}
                  </td>
                  {assets.map((colAsset, j) => {
                    const val = correlations[i]?.[j] ?? (i === j ? 1 : 0);
                    return (
                      <td key={colAsset.id} className="p-1">
                        {i === j ? (
                          <div className="w-16 py-1.5 text-center font-mono tabular-nums text-slate-400 bg-slate-50 border border-slate-100 rounded">
                            1.00
                          </div>
                        ) : (
                          <input
                            type="number"
                            step="0.05"
                            min="-0.95"
                            max="0.95"
                            value={Number(val.toFixed(2))}
                            onChange={(e) =>
                              handleCorrelationChange(i, j, e.target.value)
                            }
                            className={`w-16 px-1.5 py-1.5 text-center font-mono tabular-nums border border-slate-200 rounded focus:outline-none focus:border-slate-400 ${
                              val < 0 ? 'bg-sky-50/50 text-sky-900' : 'bg-white text-slate-800'
                            }`}
                          />
                        )}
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
