import { afterEach, describe, expect, it, vi } from 'vitest';
import { spawnSync } from 'node:child_process';

afterEach(() => { vi.unstubAllEnvs(); vi.resetModules(); });

describe('release catalogue policy', () => {
  it('supports a deliberately limited flags-only build', async () => {
    vi.stubEnv('EXPO_PUBLIC_RELEASE_CATALOG', 'flags-only');
    vi.resetModules();
    const catalog = await import('./quiz-catalog');
    const { normalizeQuizCategory } = await import('../backend/categories');
    expect(catalog.browseGroups.map((group) => group.id)).toEqual(['flags']);
    for (const mode of ['casual', 'daily', 'friends'] as const) {
      expect(catalog.quizzesForMode(mode).map((quiz) => quiz.id)).toEqual(['flags']);
    }
    for (const id of ['football', 'baseball', 'basketball', 'brands', 'history', 'celebrities'] as const) {
      expect(catalog.getQuiz(id).id).toBe('flags');
      expect(catalog.supportsMode(id, 'casual')).toBe(false);
      expect(catalog.quickPlayQuiz(id).id).toBe('flags');
      expect(normalizeQuizCategory(id)).toBe('flags');
    }
    expect(catalog.quizzesForGroup('sports')).toEqual([]);
    expect(catalog.browsePath('sports')).toEqual(catalog.quizPath('flags'));
  });

  it('does not warm non-flag artwork at startup or for an old Friends room', async () => {
    vi.stubEnv('EXPO_PUBLIC_RELEASE_CATALOG', 'flags-only');
    vi.resetModules();
    const { startupQuizAssetPaths, friendQuizAssetPaths } = await import('./startup-assets');
    const { flagAssetPaths } = await import('./hosted-assets');
    expect(startupQuizAssetPaths()).toEqual(flagAssetPaths.slice(0, 4));
    expect(friendQuizAssetPaths('flags')).toEqual(flagAssetPaths.slice(0, 12));
    expect(() => friendQuizAssetPaths('celebrities')).toThrow('not available');
  });

  it('accepts a no-age-gate full-catalogue release with one conservative advertising treatment', () => {
    const result = spawnSync(process.execPath, ['scripts/check-store-release.mjs', '--force'], {
      cwd: process.cwd(), env: { ...process.env, EXPO_PUBLIC_RELEASE_CATALOG: 'full' }, encoding: 'utf8',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Public release checks passed');
    const inherited = spawnSync(process.execPath, ['scripts/check-store-release.mjs'], {
      cwd: process.cwd(), env: { ...process.env, EAS_BUILD_PROFILE: 'custom-release', BLOOPIQ_ADS_ENV: 'production', EXPO_PUBLIC_RELEASE_CATALOG: 'full' }, encoding: 'utf8',
    });
    expect(inherited.status).toBe(0);
    expect(inherited.stdout).toContain('Public release checks passed');
  });
});
