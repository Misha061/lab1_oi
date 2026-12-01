export type AlgorithmId = 'markowitz' | 'abc' | 'aco' | 'firefly';

export interface Asset {
  id: string;
  ticker: string;
  name: string;
  expectedReturn: number; // Annualized expected return in %
  risk: number; // Annualized standard deviation in %
}

export interface MarketPreset {
  id: string;
  name: string;
  description: string;
  defaultRiskLimit: number;
  riskFreeRate: number;
  assets: Asset[];
  correlations: number[][];
}

export interface AlgorithmParams {
  iterations: number;
  populationSize: number;
  riskFreeRate: number;
  seed: number;
  abcLimit: number;
  acoArchiveSize: number;
  acoXi: number;
  acoQ: number;
  fireflyBeta0: number;
  fireflyGamma: number;
  fireflyAlpha: number;
}

export interface SolutionSample {
  risk: number;
  expectedReturn: number;
  feasible: boolean;
  iteration: number;
}

export interface ConvergencePoint {
  iteration: number;
  bestReturn: number;
  bestRisk: number;
  feasible: boolean;
}

export interface PortfolioResult {
  id: AlgorithmId;
  name: string;
  shortName: string;
  weights: number[];
  expectedReturn: number;
  risk: number;
  sharpeRatio: number;
  feasible: boolean;
  executionMs: number;
  samples: SolutionSample[];
  convergence: ConvergencePoint[];
}

export interface FrontierPoint {
  risk: number;
  expectedReturn: number;
  weights: number[];
}

export interface OptimizationOutput {
  frontier: FrontierPoint[];
  minAchievableRisk: number;
  maxAchievableReturn: number;
  markowitz: PortfolioResult;
  abc: PortfolioResult;
  aco: PortfolioResult;
  firefly: PortfolioResult;
  covariance: number[][];
}
