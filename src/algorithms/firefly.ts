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

interface FireflyAgent {
  weights: number[];
  expectedReturn: number;
  risk: number;
  feasible: boolean;
  intensity: number;
}

export function runFireflyPortfolio(
  returns: number[],
  covariance: number[][],
  riskLimit: number,
  params: AlgorithmParams
): PortfolioResult {
  const t0 = performance.now();
  const n = returns.length;
  const rng = createRng(params.seed + 303);
  const popSize = Math.max(6, params.populationSize);
  const iterations = Math.max(10, params.iterations);
  const beta0 = Math.max(0.05, params.fireflyBeta0);
  const gamma = Math.max(0.01, params.fireflyGamma);
  const alpha0 = Math.max(0.01, params.fireflyAlpha);

  const samples: SolutionSample[] = [];
  const convergence: ConvergencePoint[] = [];

  const evaluateFirefly = (weights: number[]): FireflyAgent => {
    const res = evaluatePenalizedFitness(weights, returns, covariance, riskLimit);
    return {
      weights,
      expectedReturn: res.expectedReturn,
      risk: res.risk,
      feasible: res.feasible,
      intensity: res.score,
    };
  };

  const fireflies: FireflyAgent[] = [];
  for (let i = 0; i < popSize; i++) {
    fireflies.push(evaluateFirefly(sampleSimplex(n, rng)));
  }

  let globalBest: FireflyAgent = {
    ...fireflies[0],
    weights: [...fireflies[0].weights],
  };
  for (const f of fireflies) {
    if (isBetterPortfolio(f, globalBest)) {
      globalBest = { ...f, weights: [...f.weights] };
    }
  }

  const sampleStride = Math.max(1, Math.floor(iterations / 25));

  for (let iter = 1; iter <= iterations; iter++) {
    const alpha = alpha0 * Math.pow(0.97, iter * (40 / iterations));

    for (let i = 0; i < popSize; i++) {
      let moved = false;
      for (let j = 0; j < popSize; j++) {
        if (fireflies[j].intensity > fireflies[i].intensity) {
          moved = true;
          let sqDist = 0;
          for (let d = 0; d < n; d++) {
            const diff = fireflies[i].weights[d] - fireflies[j].weights[d];
            sqDist += diff * diff;
          }

          const beta = beta0 * Math.exp(-gamma * sqDist);
          const nextW = new Array<number>(n);
          for (let d = 0; d < n; d++) {
            const stepMove =
              beta * (fireflies[j].weights[d] - fireflies[i].weights[d]) +
              alpha * (rng() - 0.5);
            nextW[d] = fireflies[i].weights[d] + stepMove;
          }

          const normalized = normalizeSimplex(nextW);
          const updated = evaluateFirefly(normalized);
          fireflies[i] = updated;

          if (isBetterPortfolio(updated, globalBest)) {
            globalBest = { ...updated, weights: [...updated.weights] };
          }
        }
      }

      if (!moved) {
        // Brightest firefly performs a small local random walk
        const nextW = fireflies[i].weights.map((w) => w + alpha * 0.5 * (rng() - 0.5));
        const normalized = normalizeSimplex(nextW);
        const updated = evaluateFirefly(normalized);
        if (isBetterPortfolio(updated, fireflies[i]) || updated.intensity > fireflies[i].intensity) {
          fireflies[i] = updated;
          if (isBetterPortfolio(updated, globalBest)) {
            globalBest = { ...updated, weights: [...updated.weights] };
          }
        }
      }

      if (iter % sampleStride === 0 || iter === iterations) {
        samples.push({
          risk: fireflies[i].risk,
          expectedReturn: fireflies[i].expectedReturn,
          feasible: fireflies[i].feasible,
          iteration: iter,
        });
      }
    }

    convergence.push({
      iteration: iter,
      bestReturn: globalBest.expectedReturn,
      bestRisk: globalBest.risk,
      feasible: globalBest.feasible,
    });
  }

  const executionMs = performance.now() - t0;

  return {
    id: 'firefly',
    name: 'Алгоритм світляків (Firefly)',
    shortName: 'Firefly (Світляки)',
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
