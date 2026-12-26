# DESIGN.md — HooshCard

> Direction for the HooshCard storefront, account dashboard, and admin panel.
> The site should feel like a product Apple shipped: calm, precise, translucent, and confident.

## Design Read

A Persian RTL digital-goods storefront and account dashboard for people who buy AI accounts without a foreign card. The visual language is **iOS 26 / Liquid Glass**: system colors, SF-style typography, grouped surfaces, floating glass navigation, spring motion, and concentric geometry. Dial **ENERGY 3 / RHYTHM 4 / MOTION 4**.

## Identity: "Liquid Glass" (iOS 26)

The reference is the iPhone home screen and the iOS 26 system apps: a soft ambient gradient behind everything, frosted glass bars and controls that blur and saturate what sits behind them, white grouped cards with generous radii, a single system-blue accent, and typography that is large, tight, and bold.

### Principles

- **Glass is for controls and navigation, not content.** The floating header, bottom tab bar, buttons, pills, sheets, toasts, and spotlight cards use Liquid Glass. Content cards use solid grouped surfaces (`#FFFFFF` light, `#1C1C1E` dark) with hairline separators and soft shadows.
- **System palette only.** Light: grouped background `#F2F2F7`, cards `#FFFFFF`, label `#000000`, secondary label `rgba(60,60,67,0.62)`, separator `rgba(60,60,67,0.14)`, accent `#0071E3` (Apple.com blue), green `#248A3D`, orange `#C93400`, red `#D70015`. Dark: background `#000000`, cards `#1C1C1E`, label `#FFFFFF`, secondary label `rgba(235,235,245,0.62)`, separator `rgba(84,84,88,0.5)`, accent `#0A84FF`, green `#30D158`, orange `#FF9F0A`, red `#FF453A`.
- **One typeface: Vazirmatn.** It carries Persian and Latin with a neutral, SF-adjacent voice. Display headings are 700–800 weight, tight line-height, no letter-spacing (Persian letters connect). Numbers are tabular. Monospace is reserved for credentials and OTP codes.
- **Concentric radii.** Cards 28px, inner blocks 20px, fields 14px, pills and buttons 999px. Nested radii step down by the padding so corners feel concentric.
- **Ambient depth.** A fixed mesh of soft blue, indigo, cyan, and pink orbs sits behind the page (subtle in light, richer in dark). Glass surfaces blur it; solid cards sit above it. No grid, no grain, no neon outlines.
- **Spring motion.** Presses scale to 0.97, cards lift 2px on hover, sections reveal with opacity + translateY + blur, the hero floats slowly, the brand marquee drifts continuously. All motion respects `prefers-reduced-motion`; all glass respects `prefers-reduced-transparency`.
- **RTL first.** Logical properties everywhere (`ps/pe`, `ms/me`, `start/end`). Latin product names are isolated with `<bdi>` so question marks and hashtags never flip. Numbers and codes are LTR-isolated.
- **44px targets.** Every interactive control is at least 44×44px on touch. Inputs use 16px text to prevent iOS Safari zoom.
- **Customer language.** Copy explains the benefit, not the implementation. "اکانت همان لحظه تحویل داده می‌شود" instead of "AES-256-GCM".

## Surfaces

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#F2F2F7` | `#000000` | page background |
| `--card-bg` | `#FFFFFF` | `#1C1C1E` | grouped content cards |
| `--surface-2` | `rgba(118,118,128,0.12)` | `rgba(118,118,128,0.24)` | fills, secondary buttons, tracks |
| `--glass-bg` | `rgba(255,255,255,0.62)` | `rgba(28,28,30,0.58)` | glass bars, pills, spotlight cards |
| `--glass-border` | `rgba(255,255,255,0.75)` | `rgba(255,255,255,0.14)` | glass rim |
| `--separator` | `rgba(60,60,67,0.14)` | `rgba(84,84,88,0.5)` | hairlines |

Glass recipe: `backdrop-filter: blur(28px) saturate(180%)`, a 1px translucent rim, an inset top highlight, and a soft drop shadow. A specular gradient rim (`.rim`) is reserved for hero cards and primary controls.

## Type scale

| Token | Size | Use |
| --- | --- | --- |
| `--text-display` | `clamp(2.6rem, 6vw + 0.5rem, 5.5rem)` | hero headline |
| `--text-display-s` | `clamp(2.1rem, 4vw + 0.5rem, 3.75rem)` | page titles |
| `--text-section` | `clamp(1.9rem, 2.6vw + 0.8rem, 3.25rem)` | section titles |
| `--text-title` | `clamp(1.2rem, 0.6vw + 0.95rem, 1.5rem)` | card titles |
| `--text-lead` | `clamp(1.05rem, 0.4vw + 0.95rem, 1.3rem)` | lead paragraphs |

## Motion

- Easing: `--ease-out: cubic-bezier(0.16, 1, 0.3, 1)`, `--spring: cubic-bezier(0.34, 1.56, 0.64, 1)`.
- Durations: micro 150ms, short 300ms, long 600ms, reveal 900ms.
- Reveal: opacity 0 → 1, translateY 28px → 0, blur 8px → 0, staggered by 60–90ms.
- Hover: cards translateY(-2px) and deepen shadow; buttons brighten; press scales to 0.97.
- Ambient: orbs drift 18–26s, hero mockups float 6–8s, marquee 32s linear.
- Reduced motion: all animations and transitions collapse to 0.01ms; reveals render visible.

## Component rules

- **Header**: floating glass capsule on desktop (logo, centered nav pills, search, theme, account). On mobile: compact glass top bar plus a floating glass bottom tab bar (خانه، محصولات، مقایسه، وبلاگ، حساب) that hides on detail/checkout/admin routes. Menu opens a bottom sheet with a drag handle.
- **Buttons**: capsule, primary = system blue with inner highlight and blue glow; secondary = glass; ghost = tinted hover; danger = red tint. All have visible focus rings.
- **Cards**: `.surface` (solid grouped), `.glass` (translucent), `.glass-strong` (more opaque), `.elevated` (solid + stronger shadow). Hover lift via `.glass-hover`.
- **Inputs**: filled 14px radius, transparent border, blue focus ring, 16px text, error text with `role="alert"` and `aria-invalid`.
- **Pills**: capsule, tinted background at 12–15% of the tone color, tone-colored text, optional status dot.
- **Lists**: grouped rows with hairline separators, 44px minimum row height, chevron on the trailing edge.
- **Tables**: full tables on desktop; stacked cards on mobile (never horizontal scroll for primary content).
- **Toasts**: floating glass capsule, top-center on mobile, bottom-center on desktop, `role="status"`/`aria-live`.

## Page composition

- **Home**: centered hero with eyebrow pill, gradient headline, dual CTA, trust row, floating real product captures in glass frames; brand marquee; catalog grid with brand marks; cheapest-offer spotlight; three-step how-it-works; OTP vault showcase; bento feature grid; FAQ; CTA panel.
- **Products**: title + live stats, glass toolbar (search, brand pills, sort), 4-column catalog grid.
- **Product / Buy**: brand mark + title + rating, feature list, sticky glass PlanPicker with discount badge, payment methods, trust notes, reviews, mobile sticky buy bar.
- **Compare**: side-by-side glass product cards, responsive comparison table, verdict panel, FAQ.
- **Blog**: category pills, search, cover-gradient cards, hidden zero views, isolated hashtags.
- **Login**: split layout, glass form card, segmented control, icon-inset inputs, Telegram shortcut.
- **Dashboard**: glass sidebar on desktop, scrollable pills on mobile; grouped stat cards; order rows; wallet; referral; iMessage-style support chat.
- **Order**: credentials card with reveal/copy, OTP vault with ring timer, renewal actions, summary, reservation countdown.
- **Admin**: glass tab bar, stat cards, bar chart, responsive tables, forms in grouped cards.

## Accessibility

- WCAG 2.2 AA contrast for text and controls; focus-visible ring on every interactive element.
- `aria-invalid` + `aria-describedby` on fields with errors; `role="alert"` on error text; `aria-live` on counts and toasts.
- Mobile menu and sheets trap focus, close on Escape, and restore focus to the trigger.
- Custom radiogroups support arrow keys; tabs support arrow keys.
- Decorative SVGs are `aria-hidden`; icon-only buttons carry `aria-label`.
- `prefers-reduced-motion`, `prefers-reduced-transparency`, and `prefers-contrast: more` are honored.
