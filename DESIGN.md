# WEC Pitwall Design System

## Philosophy
- **Dark is the designed look, light follows the OS**: the theme is `defaultTheme="system"` (`src/App.tsx`), so a visitor on a light system sees the light palette and a visitor on a dark system sees the dark one. Neither is forced, and dark is what the design is built around.
- **Data-dense but scannable**: Complex information should be presented clearly without overwhelming the user. Use tabular layouts for numbers.
- **Professional**: Not a fan blog. The tone and visual style should be objective, sharp, and analytics-focused.
- **Performance-first**: Minimize heavy animations, rely on CSS transitions, and ensure fast initial loads.

## Colors

Every colour comes from a token in `src/index.css`. The hex values below are what those tokens resolve to today; if a token changes, this list follows it.

| Role | Token | Value |
|---|---|---|
| Background | `--background: 222 47% 6%` | `#080C16` |
| Card surface | `--card: 222 47% 8%` | `#0B111E` |
| Glass surface | `--glass: 222 47% 10%` | `#0E1525` |
| Border | `--border: 222 30% 18%` | `#20283C` |
| Primary (links, focus, active) | `--primary: 217 91% 60%` | `#3C83F6` |
| WEC red | `--wec-red: 0 84% 60%` | `#EF4343` |
| Text primary | `--foreground: 210 40% 98%` | `#F8FAFC` |
| Text secondary | `--muted-foreground: 215 20% 65%` | `#94A3B8` |
| Danger | `--destructive: 0 84% 60%` (`0 84% 66%` in `.dark`) | `#EF4343` (`#F15F5F` in `.dark`) |

There is no `--success` token; anything that needs a success colour should use a Tailwind palette value and say so in the component.

Light mode is an override block, not a second palette: `.light` in `src/index.css` replaces 38 of the 49 custom properties in `:root` (34 HSL color tokens plus 4 gradient/shadow tokens), and the rest are inherited unchanged, so a component that reads a token `.light` does not set keeps the dark value. The tokens it does set resolve to page `#FAFAFA` (`--background: 0 0% 98%`), card `#FFFFFF` (`--card: 0 0% 100%`), muted surface `#F0F2F4` (`--muted: 210 16% 95%`), heading text `#121212` (`--foreground: 0 0% 7%`), body text `#333333` (`--body: 0 0% 20%`), muted text `#5F6572` (`--muted-foreground: 220 9% 41%`), border `#E5E7EB` (`--border: 220 13% 91%`), primary `#2463EB` (`--primary: 221 83% 53%`). Headings use `--foreground` and running copy uses `--body`; `--wec-blue` in light mode is `#0B64F4` (`217 91% 50%`). Muted text on the muted surface must clear 4.5:1, and `#5F6572` on `#F0F2F4` is 5.20:1.

## Typography
- **Headings/Display**: `--font-racing` uses `'IBM Plex Sans', sans-serif`; headings and `.font-display` use this stack.
- **UI/Body**: `--font-body` uses `'IBM Plex Sans', sans-serif` for body text, labels, and descriptions.
- **Numeric/Data (lap times, gaps, car numbers, countdowns)**: `--font-numeric` uses `'IBM Plex Mono', ui-monospace, monospace`; use `.font-numeric` or the existing `.font-racing` utility for figures. Both enable tabular figures.
- **Rule**: Always use `tabular-nums` on numeric tables to prevent layout shifting.

## Layout
- **Max Width**: `max-w-screen-2xl`
- **Responsiveness**: Mobile-first design approach.
- **Scrolling**: Prevent horizontal scrolling at all viewports (unless explicitly in a data table wrapper).

## Components
- **Library**: `shadcn/ui` components exclusively.
- **Loading States**: `PageSkeleton` for a page-level placeholder and `components/ui/skeleton` for inline ones. Spinners are confined to the auth flows: a full-page centred `Loader2` while the session resolves on `Auth` and `AuthCallback`, and an inline one inside the submit button while a request is in flight.

## Motion & Animation
- **Animations**: CSS-only, subtle transitions.
- **Live Status**: Use `animate-pulse` for LIVE badges and active sessions.

## Icons
- **Library**: `lucide-react`
- **Standard Sizes**: `16` or `20` pixels.

## AI Rules
- **Colors & Fonts**: Never add new colors or fonts inline.
- **Styling**: Always use Tailwind CSS utility classes.
- **Numbers**: Always apply `tabular-nums` for numbers.
- **Responsiveness**: Always verify mobile layout rendering.
