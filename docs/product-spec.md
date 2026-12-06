# Product specification (condensed)

Authoritative project brief, condensed from the original specification. Numbering follows the original.

## 1. Vision
A premium, minimalist, cross-platform desktop email client combining multiple Gmail and Outlook accounts in one interface with direct provider sync. Principles: excellent design, fast and reliable, unified accounts, privacy and local data ownership, low resource use, no ads, no subscriptions, no mandatory app account, no unnecessary productivity features. An email client, not a productivity suite.

## 2. Platform
Tauri 2, React + TypeScript, Rust, SQLite, modern CSS with design tokens, OAuth 2.0 (PKCE), native OS credential storage, Gmail API and Microsoft Graph. Windows primary; macOS and Linux supported targets. Use mature libraries; document dependency choices.

## 3. Providers
**Gmail:** OAuth, multiple accounts, inbox, send, reply/reply all/forward, read/unread, star, archive, delete, labels, attachments, search, history-based incremental sync, minimal scopes; account for Google testing-mode token limits.
**Outlook (Graph):** OAuth for personal and Microsoft 365 accounts, multiple accounts, same mail operations, flag, move, folders, attachments, search, delta sync.
**Abstraction:** frontend never depends on provider specifics; common internal model; preserve provider semantics (labels vs folders, star vs flag); new providers addable without frontend rewrite.

## 4. Layout
Three panels. **Navigation:** Unified Inbox, Starred, Drafts, Sent, Archive, Trash, per-account folders/labels, account switching, settings. **Message list** (reference screenshot driven): sender, right-aligned date, subject on own line, muted preview, thin separators, distinct selected highlight, unread state, attachment/star indicators, account identification; search, sort, filter, multi-select and actions, account filter, unread-only. **Reading pane:** subject, sender, recipients, body, attachments, reply/reply all/forward/archive/delete/mark unread/star; expandable to ~75% of window width; comfortable reading width. Responsive collapse of nav and list; never a cramped reading pane.

## 5. Unified inbox
Chronological across accounts, clear account identification, unified search, account filter, per-account inboxes, duplicate prevention, operations always hit the correct account, no account limit.

## 6. Composition
To/Cc/Bcc, subject, rich text and plain text, attachments, reply/reply all/forward, autosaved drafts synced to provider, clear sending-account selection. Comfortable and uncomplicated.

## 7. Sync and storage
Local SQLite cache; initial and incremental sync; background updates; retry; offline reading; persisted cursors; deletion/modification handling; queued offline actions; no unnecessary full downloads. Provider is source of truth; pending actions never shown as synced; failure handling, retry, conflicts, restart recovery. Adaptive polling; no mandatory server infrastructure.

## 8. Privacy and security
No app account, central storage, ads or needless telemetry. OAuth only, native credential storage, no stored passwords, tokens never exposed, no hardcoded secrets, minimal scopes, safe attachments (never auto-executed), safe HTML, remote content protection, documented cache protection and encryption-at-rest evaluation. Email content is untrusted.

## 9. Notifications
Native, all accounts, sender/subject/account shown, global and per-account preferences, configurable previews, no duplicates on sync or reconnect.

## 10. Visual design
Premium, calm, minimalist; strong typography; subtle separators; restrained colour; purposeful animation; excellent dark (ink-navy/charcoal, not pure black) and light (warm ivory) themes; no cards, KPIs, heavy rounding or clutter; hover states, panel resizing, context menus, shortcuts, focus indicators. Message list must follow the supplied screenshot, not generic rounded cards.

## 11. Accounts
Add, remove, reauthenticate, enable/disable sync, per-account notifications, account shown in composer, account-specific folders, filter by account. No app login.

## 12. Settings
Accounts, theme, appearance, list density, notifications, sync, shortcuts, local storage, app info. Nothing unnecessary.

## 13. Performance
Responsive with many accounts and large mailboxes; efficient queries; paginated/virtualised lists; lazy bodies and attachments; background sync; low memory; no needless polling; fast startup.

## 14. Non-goals
AI features, calendar, tasks, contact suites, cloud storage, subscriptions, ads, social features, app accounts, proprietary sync.

## 15–16. Documentation and milestones
Maintain design.md, architecture.md, implementation-plan.md. Milestones M0–M8 (see implementation-plan.md); do not skip milestones; approval required after M1.

## 17. Engineering rules
No skipped milestones or silent design changes; no out-of-scope features; reliability over polish and vice versa; mature libraries over custom infrastructure; secure credentials; no real personal data in fixtures or screenshots; meaningful tests for critical operations; explicit error handling; few dependencies; never claim an untested feature is complete; no unfinished releases; no licence without approval.
