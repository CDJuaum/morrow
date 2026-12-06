# Architecture

Status: initial design; nothing implemented. Decisions marked **(verify)** must be confirmed against current library docs/APIs at the milestone that uses them.

## Overview
Tauri 2 app. The Rust core owns accounts, credentials, provider clients, sync and the SQLite database. The React/TypeScript frontend is a pure view layer that talks to the core through typed Tauri commands and events, and only knows the internal email model.

```
React UI  <-- commands/events -->  Rust core
                                    ├─ providers: trait Provider { Gmail, Graph }
                                    ├─ sync engine (per-account tasks, cursors, action queue)
                                    ├─ store (SQLite, migrations)
                                    └─ secrets (OS keychain)
```

## Provider abstraction
A `Provider` trait with operations: `list_folders`, `sync_delta(cursor)`, `get_message`, `send`, `reply/forward` (as send with threading headers), `set_read`, `set_flag`, `archive`, `trash`, `move/label`, `search`, `get_attachment`, `draft_upsert/delete`.
Internal model: `Account`, `Folder` (kind: inbox/sent/drafts/trash/archive/custom; `is_label` flag), `Message` (provider_id, thread_id, from/to/cc/bcc, subject, snippet, date, flags `read/starred`, `labels|folder`, attachments), `Attachment`.
Differences are preserved, not hidden: Gmail messages carry many labels (archive = remove INBOX); Graph messages live in one folder (archive = move). Gmail star ↔ Graph flag are mapped to one `starred` bool with the provider-native value retained. Capability flags per provider let the UI hide unsupported actions.

## Gmail
Gmail REST API, scopes minimised (`gmail.modify`; compose/send covered by it) **(verify)**. Initial sync via `messages.list` + batch `get`; incremental via `users.history.list` from stored `historyId`; HTTP 404 on an expired history id triggers a bounded resync. Note: apps in Google "Testing" mode reportedly have refresh tokens that expire after 7 days (unverified, forum reports only), and restricted scopes require Google verification (and possibly a security assessment) for public distribution. For two personal users, plan on Testing mode with re-auth, or a verified app later.

## Microsoft Graph
Scopes `Mail.ReadWrite`, `Mail.Send`, `offline_access`, `User.Read` **(verify)**. Authority `common` to support personal and work/school accounts (work accounts may need tenant admin consent). Sync via `mailFolders/{id}/messages/delta` per folder with stored `deltaLink`; handle `410 Gone` by resync. Mapping: flag → `flag.flagStatus`.

## OAuth
System-browser authorization code flow with PKCE and a loopback redirect (`127.0.0.1:<random port>`). Use the `oauth2` crate **(verify)**. Public clients: no client secret is shipped or committed; client IDs come from local config/env, not the repo. If Google insists on a secret for desktop clients, it is treated as non-secret and still kept out of the repo.

## Credential storage
Implemented in M2 (`src-tauri/src/secrets.rs`; the `SecretStore` trait has a keyring-backed and an in-memory implementation). Tokens are never accepted from or returned to the frontend. Refresh tokens go in the OS credential store (Windows Credential Manager, macOS Keychain, Secret Service) via the `keyring` crate **(verify)**. Access tokens are memory-only. Never logged, never sent to the frontend.

## Database (SQLite)
`rusqlite` + `rusqlite_migration` (chosen in M2), WAL mode, foreign keys on. Tables: `accounts`, `folders`, `messages` (unique `(account_id, provider_id)`), `message_labels`, `attachments`, `bodies` (lazy), `sync_state` (cursor per account/folder), `pending_actions`, `settings`, `notification_log`. Lists are keyset-paginated by `(date, id)`; the UI virtualises rows. Unified inbox is a query across accounts, with account id on every row, so duplicates are impossible across accounts by key construction.

## Sync and offline
One async task per account. Adaptive polling (fast while focused, back-off when idle or on error, jitter). Push (Gmail watch needs Pub/Sub; Graph webhooks need a public endpoint) is out of scope because it needs server infrastructure.
Actions are written to `pending_actions` first, applied optimistically in the UI marked *pending*, then sent; success clears the mark, failure reverts or surfaces an error with retry. Queue survives restarts; replays are idempotent. The provider is the truth: the next delta overwrites local state, and conflicts (item changed or deleted remotely) resolve to the provider's version with a visible notice.

## Local data protection
Decision (M2): the cache is a SQLCipher database (rusqlite feature `bundled-sqlcipher-vendored-openssl`). A random 32-byte key is generated on first run and kept in the OS credential store (Windows Credential Manager verified). If the credential store is unavailable the app fails to start; it never falls back to an unencrypted file. A wrong key or plaintext file is rejected, and a test asserts the file header is not plaintext SQLite. Cost: building OpenSSL from source needs a full Perl (Strawberry Perl on Windows) and a C toolchain; first build takes about 6 minutes. Limit: the key protects against file theft and backup leaks, not against malware running as the same OS user.

## HTML safety
Email HTML is untrusted. Sanitise in Rust (`ammonia`) **(verify)** then render in a sandboxed iframe (no scripts, no same-origin) with a strict CSP; remote images/CSS/fonts blocked by default; links open in the system browser after confirmation of the real target; attachments are never executed, only saved or opened on explicit action.

## Frontend libraries (candidates)
Virtual list: `@tanstack/react-virtual`. Composer: TipTap (ProseMirror). State: Zustand. Notifications: Tauri notification plugin. Build: Vite. CSS: plain CSS with custom properties (tokens in design.md). M1 actually uses: React, Vite, `lucide-react` (icons), `@fontsource-variable/inter` (self-hosted font), Vitest. TanStack Virtual, TipTap and Zustand were deferred: the M1 list is small, the composer uses a plain `contentEditable` stand-in, and a reducer was enough for state. Each choice is re-evaluated before adoption; avoid adding anything the platform already provides.

## Errors
Typed errors in Rust (`thiserror`) mapped to a small set of UI states: auth-required, offline, rate-limited, provider-error, conflict. No silent failure; every failed action stays visible until retried or dismissed.

## Telemetry
None.
