# Design system (source of truth)

Status: initial direction; to be refined and validated during Milestone 1.

## Identity
- Mark: a folded-ribbon **M**. A cream ribbon forms the V; amber pillars (lighter left, darker right) hold it up, with a soft shadow under the left fold. It reads as a letter fold without being an envelope. Brand colours: amber (#F5BC52 to #D68B27) and cream (#FFF8EA to #F1DFBC) on ink navy. Dark tile #1B2438 to #0E111A, light tile #FBF6EA to #F1E9D8.
- Assets in `assets/brand/`: `logo-primary-{dark,light}.svg`, `logo-mark-{dark,light}.svg`, `logo-mono.svg` (uses `currentColor`), `app-icon.svg`, `app-icon-light.svg`, `favicon.svg`.
- Clear space around the logo: at least a quarter of the mark height. Minimum size: mark 16 px, primary logo 96 px wide.
- Known shortcut: the wordmark is live `<text>` (Inter, falls back to system UI). Convert to outlines before any release.

## Colour tokens
Single UI accent. Currently indigo-violet, from the reference's selection colour. Open question: switch it to the logo amber so brand and UI match.

| Token | Dark | Light |
|---|---|---|
| `--bg-app` | `#12151F` | `#F6F3EC` (warm ivory) |
| `--bg-nav` | `#0E111A` | `#EFEBE2` |
| `--bg-list` | `#171B27` | `#FBFAF6` |
| `--bg-reading` | `#1B2030` | `#FFFFFF` |
| `--separator` | `#FFFFFF14` | `#14171F14` |
| `--text-primary` | `#F3F1EC` | `#14171F` |
| `--text-secondary` | `#A3A8B8` | `#555B6B` |
| `--text-muted` | `#767C90` | `#8A8F9E` |
| `--accent` | `#6246FF` | `#5B45FF` |
| `--accent-selected-bg` | `#5B3BFF` | `#5B45FF` |
| `--danger` | `#F26D6D` | `#C8403F` |

Avoid pure black. Account identity uses a small set of desaturated hues (dot beside the sender), never full-row colour.

## Typography
Inter (variable), system-ui fallback. Scale: 11 / 12 / 13 / 14 (body) / 16 (sender, subject) / 20 (reading subject). Weights 400/500/600. Line height 1.5 body, 1.35 list. Unread = sender and subject at 600 with primary colour; read = 400/secondary.

## Spacing and shape
4 px base grid: 4, 8, 12, 16, 24, 32. Radii: 6 px controls, 10 px selected row/menus. Borders only as 1 px separators.

## Three-panel layout
- Navigation: 232 px, collapsible to 56 px icons.
- Message list: 360–440 px, resizable, collapsible.
- Reading pane: flexible; message body max-width ~72ch, centred in the pane.
- Expanded reading: pane takes ~75% of window width from the right; list narrows (min 280 px), nav collapses to icons.
- Breakpoints: <1100 px nav collapses; <820 px list and reading pane become a stack with back navigation. Reading pane never narrower than 420 px.

## Message list (reference-driven)
Row, top to bottom: **sender** (16/600) left, **date** (13, muted) right; **subject** (16) on its own line; **preview** (14, muted, 2 lines clamp). Optional trailing icons (attachment, star) sit on the date line. Account dot before the sender. Thin separator inset 16 px. Selected row: filled `--accent-selected-bg`, 10 px radius, white text, preview at 70% white; separators hidden around it. Density: Comfortable (default) / Compact (1-line preview).

## Reading pane
Header: subject (20/600), sender with avatar initials, recipients collapsed ("to me, +2"), date. Action bar: Reply, Reply all, Forward, Archive, Delete, Mark unread, Star/Flag. Remote content blocked by default with an inline "Load images" control. HTML rendered in a sandboxed iframe.

## Composer
Dedicated window/overlay, From (account) selector always visible at top with the account dot. To/Cc/Bcc chips, subject, rich-text toolbar that collapses to a single "Aa" toggle, attachments tray, autosaved-state indicator.

## Motion
120–200 ms, ease-out; panel resize springs only on release. Respect `prefers-reduced-motion`. No animation on list scroll or selection change beyond a 100 ms background fade.

## Interaction
Visible 2 px accent focus ring. Shortcuts (initial): `j/k` next/prev, `Enter` open, `e` archive, `#` delete, `r` reply, `a` reply all, `f` forward, `s` star, `u` mark unread, `c` compose, `/` search, `Ctrl+K` account switch.
