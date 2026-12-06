# Milestone 3 plan: Gmail integration

Status: **plan, awaiting approval. No code written.** Facts below marked ✔ come from Google's Gmail API docs read on 2026-12-06; items marked ? are unverified and must be checked before they drive a decision.

## 1. What you need to do (I cannot)

1. Create a Google Cloud project and enable the **Gmail API**.
2. Configure the OAuth consent screen (External) and add your two Google accounts, and your partner's, as **test users**.
3. Create an OAuth client of type **Desktop app**. Give me only the **client ID** (it goes in a local, git-ignored config, never in the repo).
4. Have a real Gmail account I can test against, ideally a spare one. M3 acceptance requires real round-trips: it sends and archives real mail.

## 2. Scope and permissions

- One scope: `gmail.modify` ✔. It covers read, compose, send, drafts, labels and trash, and excludes immediate permanent deletion. "Delete" in Morrow therefore means **move to Trash** (matches the spec's safe default).
- `gmail.modify` is a **restricted scope** ✔. Public distribution would need Google's verification and a security assessment. For the two personal users, plan on Testing mode.
- ? **Testing-mode refresh tokens reportedly expire after 7 days** (forum reports only; I found no official page). Treat as true until disproved: the app must handle `invalid_grant` by setting `needs_reauth` and showing a clear "Sign in again" prompt, never failing silently. Decision for you later: stay in Testing and re-sign-in weekly, or go through verification.
- `openid email profile` is also requested to read the account's address and name.

## 3. Design

### OAuth (Rust)
System browser, authorization code + PKCE (S256), loopback redirect on `127.0.0.1:<random port>`, `state` checked, listener closes after one request and times out. Tokens stored as one JSON secret per account through the existing `SecretStore` (`account:<id>:oauth`). Access tokens refresh automatically before expiry and on a 401 (once). `invalid_grant` → `needs_reauth = true`. The frontend never sees a token. The client ID comes from config; Google issues a client secret for desktop clients, which Google documents as not confidential ?, but it still stays out of the repo.

### Mapping Gmail to the internal model
| Gmail | Morrow |
|---|---|
| label `INBOX` | `folder_kind = inbox` |
| no INBOX/SENT/DRAFT/TRASH label | `archive` |
| `SENT` / `DRAFT` / `TRASH` | `sent` / `drafts` / `trash` |
| label `UNREAD` | `is_read = false` |
| label `STARRED` | `is_starred` |
| user labels | `folders` rows with `is_label = 1` and `message_labels` links |
Archive = remove `INBOX`. Delete = `trash`. A message in several labels stays one row; the label set is preserved, not flattened.

### Sync
1. **Initial:** `labels.list`, then `messages.list` (paged, newest first, bounded to a configurable window such as the last 90 days / 5,000 messages) → `messages.get` in `format=metadata` batches for list fields. Record the profile's `historyId` **before** listing so changes during the download are not missed.
2. **Incremental:** `history.list(startHistoryId)` ✔ returns added, deleted and label-change records. Apply them in one transaction and store the new `historyId` only after the transaction commits.
3. **Expired history:** `404` ✔ means history is gone → bounded full resync, replacing rows by `(account_id, provider_id)` so nothing duplicates.
4. **Bodies and attachments:** fetched on demand (`format=full`) when a message is opened, then cached. Attachment bytes only on explicit action.
5. **Cadence:** adaptive polling (focused 30s, idle backs off to 5 min, errors back off with jitter). Push (`users.watch`) needs Pub/Sub infrastructure, so it is out of scope.
6. **Quota:** respect `429/403 rateLimitExceeded` with `Retry-After`/exponential backoff. Use `batchModify` (50 quota units per call ✔) for multi-message actions.

### Actions (all via the `pending_actions` queue from M2)
Mark read/unread, star, archive, trash/untrash, labels, send, reply, reply all, forward, drafts. Flow: write queue row → optimistic UI marked *pending* → call API → on success clear the row and mark confirmed → on failure keep the row, show the error, allow retry. Never show a pending action as synced. Full offline queue and conflict policy land in M6; M3 implements the online path plus the retry-on-failure surface.

### Sending and parsing mail
Build MIME with `mail-builder`, parse with `mail-parser` (verify both, and their current versions). Replies set `In-Reply-To`, `References` and `threadId`. Attachments are base64 and size-checked against Gmail's 25 MB limit ? before upload. Message HTML is sanitised with `ammonia` before it reaches the UI, rendered in a sandboxed iframe with remote content blocked by default (the "Load images" control from the prototype becomes real).

### Dependencies to add (all re-verified before adoption)
`reqwest` (rustls TLS, no OpenSSL dependence for HTTP), `oauth2`, `tokio`, `mail-parser`, `mail-builder`, `ammonia`, `wiremock` (dev). Browser opening via Tauri's opener plugin.

### Frontend change
The prototype runs on in-memory mock data. M3 adds a **data adapter**: in the desktop app the list, reading pane and actions call Tauri commands (`list_messages`, `get_message`, `apply_action`, `sync_now`, `add_gmail_account`, …) and listen for `sync-progress` events; in the browser the mock adapter stays, so `npm run dev` keeps working. The reducer's pure selectors are reused. The Add Google account button starts the real flow.

## 4. Tasks and dependencies

| # | Task | Depends on |
|---|---|---|
| 1 | You: Cloud project, consent screen, Desktop client ID, test users | none |
| 2 | HTTP client module + token refresh + error taxonomy (auth, rate limit, not found, network) | M2 |
| 3 | OAuth loopback flow, account creation, `needs_reauth` handling | 1, 2 |
| 4 | Gmail → model mapping + labels sync | 2 |
| 5 | Initial sync with progress events | 3, 4 |
| 6 | Incremental sync via history + 404 resync | 5 |
| 7 | Message open: body fetch, sanitisation, attachment download | 5 |
| 8 | Actions: read, star, archive, trash, labels via queue | 5 |
| 9 | Send, reply, reply all, forward, drafts | 7, 8 |
| 10 | Frontend data adapter and real account flow | 3, 5 |
| 11 | Live test checklist against a real account; docs updated | all |

Suggested order: 2 → 4 → 3 → 5 → 10 → 7 → 6 → 8 → 9 → 11, so you can sign in and see real mail early.

## 5. Testing

- **Unit:** label→model mapping, MIME building/parsing, history-record application, token refresh logic (clock injected).
- **HTTP-level:** `wiremock` serves fictional Gmail responses, including 401→refresh, 429 backoff, 404 history expiry, partial batch failure and malformed bodies.
- **Safety:** HTML sanitiser tests with hostile fixtures (script, `javascript:` links, remote images, CSS exfiltration).
- **Live checklist (acceptance):** each operation done in Morrow is confirmed in Gmail web, and each change made in Gmail web appears in Morrow after sync: read/unread, star, archive, trash, label add/remove, send, reply, reply all, forward, draft create/edit/delete, attachment send/receive.
- No real mail is committed. Fixtures are invented.

## 6. Acceptance criteria

1. Sign-in works for two different Google accounts at once, each stored independently.
2. Initial sync, then incremental sync, both verified against the real mailbox; deleting or changing a message in Gmail is reflected locally.
3. Every operation in section 4's live checklist passes in both directions.
4. A revoked or expired token produces a visible re-sign-in state, not a crash or silent stop.
5. No token appears in logs, the database or the frontend (checked by grep and by reading the DB).
6. A failed action stays visible as failed and can be retried; none is shown as synced when it was not.
7. Unit and HTTP-level tests pass; the live checklist is recorded in `docs/`.

## 7. Risks and known limits

- **Restricted scope and verification** (see 2). Weekly re-sign-in is likely while in Testing.
- **Windows build** stays slow because of SQLCipher/OpenSSL; HTTP uses rustls to avoid adding to it.
- **Large mailboxes:** the initial sync window is bounded; older history loads on demand later.
- **Threads:** M3 stores `thread_id` but the UI stays message-based; conversation view is out of scope.
- **Offline queue and conflicts** are M6; M3's retry is manual and in-session.
- Anything I cannot verify against a live account will be listed as untested, not claimed.

## 8. Questions for you

1. Is a bounded initial window (90 days, 5,000 messages) acceptable, or do you want full history?
2. Are you fine with "Delete" = move to Trash only (no permanent delete)?
3. Do you want to stay in Testing mode (weekly re-sign-in) for now?
4. Which Gmail account may I use for live tests, and may it send mail to itself?
