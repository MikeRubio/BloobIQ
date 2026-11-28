# BloopIQ rewarded advertising setup

## Current release gate

The `production` EAS profile is configured to enable live rewarded advertising, but it must not be submitted publicly yet. The published privacy policy still says production advertising is disabled. Before a live-ad release, either update the policy and complete the Play target-audience/Families, Data safety, legal, and physical-device acceptance work, or disable production advertising so the binary matches the current policy. The `android-internal` profile remains suitable for Play internal testing because it uses Google test inventory.

Use a registered test device for the `ads-qa` session. All ad requests use the conservative G-rated, non-personalized, child-directed and under-age treatment. Those SDK settings do not replace accurate store declarations or the target-audience/legal decision.

## Placement and build modes

The only placement is an optional rewarded revive in Casual play after the final heart is lost. A successful SDK reward restores one heart and can happen only once per run. Daily Challenge and Play with Friends do not import or call the ads runtime.

App identity and ad inventory are configured independently:

| Profile | Native AdMob App IDs | Rewarded inventory | QA controls |
| --- | --- | --- | --- |
| `development` / `preview` | Google sample app IDs | Google sample rewarded units | Off |
| `ads-qa` | BloopIQ Android/iOS App IDs | Google sample rewarded units | On |
| `production` | Required production environment values | Required production units | Off |

The `ads-qa` profile uses these BloopIQ App IDs so UMP can retrieve the published consent message:

- Android: `ca-app-pub-6478004441965465~2620495643`
- iOS: `ca-app-pub-6478004441965465~4153069168`

It still uses Google's official platform-specific sample rewarded units. This avoids live inventory while testing consent. Production configuration still fails closed if any production ID is missing.

## UMP consent QA

At each cold start, BloopIQ asks UMP for current consent information and presents the Google form when required. Mobile Ads initializes only when UMP returns `canRequestAds`, and rewarded loading has the same gate. Accept and decline paths are both handled according to UMP's resulting `canRequestAds` state. Settings shows **Manage ad privacy** whenever UMP reports that privacy options are required.

The `ads-qa` profile enables EEA debug geography, but Google applies debug geography only to registered UMP test devices. It also exposes a **Reset consent for testing** button in Settings. After reset, fully close and reopen BloopIQ to repeat the first-launch flow. The debug geography, device lists, and reset UI are stripped from production behavior.

### Register a physical test device

UMP and Google Mobile Ads log their own test-device identifiers. Capture and store them separately; do not assume they are interchangeable.

1. Build and install `ads-qa` once without the identifiers.
2. Launch the app. The initial UMP request logs a message containing `ConsentDebugSettings` on Android or `UMPDebugSettings.testDeviceIdentifiers` on iOS. Copy that value as the **UMP test-device identifier**.
3. Make the first rewarded ad request. Google Mobile Ads logs `setTestDeviceIds` on Android or `requestConfiguration.testDeviceIdentifiers` on iOS. Copy that value as the **Mobile Ads test-device identifier**.
4. Android logs can be filtered with:

   ```powershell
   adb logcat | Select-String 'ConsentDebugSettings|UMP|setTestDeviceIds|RequestConfiguration'
   ```

   For an iPhone, use Xcode's device console or the macOS Console app while the device is connected.
5. Save the identifiers in the EAS `preview` environment used by `ads-qa`, then rebuild:

   ```powershell
   npx eas-cli env:set --name BLOOPIQ_UMP_TEST_DEVICE_IDS --value "<UMP-ID>" --environment preview --visibility plaintext --scope project --non-interactive
   npx eas-cli env:set --name BLOOPIQ_MOBILE_ADS_TEST_DEVICE_IDS --value "<MOBILE-ADS-ID>" --environment preview --visibility plaintext --scope project --non-interactive
   ```

Multiple physical devices can be supplied as comma-separated values. The Mobile Ads identifier is not needed for Google's sample rewarded unit, but support is present for the later controlled own-unit test.

## Privacy policy and support

Settings links to the published privacy policy:

<https://bloopiq-privacy.merry-coin-3817.chatgpt.site/>

The policy is effective 1 November 2026 and covers guest accounts, public game information, moderation, providers, test advertising, retention, deletion and privacy rights. It currently states that production advertising is disabled, so it does not match a live-ad production binary. Publishing an updated policy alone would not clear the separate target-audience, store-declaration, legal, and device-acceptance gates.

Support: <https://bloopiq-privacy.merry-coin-3817.chatgpt.site/support.html>

Outside-the-app deletion requests: <https://bloopiq-privacy.merry-coin-3817.chatgpt.site/delete-account.html>

## Build, install, and run

Expo Go cannot load the native advertising SDK.

An older BloopIQ development client also cannot load a native module added after that binary was built. `RNGoogleMobileAdsModule could not be found` means the Java/Kotlin module is absent from the installed APK; clearing Metro alone cannot repair it. Build and install a new client:

```powershell
npm run build:android
# Install from the EAS artifact link, then restart Metro:
npm run dev-client -- --clear
```

Build installable QA binaries:

```powershell
npx eas-cli build --platform android --profile ads-qa
npx eas-cli device:create
npx eas-cli build --platform ios --profile ads-qa
```

The Android internal-distribution artifact is an APK. Open the EAS artifact URL/QR code on the Android phone, or download it and install it with:

```powershell
adb install -r .\BloopIQ-ads-qa.apk
```

The iOS build is ad hoc signed. Register the iPhone with `eas device:create` before the build, then open the EAS installation URL on that registered iPhone. If EAS needs new Apple credentials or a refreshed provisioning profile, run the iOS build interactively on the Apple-team account.

Because `ads-qa` is a development client, start Metro with the same public QA configuration. Add the two device-ID lines only after obtaining them:

```powershell
$env:BLOOPIQ_ADS_APP_ID_MODE='custom'
$env:BLOOPIQ_ADS_INVENTORY='test'
$env:BLOOPIQ_ADS_QA='true'
$env:BLOOPIQ_UMP_DEBUG_GEOGRAPHY='EEA'
$env:ADMOB_ANDROID_APP_ID='ca-app-pub-6478004441965465~2620495643'
$env:ADMOB_IOS_APP_ID='ca-app-pub-6478004441965465~4153069168'
$env:BLOOPIQ_UMP_TEST_DEVICE_IDS='<UMP-ID>'
$env:BLOOPIQ_MOBILE_ADS_TEST_DEVICE_IDS='<MOBILE-ADS-ID>'
npx expo start --dev-client --clear
```

Keep the phone and development computer on the same network, or add `--tunnel` to the final command.

## SSV verifier

The repository is synchronized with the deployed `admob-reward-ssv` function. The function verifies Google's exact signed query before classifying a callback. It recognizes only the narrowly identified Google-signed console verification probes, returns success without processing a reward, and accepts configured ad units in either full-ID or numeric-suffix callback form. Reward type, amount, reference, signature, transaction idempotency, and the configured production allowlist remain enforced.

Google's official sample rewarded units prove the client presentation and one-heart callback behavior. They do **not** prove reconciliation through BloopIQ's production ad units and SSV callback. That requires a separate controlled build using BloopIQ's own rewarded unit IDs on devices registered as Mobile Ads test devices. Do not click own-unit inventory until the device displays Google's test-mode treatment.

The production SSV callback is:

`https://gtuduildbndrxwpzgvte.supabase.co/functions/v1/admob-reward-ssv`

## Phone checklist

- The published consent form appears on a registered EEA-debug device.
- Accept and decline paths both complete without blocking Casual play.
- **Manage ad privacy** reopens the Google privacy-options form.
- The platform-appropriate Google sample rewarded ad presents with test treatment.
- Earning the reward grants exactly one heart.
- Dismissing before earning grants no heart.
- A second death finishes the run normally.
- Daily and Friends never display or preload the rewarded placement.
