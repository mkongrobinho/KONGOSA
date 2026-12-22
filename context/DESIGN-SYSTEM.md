# Design system: glass

A glass look: frosted, translucent panels floating over softly glowing colour. One mint accent always means "yours" or "go". Screens are on the KONGOSA Glass UI canvas (chats, conversation, video call, desktop, palette); export them as images into `docs/design/` for agents.

## Tokens (`client/src/styles/tokens.css`)

```css
:root {
  --bg: #070D1A;
  --orb-teal: #14B8A6;
  --orb-sapphire: #2563EB;
  --orb-violet: #7C3AED;
  --orb-amber: #F59E0B;

  --glass-quiet: rgba(255,255,255,0.08);
  --glass: rgba(255,255,255,0.12);
  --glass-selected: rgba(255,255,255,0.20);
  --glass-edge: rgba(255,255,255,0.20);
  --glass-highlight: rgba(255,255,255,0.35);

  --mint: #5EEAD4;
  --amber: #FBBF24;
  --rose: #F43F5E;

  --text: #F5F8FF;
  --text-2: rgba(245,248,255,0.74);
  --text-3: rgba(245,248,255,0.64);

  --radius-panel: 28px;
  --radius-bubble: 20px;
  --radius-tail: 6px;
  --blur: 26px;

  --font-title: 'Sora', system-ui, sans-serif;
  --font-body: 'Manrope', system-ui, sans-serif;
}

.glass {
  background: var(--glass);
  border: 1px solid var(--glass-edge);
  backdrop-filter: blur(var(--blur)) saturate(150%);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(150%);
  box-shadow: 0 10px 40px rgba(0,0,0,0.35), inset 0 1px 0 var(--glass-highlight);
}

/* Reduce transparency setting, and browsers without backdrop-filter */
:root[data-reduce-transparency='true'] .glass { background: #101A2E; backdrop-filter: none; -webkit-backdrop-filter: none; }
@supports not (backdrop-filter: blur(1px)) { .glass { background: #101A2E; } }
```

## Backdrop

Deep navy base with three or four blurred orbs (70 to 100 px blur): teal top left, sapphire middle right, violet bottom, a faint amber warm spot (about 22 percent). Orbs stay still. Glass needs colour behind it, so never put glass on a flat background.

## Colour meaning

| Colour | Means |
| --- | --- |
| Mint | Sent messages (mint glass), main actions, online dot, read ticks |
| Amber | Attention or waiting: unread badge, offline banner, clock on an unsent message |
| Rose | End call, errors only |
| White at 8, 12, 20 percent | Quiet, normal and selected glass |

## Type

Sora for the wordmark and titles (600 and 700). Manrope for everything else (400 to 700). Self-host both so they load offline; fall back to `system-ui`. Sizes: message 15 px, chat name 16 px, meta 11 to 13 px.

## Shape and spacing

Panels 28 to 32 px radius. Message bubbles 20 px with one 6 px corner toward the sender. Buttons fully round. Spacing in steps of 4. Touch targets at least 44 px.

## Components

| Component | Notes |
| --- | --- |
| Top bar (conversation) | Glass pill: back, avatar with online dot, name and status, voice call, video call |
| Chat row | Avatar (initials on tinted glass), name, time, preview, unread badge (amber), clock icon for messages waiting to send |
| Bubble received | Neutral glass, tail corner bottom left |
| Bubble sent | Mint-tinted glass (about 26 percent fill, 50 percent border), tail bottom right, ticks: clock (waiting), one tick (sent), two ticks (delivered), two mint ticks (read) |
| Voice note | Round mint play button, waveform bars, duration |
| Composer | Glass pill: attach, text field, mint microphone (becomes send when there is text) |
| Offline banner | Amber pill: "Offline, messages send when you reconnect" (mobile) |
| Bottom tab bar (phones) | Glass pill: Chats, Calls, People, Profile; active tab on selected glass with mint icon |
| Install card (PC) | Mint-tinted glass: "Install KONGOSA. Opens in its own window, like a desktop app" |
| Call controls | Mute, camera, flip, end (rose); weak-connection chip with "Switch to audio" |

## Screens

1. **Chats**: offline banner (mobile), search, filter chips, list, tab bar.
2. **Conversation**: top bar, date separators, bubbles, offline note above the composer when queued, composer.
3. **Video call**: large avatar when the camera is off, small self view, controls.
4. **Desktop**: two panes (list left, conversation right), install card, same components.
5. **Auth, People, Profile**: same glass language; build from the components above.

## States every screen needs

Loading (skeleton rows), empty ("Tap the pencil to start a chat"), error with Retry, offline (mobile: banner; PC: offline screen with Retry), pending and failed messages.

## Motion

150 to 250 ms transitions, ease-out. Never animate the blur. Honour `prefers-reduced-motion`.

## Accessibility and performance

- Text at 4.5:1 contrast or better. Where small text sits over a bright orb, raise the glass fill to 18 to 22 percent.
- Reduce transparency setting swaps glass for solid `#101A2E` panels.
- Never rely on colour alone: ticks, clock icons and text labels carry meaning.
- Blur is costly on cheap phones: blur only bars and panels, at most three blurred layers on screen, and turn blur off in Low data mode.

## Later

A light theme (frosted white over pale orbs) using the same token names.
