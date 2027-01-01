# Pilot workflow

1. Claude Code reads AGENTS.md and runs `/build-feature M0`. Use Superpowers for scoped planning and test-driven work, not a new full PRD. Approve the plan once if required by the skill. Matt Pocock `/grill-with-docs` is only for unresolved product requirements; use `/setup-matt-pocock-skills` with local-file tracking and docs/ if installed.
2. Claude implements, verifies, and updates PROGRESS. Humans perform the required native builds and device checks using the provided checklist and build guide (see Development environment).
3. Codex reviews the branch/diff against the correct base using `review-feature` for high-risk changes. Findings go into `docs/reviews/<milestone>.md` (create the directory as needed). Reviewer does not edit application code.
4. Claude fixes blocking findings and reruns affected checks. Re-review only changed findings and regressions; at most two independent review rounds, then human decides. No ChatGPT intermediary.
5. When evidence is complete, record DONE, commit if authorized, then invoke `build-feature` for the next item in a fresh session.
6. Use UI UX Pro Max when starting the actual editor/catalog design; Impeccable only for bounded polish once core functionality works. Do not install every skill for this spike.

## Development environment (2026-12-30)
| Machine / device | Used for | Not used for |
|---|---|---|
| Owner's Mac | Implementation, automated checks (`npm run check`, `expo export`), iOS simulator when required | Android Studio, Android SDK or emulators (don't install them); EAS builds |
| Owner's physical Android | Android acceptance testing | — |
| Junior developer's laptop | Android SDK, native builds, debugging, `adb` logs and memory evidence | Editing application code during a review or acceptance run |
| Junior developer's physical iPhone | iOS acceptance testing | — |

- Native build and device-testing steps: `docs/guides/M0-native-build-and-device-testing.md`. Checks: `docs/features/M0-device-checklist.md`.
- EAS builds and permanent app identifiers (`ios.bundleIdentifier`, `android.package`) are deferred until the owner decides them. Native builds use only the guide's temporary local identifiers, which are never committed.
- Agents don't start native builds, delete caches or clean the disk unless the owner asks.
- Device evidence goes to `docs/evidence/<milestone>/<device-slug>/`. It is delivered to the owner or on a separate `evidence/*` branch, so only one person edits a feature branch at a time.

Human handles product decisions, device visual validation, and release authorization. ChatGPT is for exceptional strategy/research, not routine review. Avoid simultaneous edits to the same working tree. Use separate branches/worktrees for independent work if needed.

References: https://github.com/obra/superpowers ; https://github.com/mattpocock/skills ; https://code.claude.com/docs/en/skills ; https://learn.chatgpt.com/docs/customization/overview ; https://docs.expo.dev/get-started/create-a-project/
