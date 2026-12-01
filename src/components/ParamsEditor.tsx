import React from 'react';
import { RotateCcw } from 'lucide-react';
import { AlgorithmParams } from '../types/portfolio';

interface ParamsEditorProps {
  params: AlgorithmParams;
  onChange: (next: AlgorithmParams) => void;
  onReset: () => void;
}

export const ParamsEditor: React.FC<ParamsEditorProps> = ({
  params,
  onChange,
  onReset,
}) => {
  const updateField = (field: keyof AlgorithmParams, raw: string, min: number, max: number) => {
    const parsed = parseFloat(raw);
    if (!Number.isFinite(parsed)) return;
    const clamped = Math.max(min, Math.min(max, parsed));
    onChange({ ...params, [field]: clamped });
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Загальні параметри експерименту
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Однакові базові умови запуску для порівняння швидкості збіжності та якості розв’язків
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Типові значення
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Кількість ітерацій
            </span>
            <input
              type="number"
              min={20}
              max={500}
              step={10}
              value={params.iterations}
              onChange={(e) => updateField('iterations', e.target.value, 20, 500)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Кількість агентів (популяція)
            </span>
            <input
              type="number"
              min={10}
              max={120}
              step={2}
              value={params.populationSize}
              onChange={(e) => updateField('populationSize', e.target.value, 10, 120)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Безризикова ставка R_f (%)
            </span>
            <input
              type="number"
              min={0}
              max={20}
              step={0.1}
              value={params.riskFreeRate}
              onChange={(e) => updateField('riskFreeRate', e.target.value, 0, 20)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Початковий seed (ГПВЧ)
            </span>
            <input
              type="number"
              min={1}
              max={99999}
              step={1}
              value={params.seed}
              onChange={(e) => updateField('seed', e.target.value, 1, 99999)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
            />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h4 className="text-sm font-semibold text-slate-900">
            Штучний бджолиний алгоритм (ABC)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Контроль переходу бджіл у фазу розвідників при відсутності покращень
          </p>
          <label className="block">
            <span className="block text-xs font-medium text-slate-700 mb-1">
              Ліміт спроб без покращення (limit)
            </span>
            <input
              type="number"
              min={3}
              max={100}
              step={1}
              value={params.abcLimit}
              onChange={(e) => updateField('abcLimit', e.target.value, 3, 100)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
            />
          </label>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h4 className="text-sm font-semibold text-slate-900">
            Мурашиний алгоритм (ACO)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Параметри неперервного архіву феромонних розподілів
          </p>
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Розмір архіву рішень (k)
              </span>
              <input
                type="number"
                min={6}
                max={80}
                step={2}
                value={params.acoArchiveSize}
                onChange={(e) => updateField('acoArchiveSize', e.target.value, 6, 80)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Швидкість випаровування / розсіювання (ξ)
              </span>
              <input
                type="number"
                min={0.1}
                max={2.0}
                step={0.05}
                value={params.acoXi}
                onChange={(e) => updateField('acoXi', e.target.value, 0.1, 2.0)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Селективність вибору з архіву (q)
              </span>
              <input
                type="number"
                min={0.05}
                max={1.5}
                step={0.05}
                value={params.acoQ}
                onChange={(e) => updateField('acoQ', e.target.value, 0.05, 1.5)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </label>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <h4 className="text-sm font-semibold text-slate-900">
            Алгоритм світляків (Firefly)
          </h4>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Налаштування притягання за яскравістю та поглинання середовища
          </p>
          <div className="space-y-3">
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Базова привабливість (β₀)
              </span>
              <input
                type="number"
                min={0.1}
                max={2.0}
                step={0.05}
                value={params.fireflyBeta0}
                onChange={(e) => updateField('fireflyBeta0', e.target.value, 0.1, 2.0)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Коефіцієнт поглинання світла (γ)
              </span>
              <input
                type="number"
                min={0.05}
                max={10.0}
                step={0.1}
                value={params.fireflyGamma}
                onChange={(e) => updateField('fireflyGamma', e.target.value, 0.05, 10.0)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-medium text-slate-700 mb-1">
                Крок стохастичного пошуку (α)
              </span>
              <input
                type="number"
                min={0.01}
                max={1.0}
                step={0.02}
                value={params.fireflyAlpha}
                onChange={(e) => updateField('fireflyAlpha', e.target.value, 0.01, 1.0)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-md focus:outline-none focus:border-slate-400"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
