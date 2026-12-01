import { useMemo, useState } from 'react';
import { AlertTriangle, Play, Shuffle } from 'lucide-react';
import { runPortfolioOptimization } from './algorithms/runAll';
import { AssetsEditor } from './components/AssetsEditor';
import { ComparisonTable } from './components/ComparisonTable';
import { ConvergenceChart } from './components/ConvergenceChart';
import { ParamsEditor } from './components/ParamsEditor';
import { RiskReturnChart } from './components/RiskReturnChart';
import { WeightsChart } from './components/WeightsChart';
import { DEFAULT_PARAMS, MARKET_PRESETS } from './data/presets';
import { AlgorithmParams, Asset } from './types/portfolio';

type ActiveTab = 'charts' | 'comparison' | 'assets' | 'params';

const TAB_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'charts', label: 'Графіки та розподіл' },
  { id: 'comparison', label: 'Порівняння методів' },
  { id: 'assets', label: 'Активи та ризик' },
  { id: 'params', label: 'Параметри' },
];

export default function App() {
  const initialPreset = MARKET_PRESETS[0];

  const [activeTab, setActiveTab] = useState<ActiveTab>('charts');
  const [presetId, setPresetId] = useState<string>(initialPreset.id);
  const [assets, setAssets] = useState<Asset[]>(() =>
    initialPreset.assets.map((a) => ({ ...a }))
  );
  const [correlations, setCorrelations] = useState<number[][]>(() =>
    initialPreset.correlations.map((row) => [...row])
  );
  const [riskLimit, setRiskLimit] = useState<number>(initialPreset.defaultRiskLimit);
  const [params, setParams] = useState<AlgorithmParams>({
    ...DEFAULT_PARAMS,
    riskFreeRate: initialPreset.riskFreeRate,
  });
  const [runCounter, setRunCounter] = useState<number>(0);

  const optimization = useMemo(() => {
    void runCounter;
    return runPortfolioOptimization(assets, correlations, riskLimit, params);
  }, [assets, correlations, riskLimit, params, runCounter]);

  const allPortfolios = useMemo(
    () => [
      optimization.markowitz,
      optimization.abc,
      optimization.aco,
      optimization.firefly,
    ],
    [optimization]
  );

  const swarmPortfolios = useMemo(
    () => [optimization.abc, optimization.aco, optimization.firefly],
    [optimization]
  );

  const maxAssetRisk = useMemo(() => {
    const maxR = Math.max(...assets.map((a) => a.risk));
    return Math.ceil(maxR + 2);
  }, [assets]);

  const handleSelectPreset = (nextPresetId: string) => {
    const found = MARKET_PRESETS.find((p) => p.id === nextPresetId);
    if (!found) return;
    setPresetId(found.id);
    setAssets(found.assets.map((a) => ({ ...a })));
    setCorrelations(found.correlations.map((row) => [...row]));
    setRiskLimit(found.defaultRiskLimit);
    setParams((prev) => ({ ...prev, riskFreeRate: found.riskFreeRate }));
  };

  const handleResetPreset = () => {
    handleSelectPreset(presetId === 'custom' ? MARKET_PRESETS[0].id : presetId);
  };

  const handleUpdateAssets = (nextAssets: Asset[], nextCorr: number[][]) => {
    setPresetId('custom');
    setAssets(nextAssets);
    setCorrelations(nextCorr);
  };

  const handleRunOptimization = () => {
    setRunCounter((c) => c + 1);
    if (activeTab === 'assets' || activeTab === 'params') {
      setActiveTab('charts');
    }
  };

  const handleRandomizeSeed = () => {
    setParams((prev) => ({
      ...prev,
      seed: ((prev.seed * 1103515245 + 12345) % 89999) + 1000,
    }));
  };

  const isRiskTooLow = riskLimit < optimization.minAchievableRisk - 0.01;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: Brand — Nav Links — Primary Action */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('charts')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            Оптимізація портфеля
          </button>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium"
            aria-label="Основна навігація"
          >
            {TAB_ITEMS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1.5 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-slate-900 text-slate-900'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleRunOptimization}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Запустити розрахунок
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {TAB_ITEMS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 border-b-2 ${
                  active
                    ? 'border-slate-900 text-slate-900'
                    : 'border-transparent text-slate-500'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="flex-1 max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Workspace Control Bar */}
        <section className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-1">
              <h1 className="text-lg font-semibold text-slate-900 text-balance">
                Порівняння ройових алгоритмів та моделі Марковіца
              </h1>
              <p className="text-xs text-slate-500">
                Максимізація очікуваної прибутковості портфеля E(R) за обмеження ризику σ_p ≤ σ_max · Активи: {assets.length} · Ітерації: {params.iterations}
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label
                  htmlFor="preset-select"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Набір активів
                </label>
                <select
                  id="preset-select"
                  value={presetId}
                  onChange={(e) => handleSelectPreset(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white text-slate-900 focus:outline-none focus:border-slate-400"
                >
                  {MARKET_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                  {presetId === 'custom' && (
                    <option value="custom">Користувацький набір</option>
                  )}
                </select>
              </div>

              <div className="min-w-[240px]">
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="risk-limit-slider" className="font-medium text-slate-600">
                    Обмеження ризику (σ_max)
                  </label>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {riskLimit.toFixed(1)}%
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <input
                    id="risk-limit-slider"
                    type="range"
                    min={Math.max(1, Math.floor(optimization.minAchievableRisk * 0.8))}
                    max={maxAssetRisk}
                    step={0.1}
                    value={riskLimit}
                    onChange={(e) => setRiskLimit(parseFloat(e.target.value))}
                    className="w-40 accent-slate-900 cursor-pointer"
                  />
                  <input
                    type="number"
                    min={0.5}
                    max={maxAssetRisk}
                    step={0.1}
                    value={riskLimit}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (Number.isFinite(v)) {
                        setRiskLimit(Math.max(0.5, Math.min(maxAssetRisk, v)));
                      }
                    }}
                    aria-label="Значення обмеження ризику у відсотках"
                    className="w-16 px-2 py-1 text-xs font-mono tabular-nums text-right border border-slate-200 rounded focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={handleRandomizeSeed}
                title="Перерахувати з новим випадковим початковим станом"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Новий seed ({params.seed})
              </button>
            </div>
          </div>

          {isRiskTooLow && (
            <div className="mt-4 px-3.5 py-2.5 bg-amber-50 border border-amber-200 rounded-md flex items-center gap-2.5 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                Задана межа ризику ({riskLimit.toFixed(2)}%) нижча за мінімально досяжний ризик портфеля GMVP (
                <span className="font-mono tabular-nums font-semibold">
                  {optimization.minAchievableRisk.toFixed(2)}%
                </span>
                ). Усі методи наближаються до портфеля мінімальної дисперсії.
              </span>
            </div>
          )}

          {/* 4-column summary strip */}
          <div className="mt-5 pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {allPortfolios.map((p) => {
              const diff = p.expectedReturn - optimization.markowitz.expectedReturn;
              return (
                <div
                  key={p.id}
                  className="border border-slate-200 rounded-md p-3.5 bg-slate-50/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 truncate">
                      {p.shortName}
                    </span>
                    <span
                      className={`text-[11px] font-medium ${
                        p.feasible ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {p.feasible ? 'В межах ризику' : 'Понад σ_max'}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="text-xl font-semibold font-mono tabular-nums text-slate-900">
                      {p.expectedReturn.toFixed(2)}%
                    </span>
                    <span className="text-xs font-mono tabular-nums text-slate-600">
                      σ = {p.risk.toFixed(2)}%
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>Шарп: {p.sharpeRatio.toFixed(2)}</span>
                    <span>
                      {p.id === 'markowitz'
                        ? 'Еталон'
                        : `ΔR: ${diff >= 0 ? '+' : ''}${diff.toFixed(2)}%`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tab View Content */}
        {activeTab === 'charts' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              <RiskReturnChart
                title="Зведене порівняння на площині ризик–прибутковість"
                subtitle="Ефективна межа Марковіца, окремі активи та оптимальні розв’язки чотирьох методів"
                assets={assets}
                frontier={optimization.frontier}
                riskLimit={riskLimit}
                markowitz={optimization.markowitz}
                portfolios={swarmPortfolios}
                showAssets={true}
              />

              <ConvergenceChart
                markowitzReturn={optimization.markowitz.expectedReturn}
                abc={optimization.abc}
                aco={optimization.aco}
                firefly={optimization.firefly}
              />
            </div>

            <div>
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Розподіл рішень на площині ризик–прибутковість для кожного алгоритму
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Досліджені популяцією кандидати-портфелі протягом ітерацій відносно ефективної межі Марковіца та обмеження σ_max
                </p>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <RiskReturnChart
                  title="Штучний бджолиний алгоритм (ABC)"
                  subtitle="Розподіл рішень робочих та спостерігачів"
                  assets={assets}
                  frontier={optimization.frontier}
                  riskLimit={riskLimit}
                  markowitz={optimization.markowitz}
                  portfolios={[optimization.abc]}
                  distributionResult={optimization.abc}
                  height={320}
                  showAssets={false}
                />

                <RiskReturnChart
                  title="Мурашиний алгоритм (ACO)"
                  subtitle="Розподіл рішень мурах за архівом феромонів"
                  assets={assets}
                  frontier={optimization.frontier}
                  riskLimit={riskLimit}
                  markowitz={optimization.markowitz}
                  portfolios={[optimization.aco]}
                  distributionResult={optimization.aco}
                  height={320}
                  showAssets={false}
                />

                <RiskReturnChart
                  title="Алгоритм світляків (Firefly)"
                  subtitle="Розподіл рішень за притяганням яскравості"
                  assets={assets}
                  frontier={optimization.frontier}
                  riskLimit={riskLimit}
                  markowitz={optimization.markowitz}
                  portfolios={[optimization.firefly]}
                  distributionResult={optimization.firefly}
                  height={320}
                  showAssets={false}
                />
              </div>
            </div>
          </div>
        )}

        {activeTab === 'comparison' && (
          <div className="space-y-6">
            <WeightsChart assets={assets} portfolios={allPortfolios} />
            <ComparisonTable
              assets={assets}
              markowitz={optimization.markowitz}
              portfolios={allPortfolios}
              riskLimit={riskLimit}
            />
          </div>
        )}

        {activeTab === 'assets' && (
          <AssetsEditor
            assets={assets}
            correlations={correlations}
            onUpdateAssets={handleUpdateAssets}
            onResetPreset={handleResetPreset}
          />
        )}

        {activeTab === 'params' && (
          <ParamsEditor
            params={params}
            onChange={setParams}
            onReset={() => setParams({ ...DEFAULT_PARAMS })}
          />
        )}
      </main>
    </div>
  );
}
