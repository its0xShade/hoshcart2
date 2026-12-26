# HooshCard Design System — Liquid Glass (iOS 26)

Implementation reference for the direction in [`DESIGN.md`](../DESIGN.md). All tokens live in `frontend/src/app/globals.css`.

## Tokens

| Group | Tokens |
| --- | --- |
| Surfaces | `--bg`, `--bg-2`, `--bg-3`, `--card-bg`, `--surface`, `--surface-2`, `--surface-soft`, `--fill` |
| Glass | `--glass-bg`, `--glass-bg-strong`, `--glass-border`, `--glass-highlight`, `--glass-shadow` |
| Labels | `--label`, `--label-2`, `--label-3`, `--separator`, `--separator-strong` |
| System colors | `--accent` (`#0071E3` / `#0A84FF`), `--accent-strong`, `--green`, `--orange`, `--red`, `--indigo`, `--cyan`, `--pink` |
| Type | `--face-body`, `--face-display`, `--text-display`, `--text-display-s`, `--text-section`, `--text-title`, `--text-lead` |
| Shape | `--r-xs: 10px`, `--r-sm: 14px`, `--r-md: 20px`, `--r-lg: 28px`, `--r-xl: 36px`, `--r-pill: 999px` |
| Motion | `--ease-out`, `--spring`, `--dur-micro`, `--dur-short`, `--dur-long` |

Tailwind utilities are mapped in `@theme inline`: `bg-canvas`, `bg-paper-2`, `bg-surface`, `bg-surface-2`, `text-ink`, `text-ink-muted`, `text-ink-faint`, `text-ice`, `text-mint`, `text-amber`, `text-rose`, `border-line`, `border-line-strong`, `font-sans`, `font-display`.

## Utility classes

- `.glass` / `.glass-strong` — translucent material with blur, saturation, rim, and inset highlight.
- `.glass-hover` — lift + shadow transition for interactive cards.
- `.surface` / `.surface-2` / `.elevated` — solid grouped surfaces.
- `.rim` — specular gradient rim for hero cards and primary controls.
- `.text-gradient` — blue → indigo → cyan gradient text.
- `.press` — active scale 0.97.
- `.reveal` / `.reveal--in` — scroll reveal (scoped under `html.js`).
- `.marquee-track` — infinite brand marquee (pauses on hover, disabled for reduced motion).
- `.float-slow` / `.float-slower` — gentle vertical float for hero mockups.
- `.ltr-isolate`, `.tabular`, `.hide-scrollbar`, `.tag`, `.hairline`.

## Components

| Component | File | Notes |
| --- | --- | --- |
| `Button` | `components/ui/Button.tsx` | `primary` (blue), `secondary` (glass), `ghost`, `danger`; sizes `sm` 44px, `md` 48px, `lg` 56px |
| `Input` / `Textarea` | `components/ui/Input.tsx` | filled 14px radius, blue focus ring, `aria-invalid` + `aria-describedby` |
| `GlassCard` | `components/ui/GlassCard.tsx` | `glass`, `strong`, `hover`, `rim` variants |
| `StatusPill` | `components/ui/StatusPill.tsx` | tinted capsule with optional dot |
| `Toast` | `components/ui/Toast.tsx` | glass capsule, `role="status"` |
| `Reveal` | `components/ui/Reveal.tsx` | IntersectionObserver reveal with delay |
| `ThemeToggle` | `components/theme/ThemeToggle.tsx` | segmented light / dark / system |
| `SiteHeader` | `components/layout/SiteHeader.tsx` | floating glass nav, account menu, mobile sheet, search |
| `BottomTabBar` | `components/layout/BottomTabBar.tsx` | floating iOS tab bar on mobile |
| `AmbientBackground` | `components/layout/AmbientBackground.tsx` | fixed mesh gradient + drifting orbs |
| `BrandMark` | `components/ui/BrandMark.tsx` | inline SVG marks for OpenAI, Anthropic, Cursor, Perplexity |

## Rules

1. Glass only on controls, navigation, and spotlight surfaces; content uses `.surface`.
2. Radius hierarchy: cards 28px, inner blocks 20px, fields 14px, pills 999px.
3. Never hardcode colors in components; use tokens or Tailwind mappings.
4. Wrap Latin product names in `<bdi>` inside Persian sentences; isolate numbers and codes with `.ltr-isolate`.
5. Every interactive element is at least 44px tall on touch and has a visible focus ring.
6. Respect `prefers-reduced-motion`, `prefers-reduced-transparency`, and `prefers-contrast: more`.
