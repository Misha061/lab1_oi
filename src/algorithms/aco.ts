import {
  createRng,
  evaluatePenalizedFitness,
  isBetterPortfolio,
  normalizeSimplex,
  sampleSimplex,
  sharpeRatio,
} from '../math/matrix';
import {
  AlgorithmParams,
  ConvergencePoint,
  PortfolioResult,
  SolutionSample,
} from '../types/portfolio';

interface AntArchiveEntry {
  weights: number[];
  expectedReturn: number;
  risk: number;
  feasible: boolean;
  score: number;
}

function sampleGaussian(rng: () => number): number {
  const u1 = Math.max(1e-12, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Continuous Ant Colony Optimization (ACO_R) adapted for portfolio weights on the simplex.
 */
export function runACOPortfolio(
  returns: number[],
  covariance: number[][],
  riskLimit: number,
  params: AlgorithmParams
): PortfolioResult {
  const t0 = performance.now();
  const n = returns.length;
  const rng = createRng(params.seed + 202);
  const nAnts = Math.max(6, params.populationSize);
  const archiveSize = Math.max(6, params.acoArchiveSize);
  const iterations = Math.max(10, params.iterations);
  const xi = Math.max(0.1, Math.min(2.0, params.acoXi));
  const q = Math.max(0.05, Math.min(1.5, params.acoQ));

  const samples: SolutionSample[] = [];
  const convergence: ConvergencePoint[] = [];

  const evalEntry = (weights: number[]): AntArchiveEntry => {
    const res = evaluatePenalizedFitness(weights, returns, covariance, riskLimit);
    return {
      weights,
      expectedReturn: res.expectedReturn,
      risk: res.risk,
      feasible: res.feasible,
      score: res.score,
    };
  };

  const sortArchive = (entries: AntArchiveEntry[]) => {
    entries.sort((a, b) => {
      if (a.feasible !== b.feasible) return a.feasible ? -1 : 1;
      if (a.feasible && b.feasible) return b.expectedReturn - a.expectedReturn;
      return b.score - a.score;
    });
  };

  let archive: AntArchiveEntry[] = [];
  for (let i = 0; i < archiveSize; i++) {
    archive.push(evalEntry(sampleSimplex(n, rng)));
  }
  sortArchive(archive);

  let globalBest: AntArchiveEntry = {
    ...archive[0],
    weights: [...archive[0].weights],
  };

  // Precompute rank weights according to Gaussian kernel
  const rankWeights = new Array<number>(archiveSize);
  const denom = q * archiveSize;
  let rankSum = 0;
  for (let l = 0; l < archiveSize; l++) {
    const w =
      (1 / (denom * Math.sqrt(2 * Math.PI))) *
      Math.exp(-(l * l) / (2 * denom * denom));
    rankWeights[l] = w;
    rankSum += w;
  }
  for (let l = 0; l < archiveSize; l++) {
    rankWeights[l] /= rankSum;
  }

  const sampleStride = Math.max(1, Math.floor(iterations / 25));

  for (let iter = 1; iter <= iterations; iter++) {
    const newAnts: AntArchiveEntry[] = [];

    for (let a = 0; a < nAnts; a++) {
      // Roulette wheel choice of guiding solution from archive
      let r = rng();
      let chosenIdx = archiveSize - 1;
      for (let l = 0; l < archiveSize; l++) {
        r -= rankWeights[l];
        if (r <= 0) {
          chosenIdx = l;
          break;
        }
      }

      const guide = archive[chosenIdx];
      const candWeights = new Array<number>(n);

      for (let dim = 0; dim < n; dim++) {
        let distSum = 0;
        for (let e = 0; e < archiveSize; e++) {
          distSum += Math.abs(archive[e].weights[dim] - guide.weights[dim]);
        }
        const sigma = Math.max(1e-4, (xi * distSum) / Math.max(1, archiveSize - 1));
        candWeights[dim] = guide.weights[dim] + sigma * sampleGaussian(rng);
      }

      const normalized = normalizeSimplex(candWeights);
      const entry = evalEntry(normalized);
      newAnts.push(entry);

      if (iter % sampleStride === 0 || iter === iterations) {
        samples.push({
          risk: entry.risk,
          expectedReturn: entry.expectedReturn,
          feasible: entry.feasible,
          iteration: iter,
        });
      }

      if (isBetterPortfolio(entry, globalBest)) {
        globalBest = { ...entry, weights: [...entry.weights] };
      }
    }

    archive = archive.concat(newAnts);
    sortArchive(archive);
    archive = archive.slice(0, archiveSize);

    convergence.push({
      iteration: iter,
      bestReturn: globalBest.expectedReturn,
      bestRisk: globalBest.risk,
      feasible: globalBest.feasible,
    });
  }

  const executionMs = performance.now() - t0;

  return {
    id: 'aco',
    name: 'Мурашиний алгоритм (ACO)',
    shortName: 'ACO (Мурахи)',
    weights: globalBest.weights,
    expectedReturn: globalBest.expectedReturn,
    risk: globalBest.risk,
    sharpeRatio: sharpeRatio(globalBest.expectedReturn, globalBest.risk, params.riskFreeRate),
    feasible: globalBest.feasible,
    executionMs,
    samples,
    convergence,
  };
}
