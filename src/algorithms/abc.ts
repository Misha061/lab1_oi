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

interface BeeFoodSource {
  weights: number[];
  expectedReturn: number;
  risk: number;
  feasible: boolean;
  score: number;
  trials: number;
}

export function runABCPortfolio(
  returns: number[],
  covariance: number[][],
  riskLimit: number,
  params: AlgorithmParams
): PortfolioResult {
  const t0 = performance.now();
  const n = returns.length;
  const rng = createRng(params.seed + 101);
  const colonySize = Math.max(8, params.populationSize);
  const numSources = Math.max(4, Math.floor(colonySize / 2));
  const iterations = Math.max(10, params.iterations);
  const limit = Math.max(3, params.abcLimit);

  const samples: SolutionSample[] = [];
  const convergence: ConvergencePoint[] = [];

  const createSource = (weights: number[]): BeeFoodSource => {
    const evalRes = evaluatePenalizedFitness(weights, returns, covariance, riskLimit);
    return {
      weights,
      expectedReturn: evalRes.expectedReturn,
      risk: evalRes.risk,
      feasible: evalRes.feasible,
      score: evalRes.score,
      trials: 0,
    };
  };

  const sources: BeeFoodSource[] = [];
  for (let i = 0; i < numSources; i++) {
    sources.push(createSource(sampleSimplex(n, rng)));
  }

  let globalBest: BeeFoodSource = { ...sources[0], weights: [...sources[0].weights] };
  for (const s of sources) {
    if (isBetterPortfolio(s, globalBest)) {
      globalBest = { ...s, weights: [...s.weights] };
    }
  }

  const sampleStride = Math.max(1, Math.floor(iterations / 25));

  const mutateSource = (idx: number): number[] => {
    const candidate = [...sources[idx].weights];
    let partner = Math.floor(rng() * numSources);
    if (partner === idx && numSources > 1) {
      partner = (idx + 1) % numSources;
    }

    const dim1 = Math.floor(rng() * n);
    const phi1 = (rng() * 2 - 1) * 1.1;
    candidate[dim1] = candidate[dim1] + phi1 * (candidate[dim1] - sources[partner].weights[dim1]);

    if (n > 2 && rng() < 0.65) {
      const dim2 = Math.floor(rng() * n);
      const phi2 = (rng() * 2 - 1) * 0.85;
      candidate[dim2] = candidate[dim2] + phi2 * (candidate[dim2] - sources[partner].weights[dim2]);
    }

    return normalizeSimplex(candidate);
  };

  for (let iter = 1; iter <= iterations; iter++) {
    // 1. Employed bees phase
    for (let i = 0; i < numSources; i++) {
      const candWeights = mutateSource(i);
      const cand = createSource(candWeights);

      if (iter % sampleStride === 0 || iter === iterations) {
        samples.push({
          risk: cand.risk,
          expectedReturn: cand.expectedReturn,
          feasible: cand.feasible,
          iteration: iter,
        });
      }

      if (isBetterPortfolio(cand, sources[i]) || cand.score > sources[i].score) {
        sources[i] = cand;
        if (isBetterPortfolio(cand, globalBest)) {
          globalBest = { ...cand, weights: [...cand.weights] };
        }
      } else {
        sources[i].trials += 1;
      }
    }

    // 2. Onlooker bees phase (fitness-proportional selection)
    const minScore = Math.min(...sources.map((s) => s.score));
    const fitnessValues = sources.map((s) => Math.max(1e-6, s.score - minScore + 1));
    const totalFitness = fitnessValues.reduce((acc, v) => acc + v, 0);

    for (let k = 0; k < numSources; k++) {
      let r = rng() * totalFitness;
      let selected = numSources - 1;
      for (let i = 0; i < numSources; i++) {
        r -= fitnessValues[i];
        if (r <= 0) {
          selected = i;
          break;
        }
      }

      const candWeights = mutateSource(selected);
      const cand = createSource(candWeights);

      if (iter % sampleStride === 0 || iter === iterations) {
        samples.push({
          risk: cand.risk,
          expectedReturn: cand.expectedReturn,
          feasible: cand.feasible,
          iteration: iter,
        });
      }

      if (isBetterPortfolio(cand, sources[selected]) || cand.score > sources[selected].score) {
        sources[selected] = cand;
        if (isBetterPortfolio(cand, globalBest)) {
          globalBest = { ...cand, weights: [...cand.weights] };
        }
      } else {
        sources[selected].trials += 1;
      }
    }

    // 3. Scout bees phase
    for (let i = 0; i < numSources; i++) {
      if (sources[i].trials >= limit) {
        const scout = createSource(sampleSimplex(n, rng));
        sources[i] = scout;
        if (isBetterPortfolio(scout, globalBest)) {
          globalBest = { ...scout, weights: [...scout.weights] };
        }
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
    id: 'abc',
    name: 'Штучний бджолиний алгоритм (ABC)',
    shortName: 'ABC (Бджоли)',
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
