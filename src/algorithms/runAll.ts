import { buildCovarianceMatrix } from '../math/matrix';
import { AlgorithmParams, Asset, OptimizationOutput } from '../types/portfolio';
import { runABCPortfolio } from './abc';
import { runACOPortfolio } from './aco';
import { runFireflyPortfolio } from './firefly';
import { solveMarkowitz } from './markowitz';

export function runPortfolioOptimization(
  assets: Asset[],
  correlations: number[][],
  riskLimit: number,
  params: AlgorithmParams
): OptimizationOutput {
  const returns = assets.map((a) => a.expectedReturn);
  const covariance = buildCovarianceMatrix(assets, correlations);

  const markowitzData = solveMarkowitz(
    returns,
    covariance,
    riskLimit,
    params.riskFreeRate
  );

  const abc = runABCPortfolio(returns, covariance, riskLimit, params);
  const aco = runACOPortfolio(returns, covariance, riskLimit, params);
  const firefly = runFireflyPortfolio(returns, covariance, riskLimit, params);

  return {
    frontier: markowitzData.frontier,
    minAchievableRisk: markowitzData.minAchievableRisk,
    maxAchievableReturn: markowitzData.maxAchievableReturn,
    markowitz: markowitzData.optimal,
    abc,
    aco,
    firefly,
    covariance,
  };
}
