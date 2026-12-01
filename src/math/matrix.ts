import { Asset } from '../types/portfolio';

export function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildCovarianceMatrix(assets: Asset[], correlations: number[][]): number[][] {
  const n = assets.length;
  const cov: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i === j) {
        cov[i][j] = assets[i].risk * assets[i].risk;
      } else {
        const rho = correlations[i]?.[j] ?? 0;
        const clampedRho = Math.max(-0.99, Math.min(0.99, rho));
        cov[i][j] = clampedRho * assets[i].risk * assets[j].risk;
      }
    }
  }

  return projectSymmetricPositiveSemiDefinite(cov);
}

/**
 * Ensures the covariance matrix is symmetric and positive semi-definite
 * using cyclic Jacobi eigenvalue decomposition and clipping negative eigenvalues.
 */
function projectSymmetricPositiveSemiDefinite(matrix: number[][]): number[][] {
  const n = matrix.length;
  if (n === 0) return [];

  const a: number[][] = matrix.map((row) => [...row]);
  const v: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (__, j) => (i === j ? 1 : 0))
  );

  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const avg = 0.5 * (a[i][j] + a[j][i]);
      a[i][j] = avg;
      a[j][i] = avg;
    }
  }

  const maxSweeps = 25;
  for (let sweep = 0; sweep < maxSweeps; sweep++) {
    let offDiag = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        offDiag += a[p][q] * a[p][q];
      }
    }
    if (offDiag < 1e-12) break;

    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = a[p][q];
        if (Math.abs(apq) < 1e-12) continue;

        const tau = (a[q][q] - a[p][p]) / (2 * apq);
        const t =
          tau >= 0
            ? 1 / (tau + Math.sqrt(1 + tau * tau))
            : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;

        const app = a[p][p];
        const aqq = a[q][q];
        a[p][p] = app - t * apq;
        a[q][q] = aqq + t * apq;
        a[p][q] = 0;
        a[q][p] = 0;

        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const arp = a[r][p];
          const arq = a[r][q];
          a[r][p] = c * arp - s * arq;
          a[p][r] = a[r][p];
          a[r][q] = s * arp + c * arq;
          a[q][r] = a[r][q];
        }

        for (let r = 0; r < n; r++) {
          const vrp = v[r][p];
          const vrq = v[r][q];
          v[r][p] = c * vrp - s * vrq;
          v[r][q] = s * vrp + c * vrq;
        }
      }
    }
  }

  const minEig = 1e-6;
  const eigenvalues = Array.from({ length: n }, (_, i) => Math.max(minEig, a[i][i]));

  const reconstructed: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      let sum = 0;
      for (let k = 0; k < n; k++) {
        sum += v[i][k] * eigenvalues[k] * v[j][k];
      }
      reconstructed[i][j] = sum;
      reconstructed[j][i] = sum;
    }
  }

  return reconstructed;
}

export function portfolioReturn(weights: number[], returns: number[]): number {
  let sum = 0;
  for (let i = 0; i < weights.length; i++) {
    sum += weights[i] * returns[i];
  }
  return sum;
}

export function portfolioVariance(weights: number[], covariance: number[][]): number {
  const n = weights.length;
  let variance = 0;
  for (let i = 0; i < n; i++) {
    const wi = weights[i];
    if (wi === 0) continue;
    let rowSum = 0;
    const row = covariance[i];
    for (let j = 0; j < n; j++) {
      rowSum += row[j] * weights[j];
    }
    variance += wi * rowSum;
  }
  return Math.max(0, variance);
}

export function portfolioRisk(weights: number[], covariance: number[][]): number {
  return Math.sqrt(portfolioVariance(weights, covariance));
}

export function sharpeRatio(
  expectedReturn: number,
  risk: number,
  riskFreeRate: number
): number {
  if (risk <= 1e-9) return 0;
  return (expectedReturn - riskFreeRate) / risk;
}

/**
 * Euclidean projection of a vector onto the probability simplex {w >= 0, sum(w) = 1}.
 */
export function projectOntoSimplex(v: number[]): number[] {
  const n = v.length;
  if (n === 0) return [];
  const u = [...v].sort((a, b) => b - a);
  let cssv = 0;
  let rho = -1;
  for (let j = 0; j < n; j++) {
    cssv += u[j];
    const t = (cssv - 1) / (j + 1);
    if (u[j] - t > 0) {
      rho = j;
    }
  }
  const theta =
    rho >= 0 ? (u.slice(0, rho + 1).reduce((s, val) => s + val, 0) - 1) / (rho + 1) : 0;
  return v.map((val) => Math.max(0, val - theta));
}

/**
 * Clips negative entries to 0 and normalizes to sum = 1.
 */
export function normalizeSimplex(v: number[]): number[] {
  const n = v.length;
  if (n === 0) return [];
  let sum = 0;
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const clipped = v[i] > 0 ? v[i] : 0;
    out[i] = clipped;
    sum += clipped;
  }
  if (sum <= 1e-12) {
    return new Array<number>(n).fill(1 / n);
  }
  for (let i = 0; i < n; i++) {
    out[i] /= sum;
  }
  return out;
}

/**
 * Samples uniformly from the probability simplex via Dirichlet(1, ..., 1).
 */
export function sampleSimplex(n: number, rng: () => number): number[] {
  const raw = new Array<number>(n);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const u = Math.max(1e-12, rng());
    const expVal = -Math.log(u);
    raw[i] = expVal;
    sum += expVal;
  }
  for (let i = 0; i < n; i++) {
    raw[i] /= sum;
  }
  return raw;
}

/**
 * Evaluates penalized fitness used by swarm algorithms to maximize expected return
 * subject to portfolio risk <= riskLimit.
 */
export function evaluatePenalizedFitness(
  weights: number[],
  returns: number[],
  covariance: number[][],
  riskLimit: number
): { expectedReturn: number; risk: number; feasible: boolean; score: number } {
  const expectedReturn = portfolioReturn(weights, returns);
  const risk = portfolioRisk(weights, covariance);
  const excess = Math.max(0, risk - riskLimit);
  const feasible = risk <= riskLimit + 1e-6;
  const score = feasible
    ? expectedReturn
    : expectedReturn - 25.0 * excess - 10.0 * excess * excess;

  return { expectedReturn, risk, feasible, score };
}

export function isBetterPortfolio(
  a: { expectedReturn: number; risk: number; feasible: boolean },
  b: { expectedReturn: number; risk: number; feasible: boolean }
): boolean {
  if (a.feasible !== b.feasible) {
    return a.feasible;
  }
  if (a.feasible && b.feasible) {
    return a.expectedReturn > b.expectedReturn;
  }
  return a.risk < b.risk;
}
