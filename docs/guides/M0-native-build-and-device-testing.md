# M0 native build and device testing (junior developer)

This guide covers how to build the M0 render lab natively and collect Gate 0 evidence. The checks themselves are in `docs/features/M0-device-checklist.md` (D1–D13); this guide doesn't change or reduce them.

## Roles
| Machine / device | Role |
|---|---|
| Owner's Mac | Implementation, automated checks, iOS simulator when required. No Android SDK or emulators. |
| Owner's physical Android | Android acceptance testing (checklist D1–D13). |
| Junior's laptop | Android SDK, native builds (Android, and iOS if it is a Mac with Xcode), debugging, `adb` evidence. |
| Junior's physical iPhone | iOS acceptance testing (checklist D1–D13). |

Not allowed during M0: EAS builds, committing permanent app identifiers, merging, pushing to `main`, or editing application code. If a check fails, record it and report it; fixes go through the implementation owner.

## 1. Toolchain (record the exact versions in the evidence)
| Tool | Version |
|---|---|
| Node | `26` (`.nvmrc`; reference machine: 26.10.0), npm 11.x |
| JDK | 17 (reference: OpenJDK 17.0.17) |
| Android SDK | Platform-Tools (`adb`), plus the SDK Platform and Build-Tools versions Gradle asks for on the first build. `ANDROID_HOME` must be set, with `$ANDROID_HOME/platform-tools` on `PATH`. |
| iOS (Mac only) | Xcode 27.x (reference: 27.1) and CocoaPods |

Record the output of:
```bash
node -v && npm -v && java -version && adb --version && npx expo --version
xcodebuild -version   # Mac only
```

## 2. Get the exact code
**Schedule (2027-01-01):** device acceptance is deferred to M4 (`docs/decisions/2027-01-01-defer-m0-device-acceptance-to-m4.md`). At M4, test the release candidate named in PROGRESS. Before then, the owner may run these steps at any time on the M0 candidate below.

**Acceptance candidate: `d77af20`** (2026-12-31; app code identical to the reviewed `bcb8e6e`, plus a web-only dev-server config fix). Later commits on the branch may change only docs. After pulling, this must print nothing: `git diff --stat d77af20 HEAD -- src assets app.json package.json package-lock.json scripts`. If it prints anything, stop and ask the owner which commit to test. Record the commit you built in every evidence row.
```bash
git fetch origin
git switch feature/m0-urdu-rendering-spike
git pull --ff-only
git rev-parse --short HEAD     # record this commit in every evidence row
npm ci
npm run check                  # must exit 0: lint, typecheck, 83 tests in 11 suites, expo-doctor 20/20
```
Don't use `npm run -s check`: silent mode makes expo-doctor report 3 false failures.

## 3. Temporary local identifiers (never commit)
Permanent app identifiers haven't been decided yet. `prebuild` asks for one. Use these **local-only** values:

| Platform | Identifier to enter at the prompt |
|---|---|
| Android package | `local.m0.urducreatorstudio` |
| iOS bundle identifier | `local.m0.urducreatorstudio.<your-initials>` (must be unique within your Apple signing team) |

After each prebuild, throw away the identifier it wrote into `app.json`:
```bash
git restore app.json
git status --short             # must show no tracked changes; android/ and ios/ are gitignored
```

## Acceptance builds keep the simulator automation off
The lab's simulator automation is compiled in only when `EXPO_PUBLIC_M0_LAB_AUTOMATION=1` is set at bundle time. Device acceptance builds must **not** set it. Before each acceptance build, in the same shell:
```bash
test -z "${EXPO_PUBLIC_M0_LAB_AUTOMATION:-}" || { echo "unset EXPO_PUBLIC_M0_LAB_AUTOMATION first"; false; }
grep -s EXPO_PUBLIC_M0_LAB_AUTOMATION .env .env.* || echo "no .env sets the automation flag"   # must print the echo line
# Same bundling as the release build, readable: the gate must be compiled to `flag = undefined`.
npx expo export --platform android --platform ios --no-bytecode --no-minify --output-dir /tmp/m0-bundle-check
grep -ho 'function labAutomationEnabled([^)]*)' /tmp/m0-bundle-check/_expo/static/js/*/entry-*.js   # both lines: flag = undefined
```
Record the output in the evidence. If any line shows `flag = "1"`, stop: that is a test build, not an acceptance build.

The lab itself is development-only (`src/features/lab/labAccess.ts`). A Release build shows it only when it was bundled with `EXPO_PUBLIC_M0_LAB=1`, so acceptance builds set that flag (and only that one) in the build shell:
```bash
export EXPO_PUBLIC_M0_LAB=1
npx expo export --platform android --platform ios --no-bytecode --no-minify --output-dir /tmp/m0-bundle-check
grep -ho 'function labAvailable([^)]*)' /tmp/m0-bundle-check/_expo/static/js/*/entry-*.js   # both lines: labFlag = "1"
```
Without it, a Release build shows "This build has no screens yet." instead of the lab. Production builds never set it.

## 4. Android build (junior's laptop → owner's Android phone)
Enable Developer options and USB debugging on the phone, connect it, and accept the RSA prompt.
```bash
adb devices                                   # phone listed as "device"
npx expo prebuild --platform android --clean  # enter local.m0.urducreatorstudio
git restore app.json
```
- **Debugging build** (dev client + Metro on the laptop): `npx expo run:android --device`. The QR code from `npm run start` opens only in this development build, not in a Release build or Expo Go. Debugging builds are never acceptance evidence.
- **Acceptance build** (standalone, no Metro; use it for D1–D13, including timing and memory):
  ```bash
  npx expo run:android --variant release --device
  # APK: android/app/build/outputs/apk/release/app-release.apk (signed with the template debug keystore; testing only)
  adb install -r android/app/build/outputs/apk/release/app-release.apk   # reinstall without rebuilding
  ```
- **Memory (D12)**, with the phone connected to the laptop:
  ```bash
  adb shell dumpsys meminfo local.m0.urducreatorstudio | grep -E "TOTAL PSS|TOTAL RSS"   # before D11
  # run "10x export" in the app (with a photo set), then repeat the command
  ```
- **Logs for a crash or error:** `adb logcat -v time ReactNativeJS:V AndroidRuntime:E *:S`

## 5. iOS build (needs a Mac with Xcode → junior's iPhone)
Turn on Developer Mode on the iPhone (Settings › Privacy & Security), connect it and trust the computer.
```bash
npx expo prebuild --platform ios --clean      # enter local.m0.urducreatorstudio.<initials>
git restore app.json
xed ios                                        # Xcode: target › Signing & Capabilities › choose your Team
npx expo run:ios --device --configuration Release
```
If the app won't open on first launch, trust the developer profile under Settings › General › VPN & Device Management. If the junior's laptop isn't a Mac, stop and tell the owner: the iOS device build host is still unassigned.

## 6. Run the checklist and return evidence
1. Run D1–D13 from `docs/features/M0-device-checklist.md` on the acceptance build. A fluent Urdu reader does D2–D5 and D8.
2. Save the evidence in `docs/evidence/m0/<device-slug>/` (e.g. `pixel-7a-android-15`). Include: screenshots `D<n>-<sample>.png`, the exported PNG/JPEG files saved from the gallery, a `results.md` with one line per check (PASS / FAIL / NOT RUN, with notes), the commit hash, the device model and OS, the toolchain versions from §1, the D11 avg/max ms and the D12 memory before/after.
3. Give the folder to the owner, or commit it on a separate `evidence/m0-<device-slug>` branch. Don't commit to `feature/m0-urdu-rendering-spike`: only one person edits a branch at a time.
4. Any FAIL blocks Gate 0. Report what you saw, the steps to reproduce, and the screenshots; don't change code.
