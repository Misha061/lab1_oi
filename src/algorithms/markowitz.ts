import {
  portfolioRisk,
  portfolioReturn,
  projectOntoSimplex,
  sharpeRatio,
} from '../math/matrix';
import { FrontierPoint, PortfolioResult } from '../types/portfolio';

function estimateSpectralNorm(matrix: number[][]): number {
  const n = matrix.length;
  if (n === 0) return 1;
  let v = new Array<number>(n).fill(1 / Math.sqrt(n));
  let eigenvalue = 1;

  for (let iter = 0; iter < 20; iter++) {
    const next = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      let sum = 0;
      const row = matrix[i];
      for (let j = 0; j < n; j++) {
        sum += row[j] * v[j];
      }
      next[i] = sum;
    }
    const norm = Math.sqrt(next.reduce((s, x) => s + x * x, 0));
    if (norm < 1e-12) return 1;
    eigenvalue = norm;
    v = next.map((x) => x / norm);
  }
  return Math.max(1e-6, eigenvalue);
}

/**
 * Solves min_{w in simplex} 0.5 * w^T * Sigma * w - lambda * w^T * mu
 * using Nesterov Accelerated Projected Gradient (FISTA).
 */
function solveParametricMarkowitz(
  returns: number[],
  covariance: number[][],
  lambda: number,
  lipschitz: number,
  initialWeights?: number[]
): number[] {
  const n = returns.length;
  const step = 1 / lipschitz;

  let x = initialWeights ? [...initialWeights] : new Array<number>(n).fill(1 / n);
  let y = [...x];
  let t = 1;

  for (let iter = 0; iter < 300; iter++) {
    const grad = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      let rowSum = 0;
      const row = covariance[i];
      for (let j = 0; j < n; j++) {
        rowSum += row[j] * y[j];
      }
      grad[i] = rowSum - lambda * returns[i];
    }

    const candidate = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      candidate[i] = y[i] - step * grad[i];
    }
    const xNext = projectOntoSimplex(candidate);

    let diff = 0;
    for (let i = 0; i < n; i++) {
      diff += Math.abs(xNext[i] - x[i]);
    }

    const tNext = 0.5 * (1 + Math.sqrt(1 + 4 * t * t));
    const momentum = (t - 1) / tNext;
    const yNext = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      yNext[i] = xNext[i] + momentum * (xNext[i] - x[i]);
    }

    x = xNext;
    y = yNext;
    t = tNext;

    if (diff < 1e-9 && iter > 25) {
      break;
    }
  }

  return x;
}

export function solveMarkowitz(
  returns: number[],
  covariance: number[][],
  riskLimit: number,
  riskFreeRate: number
): {
  optimal: PortfolioResult;
  frontier: FrontierPoint[];
  minAchievableRisk: number;
  maxAchievableReturn: number;
} {
  const t0 = performance.now();
  const n = returns.length;
  const lipschitz = estimateSpectralNorm(covariance);

  // 1. Global Minimum Variance Portfolio (lambda = 0)
  const gmvpWeights = solveParametricMarkowitz(returns, covariance, 0, lipschitz);
  const minRisk = portfolioRisk(gmvpWeights, covariance);
  const minRet = portfolioReturn(gmvpWeights, returns);

  // 2. Maximum Return Portfolio (100% in highest return asset)
  let maxAssetIdx = 0;
  for (let i = 1; i < n; i++) {
    if (returns[i] > returns[maxAssetIdx]) {
      maxAssetIdx = i;
    }
  }
  const maxRetWeights = new Array<number>(n).fill(0);
  maxRetWeights[maxAssetIdx] = 1;
  const maxRetRisk = portfolioRisk(maxRetWeights, covariance);
  const maxRet = returns[maxAssetIdx];

  // 3. Find upper lambda where portfolio essentially reaches maxRetRisk
  let lambdaHi = 1;
  for (let k = 0; k < 25; k++) {
    const w = solveParametricMarkowitz(returns, covariance, lambdaHi, lipschitz);
    const r = portfolioReturn(w, returns);
    if (maxRet - r < 1e-4) break;
    lambdaHi *= 2;
  }

  // 4. Sample Efficient Frontier smoothly across lambda
  const frontier: FrontierPoint[] = [
    { risk: minRisk, expectedReturn: minRet, weights: gmvpWeights },
  ];

  const steps = 48;
  let prevWeights = gmvpWeights;
  for (let s = 1; s < steps; s++) {
    const frac = s / steps;
    const lambda = lambdaHi * Math.pow(frac, 2.6);
    const w = solveParametricMarkowitz(returns, covariance, lambda, lipschitz, prevWeights);
    prevWeights = w;
    const risk = portfolioRisk(w, covariance);
    const ret = portfolioReturn(w, returns);
    const last = frontier[frontier.length - 1];
    if (Math.hypot(risk - last.risk, ret - last.expectedReturn) > 1e-3) {
      frontier.push({ risk, expectedReturn: ret, weights: w });
    }
  }
  const lastPoint = frontier[frontier.length - 1];
  if (Math.hypot(maxRetRisk - lastPoint.risk, maxRet - lastPoint.expectedReturn) > 1e-3) {
    frontier.push({ risk: maxRetRisk, expectedReturn: maxRet, weights: maxRetWeights });
  }

  // 5. Solve exact constrained optimum: max return subject to risk <= riskLimit
  let optWeights: number[];
  let feasible = true;

  if (riskLimit < minRisk - 1e-5) {
    optWeights = gmvpWeights;
    feasible = false;
  } else if (riskLimit >= maxRetRisk - 1e-5) {
    optWeights = maxRetWeights;
  } else {
    let lo = 0;
    let hi = lambdaHi;
    let bestW = gmvpWeights;

    for (let iter = 0; iter < 42; iter++) {
      const mid = 0.5 * (lo + hi);
      const w = solveParametricMarkowitz(returns, covariance, mid, lipschitz, bestW);
      const risk = portfolioRisk(w, covariance);
      if (risk <= riskLimit) {
        lo = mid;
        bestW = w;
      } else {
        hi = mid;
      }
    }
    optWeights = bestW;
  }

  const optRet = portfolioReturn(optWeights, returns);
  const optRisk = portfolioRisk(optWeights, covariance);
  const executionMs = performance.now() - t0;

  return {
    optimal: {
      id: 'markowitz',
      name: 'Метод Марковіца (Mean-Variance)',
      shortName: 'Марковіц',
      weights: optWeights,
      expectedReturn: optRet,
      risk: optRisk,
      sharpeRatio: sharpeRatio(optRet, optRisk, riskFreeRate),
      feasible,
      executionMs,
      samples: [],
      convergence: [],
    },
    frontier,
    minAchievableRisk: minRisk,
    maxAchievableReturn: maxRet,
  };
}
