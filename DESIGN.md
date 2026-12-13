# WEC Pitwall Design System

## Philosophy
- **Dark by default**: The app ships dark and that is the default appearance. A light palette exists as a supported opt-in (`.light` in `src/index.css`) and applies only when a user selects it or their system resolves to light.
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
| Danger | `--destructive: 0 84% 60%` | `#EF4343` |

There is no `--success` token; anything that needs a success colour should use a Tailwind palette value and say so in the component.

Light mode is a full palette, not an override: page `#FAFAFA`, card `#FFFFFF`, secondary surface `#F1F3F5`, heading `#111111`, body `#333333`, muted text `#5F6572`, border `#E5E7EB`, primary `#2563EB`. Muted text on the muted surface must clear 4.5:1; `#5F6572` on `#F1F3F5` is 5.26:1.

## Typography

Faces come from tokens: `--font-body: 'Inter', sans-serif` and `--font-racing: 'Orbitron', sans-serif`.

- **Primary (UI/Body)**: Inter
- **Numeric/Data (lap times, gaps, car numbers, countdowns)**: Orbitron ONLY. JetBrains Mono is not installed and is not in use.
- **Rule**: Always use `tabular-nums` on numeric tables to prevent layout shifting.

## Layout
- **Max Width**: `max-w-screen-2xl`
- **Responsiveness**: Mobile-first design approach.
- **Scrolling**: Prevent horizontal scrolling at all viewports (unless explicitly in a data table wrapper).

## Components
- **Library**: `shadcn/ui` components exclusively.
- **Loading States**: `PageSkeleton` for a page-level placeholder and `components/ui/skeleton` for inline ones. Spinners are used only inside the auth flows (`Auth`, `AuthCallback`) where a button is waiting on a request.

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
