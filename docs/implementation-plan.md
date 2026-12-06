# Implementation plan

Status legend: ✅ done · ⏳ next · ☐ not started. Each milestone needs explicit sign-off before the next begins.

## M0 Identity and setup ✅
Name (Morrow), logo/brand SVGs, docs, public repo, secret scan.
Acceptance: repo public, no secrets/personal data, docs present.

## M1 Design system and interactive prototype ✅ (approved)
Vite + React + TS app with mock (fictional) data: shell, three-panel layout with resizable panels, nav, message list per reference, selection highlight, reading pane + 75% expanded mode, composer, search, account screens, settings, dark/light themes, responsive collapse, keyboard foundations.
Tasks: tokens/CSS → shell/layout → list → reading pane → composer → settings/accounts → responsive → shortcuts.
Acceptance: as in spec §16 M1. Test: component tests for selection and layout state; manual visual review at 3 window sizes. **Needs approval before M2.**
Status: built (Vite + React + TS, mock data in `src/data/mock.ts`, pure state in `src/state/mail.ts` with 7 unit tests). Verified by interaction in a browser: selection, 75% expanded pane, folder/account navigation, theme switch, composer reply/send/autosave, settings and accounts, stacked layout with drawer. Not done: virtualised list (mock data is small), drag-and-drop, real focus-trap in dialogs, provider-specific folder semantics beyond labels.

## M2 Application foundation ✅ (approved)
Tauri 2 integration, SQLite + migrations, models, keychain storage, provider trait, settings persistence. Depends on M1 approval.
Acceptance: restarts persist data; secrets only in keychain. Tests: migration and store unit tests.
Status: Tauri 2 shell (`src-tauri/`), encrypted SQLite with migration v1 (accounts, folders, messages, labels, bodies, attachments, sync_state, pending_actions, settings), models, `SecretStore`, `Provider` trait with Gmail/Graph stubs, commands (accounts, messages page, settings, storage info). 9 Rust tests pass plus 1 real credential-store test (`cargo test -- --ignored`). Verified: the desktop app launches, creates an encrypted DB file and a Credential Manager entry. Not verified: UI-to-backend calls inside the desktop window, macOS/Linux builds. Not done: provider logic, OAuth, account creation UI (current create_account is a stub), sync.

## M3 Gmail ⏳ planned (see [m3-gmail-plan.md](m3-gmail-plan.md)) · M4 Outlook ☐
OAuth + full operation list from spec. Depends on M2 and registered OAuth apps (user supplies client IDs locally).
Acceptance: every operation verified round-trip against a real account. Tests: provider mapping unit tests with recorded fictional fixtures + manual live checklist.

## M5 Unified inbox ☐
Multi-account queries, filters, unified search, account-safe actions. Acceptance: operations never touch the wrong account (test with two accounts per provider).

## M6 Sync and offline ☐
Background sync, retry, action queue, restart recovery, conflicts. Acceptance: network cut mid-action loses nothing.

## M7 Complete email experience ☐
Rich-text composer, draft sync, attachments, notifications (dedup, per-account), shortcuts, multi-select.

## M8 Security, testing, distribution ☐
Auth/permission/HTML-sanitisation/credential review, large-mailbox and offline testing, profiling, Windows packaging, macOS/Linux build validation. No release before all acceptance criteria are met.

## Known limitations / open decisions
- No licence chosen (needs explicit approval).
- Wordmark must be outlined before release.
- Google OAuth Testing-mode 7-day refresh-token expiry; verification needed for broader use.
- DB encryption approach decided in M2.
- Trademark clearance for "Morrow" not performed.
