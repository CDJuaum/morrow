# Design system (source of truth)

Status: initial direction; to be refined and validated during Milestone 1.

## Identity
- Mark: a folded-ribbon **M** (a letter fold without being an envelope), strictly monochrome: white on black or black on white. No amber or other colour accent in the logo.
- Assets in `assets/brand/` (PNG, transparent): `logo-primary-{white,black}.png`, `logo-mark-{white,black}.png`, plus flat `*-white-on-black.png` / `*-black-on-white.png`, `app-icon-dark.png` (white on black), `app-icon-light.png` (black on white), `favicon.png`.
- Known limitation: the logo was derived from a generated raster, so it is not vector. Redraw as SVG before release or for sizes above ~1000 px.
- Minimum size: mark 16 px, primary logo 96 px wide.

## Colour tokens
Source of truth: `src/styles/tokens.css` (the only file allowed to hold raw colour values; components use `var(--token)`). Accent: violet `#A78BFA` on dark, a deeper `#6544D4` on light for text contrast. Dark background `#0D0F18`.

| Token | Dark | Light |
|---|---|---|
| `--bg-app` / `--bg-list` | `#0D0F18` | `#F6F4EE` / `#FAF8F3` |
| `--bg-nav` | `#0A0C13` | `#EEEBE3` |
| `--bg-reading` | `#12151F` | `#FFFFFF` |
| `--bg-raised` (menus, composer) | `#181C29` | `#FFFFFF` |
| `--bg-hover` / `--bg-active` | white 5% / 8% | ink 7% / 10% |
| `--separator` | white 7% | ink 10% |
| `--text-1` / `-2` / `-3` | `#F2F1F6` / `#A6AABD` / `#7B8095` | `#16181F` / `#565B6D` / `#6E7387` |
| `--accent` | `#A78BFA` | `#6544D4` |
| `--on-accent` (text on accent fills) | `#0D0F18` | `#FFFFFF` |
| `--selection-bg` | accent mixed 66% with black | = accent |
| `--selection-text` | `#FFFFFF` | `#FFFFFF` |
| `--account-1…4` | blue, teal, pink, sand (account dots) | deeper equivalents |
| `--danger` / `--success` | `#F28B8B` / `#7FD6A4` | `#C23B3B` / `#1F8A57` |

Contrast checks (WCAG): dark accent on app bg 7.0:1; white on dark selection fill 5.6:1; dark `--text-3` on bg 4.9:1; light accent on list bg 5.9:1; light `--text-2` 6.4:1. Decision: white text on #A78BFA itself would be 2.7:1, so the selected row uses a darker mix of the accent, and `--on-accent` is dark ink on the bright dark-theme accent (buttons, compose).

Avoid pure black. Account identity uses small dots (`--account-N`) beside the sender, never full-row colour.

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
Visible 2 px accent focus ring. Shortcuts (initial): `j/k` next/prev, `Enter` open, `e` archive, `#` delete, `r` reply, `a` reply all, `f` forward, `s` star, `u` mark read/unread, `x` multi-select, `z` expand reading pane, `c` compose, `/` search.
