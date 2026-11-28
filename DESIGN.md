# Basalt design system

One design language for every Basalt app, implemented three times: here for React Native (Relay, Autopilot, Notivault, Scanly), in `basalt-flutter` (Gymdesk, Clocked, Plania) and in Nearchat's `:basalt` module (Compose). The values below are the source of truth; each port mirrors them.

## Principles

- **Calm first.** Neutral surfaces, one accent, clear hierarchy. Decoration has to earn its place.
- **One standout per screen.** A single accent-filled element (the main action, the hero number) draws the eye; everything else stays quiet.
- **The person decides how it looks.** Everything visual comes from tokens, so Settings → Appearance can change it all at once, live, without a restart.
- **Readable in every combination.** Accent shades are checked against WCAG contrast for every background tone in both themes (`src/theme/theme.test.ts`).
- **Motion explains, never decorates.** Short springs for state changes; nothing moves when reduced motion is on.

## Appearance settings

| Setting | Options | Default |
|---|---|---|
| Theme | System, Light, Dark | System |
| Accent | The app's own colour, 12 presets, or any custom colour (picker + hex) | App colour |
| Background | Neutral, Warm, Cool, Tinted (a whisper of the accent), Pure black (dark only) | Neutral |
| Font | Inter, Manrope, Space Grotesk, Lora (serif), System | Inter |
| Text size | 90%, 100%, 110%, 120%, 130% (on top of the phone's own font size) | 100% |
| Bold text | Every weight one step heavier | Off |
| Density | Compact (×0.8 spacing), Comfortable, Spacious (×1.2) | Comfortable |
| Corners | Sharp (×0.4 radius), Soft, Round (×1.6) | Soft |
| Depth | Flat (borders), Soft (gentle shadows), Glass (translucent cards over a soft accent glow) | Soft |
| Navigation bar | Labels, Icons only, Floating | Labels |
| Animations | System (follows Remove animations), Full, Reduced | System |

Choices are drafted on the Appearance screen (which renders itself with the draft, plus a miniature preview) and applied app-wide with **Apply**. **Reset to default** returns to the table above. Preferences are stored per device; the apps have no accounts.

## Tokens

**Colour.** `bg`, `surface`, `surfaceRaised`, `fill`, `border`, `text` (≥7:1 on surface), `textMuted` (≥4.5:1), `textFaint` (≥3:1), `accent` (≥3:1 on surface; presets are tuned higher), `accent2`, `accentSoft` (13% dark / 9% light), `glow`, `onAccent` (≥4.5:1 on accent, black or white picked by contrast), `success`, `warning`, `danger`, `dangerSoft`, `overlay`.

**Custom accents.** Any colour becomes a pair: lightened until it reads on dark surfaces, darkened until it reads on white (4.5:1), keeping its hue.

**Spacing.** 4, 8, 12, 16, 24, 32, 48 (xs to xxxl), times the density factor. Touch targets stay at least 44 pt regardless.

**Radius.** 8, 10, 14, 16, pill (sm to xl), times the corner factor.

**Elevation.** `card`, `raised`, `overlay`. Flat has none; dark mode uses deeper, stronger shadows.

**Type scale** (size/line height at 100%): hero 30/36, display 26/32, title 20/26, heading 16/22, body 15/22, bodyStrong 15/22, label 13/18, caption 12.5/17, overline 11/14 uppercase. Weights 400/500/600/700, one step heavier with Bold text. Fonts load on demand: only the chosen family is read into memory.

**Motion.** Press: 80 ms in, 140 ms out, scale 0.985 (0.94 for tab icons). Selection: spring (damping 18 to 22, stiffness 220 to 300). Toasts: spring in, 160 ms out, reading time scaled to length. Reduced motion: dims instead of scaling, positions jump, fades only.

## Components

`Screen` (optional glow), `Card` (follows Depth; `useSurfaceStyle` for custom surfaces), `Button`, `Chip`, `Badge`, `Toggle`, `SegmentedControl` (sliding thumb), `ListItem`, `TextField`, `Header`, `IconButton`, `StatTile`, `ProgressBar`, `Skeleton`, `EmptyState`, `Toast` (icon, tap to dismiss, announced to screen readers), `FloatingTabBar` (three navigation styles with an animated selection pill), `AppearanceScreen`, `ColorPicker`.

## Rules for app code

- No hard-coded colours or font names in screens: use `useTheme()` (`colors`, `spacing`, `radius`, `typography`, `font(weight)`, `elevation`). The only exceptions are content that must stay fixed, such as a QR code's white quiet zone or a photo viewer's black backdrop.
- Use `Text` variants rather than raw font sizes, so Text size and Font apply.
- Check `reduceMotion` before adding any new animation.
