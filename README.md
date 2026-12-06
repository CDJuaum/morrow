<p align="center">
  <img src="assets/brand/logo-primary-black.png#gh-light-mode-only" height="56" alt="Morrow">
  <img src="assets/brand/logo-primary-white.png#gh-dark-mode-only" height="56" alt="Morrow">
</p>

# Morrow

A premium, minimalist, cross-platform desktop email client for Gmail and Microsoft Outlook accounts, unified in one calm interface.

> **Status: pre-alpha, design phase.** Nothing here is production-ready and there are no releases. Milestone 0 (identity, docs) is done. Milestone 1 (interactive prototype with fictional mock data) is approved. Milestone 2 (Tauri shell, encrypted SQLite, credential storage, provider abstraction) is built and awaiting review. No email provider is connected and no real mail is touched.

## Run the prototype

```
npm install
npm run dev
```

Then open http://localhost:5173 (browser prototype, mock data only).

Desktop app (needs Rust, MSVC build tools and WebView2; on Windows also Strawberry Perl first on `PATH` to build SQLCipher/OpenSSL):

```
npx tauri dev
```
 `npm test` runs the state tests, `npm run build` type-checks and builds.

## What it is

An email client, not a productivity suite. Open it, scan a unified inbox across all your accounts, read, reply, move on. No ads, no subscriptions, no application account, no telemetry. Your mail is synced directly with the provider and cached locally on your machine.

## Platforms

- Windows (primary development and testing target)
- macOS and Linux (supported architecture and build targets)

## Providers

- Gmail via the official Gmail API
- Microsoft Outlook / Microsoft 365 via Microsoft Graph
- Multiple accounts of each, behind a provider-neutral abstraction

## Stack

Tauri 2 · Rust · React + TypeScript · SQLite · OAuth 2.0 (PKCE) · OS-native credential storage. Details and reasoning in [architecture](docs/architecture.md).

## Documentation

- [Product specification](docs/product-spec.md)
- [Naming decision](docs/naming.md)
- [Design system](docs/design.md)
- [Architecture](docs/architecture.md)
- [Implementation plan](docs/implementation-plan.md)

## Privacy and security

No secrets, tokens, OAuth client secrets, personal addresses or real mail data are ever committed. Development fixtures are fictional. See the security section of the architecture doc.

## License

None yet. Until one is chosen, all rights are reserved by the author.
