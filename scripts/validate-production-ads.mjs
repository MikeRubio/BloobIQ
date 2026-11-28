import { createHash } from 'node:crypto';
import { GOOGLE_SAMPLE_IDS, resolveAdMobBuildConfig } from '../config/admob.cjs';

const config = resolveAdMobBuildConfig({
  ...process.env,
  EAS_BUILD_PROFILE: 'production',
  BLOOPIQ_ENABLE_PRODUCTION_ADS: 'true',
});
const appIdPattern = /^ca-app-pub-\d+~\d+$/;
const unitIdPattern = /^ca-app-pub-\d+\/\d+$/;
const productionIds = [
  config.androidAppId,
  config.iosAppId,
  config.androidRewardedId,
  config.iosRewardedId,
];
const sampleIds = new Set(Object.values(GOOGLE_SAMPLE_IDS));

if (!config.enabled || config.mode !== 'production' || config.appIdMode !== 'custom') {
  throw new Error('Production AdMob must be enabled with custom app and inventory IDs.');
}
if (!appIdPattern.test(config.androidAppId) || !appIdPattern.test(config.iosAppId)) {
  throw new Error('Production AdMob app IDs are malformed.');
}
if (!unitIdPattern.test(config.androidRewardedId) || !unitIdPattern.test(config.iosRewardedId)) {
  throw new Error('Production rewarded ad unit IDs are malformed.');
}
if (config.androidAppId === config.iosAppId || config.androidRewardedId === config.iosRewardedId) {
  throw new Error('Android and iOS must use platform-specific AdMob IDs.');
}
if (productionIds.some((id) => sampleIds.has(id))) {
  throw new Error('Production AdMob configuration must not use Google sample IDs.');
}

console.log('Production AdMob IDs are present, platform-specific, structurally valid, and not Google sample IDs.');
console.log(`SSV allowlist fingerprint: ${createHash('sha256').update(`${config.androidRewardedId},${config.iosRewardedId}`).digest('hex')}`);
