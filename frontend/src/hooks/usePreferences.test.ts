import { describe, expect, it } from 'vitest';
import { DEFAULT_PREFERENCES, sanitizePreferences } from './usePreferences';
import { frontendToApiCreate } from '../api/mappers';
import type { Problem } from '../types/problem';

describe('sanitizePreferences', () => {
  it('falls back to defaults for missing or invalid values', () => {
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(sanitizePreferences({ timeLimitMs: 'abc', memoryLimitMb: 512 })).toEqual({ ...DEFAULT_PREFERENCES, memoryLimitMb: 512 });
  });

  it('clamps to the ranges the backend accepts', () => {
    const p = sanitizePreferences({ timeLimitMs: 10, memoryLimitMb: 99999, bruteForceMaxN: 0, stressIterations: 1e6 });
    expect(p).toEqual({ timeLimitMs: 100, memoryLimitMb: 4096, bruteForceMaxN: 2, stressIterations: 2000 });
  });
});

describe('frontendToApiCreate', () => {
  const base = {
    title: 'Sum', shortIdea: 'add numbers', difficulty: 'Div. 2 A (800-1100)', intendedAlgorithm: '', constraints: '',
    timeLimitMs: 1500, memoryLimitMb: 256, preferredLanguage: 'C++17',
  } as Problem;

  it('sends formats, samples and verification options', () => {
    const p = frontendToApiCreate({ ...base, inputFormat: 'n then a', outputFormat: 'sum',
      sampleInput: '3\n1 2 3', sampleOutput: '6', bruteForceMaxN: 40, stressIterations: 250 });
    expect(p).toMatchObject({ input_format: 'n then a', output_format: 'sum', sample_input: '3\n1 2 3',
      sample_output: '6', brute_force_max_n: 40, stress_iterations: 250, time_limit_seconds: 1.5 });
  });

  it('omits blank optional fields instead of sending placeholders', () => {
    const p = frontendToApiCreate({ ...base, inputFormat: '  ', sampleInput: '' });
    expect(p.input_format).toBeUndefined();
    expect(p.sample_input).toBeUndefined();
    expect(p.algorithm).toBeUndefined();
    expect(p.constraints_text).toBeUndefined();
  });
});
