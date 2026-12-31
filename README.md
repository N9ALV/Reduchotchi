# Reduchotchi

A mobile-first, frameless retro pixel-art virtual pet web prototype built for rapid stakeholder playtesting on Android phones and desktop browsers.

- **Live Demo (GitHub Pages):** https://n9alv.github.io/Reduchotchi/
- **Playtest & Debug Drawer:** Append `#debug` to the URL (e.g. `https://n9alv.github.io/Reduchotchi/#debug`) or tap the gear (`⚙`) icon in the header / Settings tab.

---

## Install on Android (PWA)

1. Open the live URL in **Chrome for Android**.
2. Tap the menu (`⋮`) → **Add to Home screen** / **Install app**.
3. Launch **Reduchotchi** full-screen from your home screen — it caches offline via Workbox and loads without WebGL overhead.

---

## Core Features

- **Pet-First Mobile App Layout:** No plastic toy shell or scrolling landing page. The pet fills the top of the phone screen, compact stats and care buttons sit directly underneath, and **Pet / Games / Growth / Settings** live in a fixed bottom navigation bar.
- **Crisp Retro Pixel-Art Renderer:** Original SVG pixel-grid sprites (`shapeRendering="crispEdges"`) with 2-frame stepped idle animations across 4 evolution stages (`Egg → Seedling → Bloom → Luminary`), sleep `ZZZ`, sick state, poop piles, wearables, room keepsakes, and 4 room backdrops (*Sakura*, *Neon Byte*, *Moss*, *Moon*). Zero Three.js/WebGL dependency for fast mobile startup.
- **Deterministic UTC Time Catch-Up:** Stats, sleep recovery, poop spawning, sickness, and incidents are calculated strictly from elapsed time (`Date.now() - lastUpdated`) on load, tab focus, and `visibilitychange`.
- **Versioned Save Vault (`schemaVersion: 4`):** Automatic `localStorage` persistence on every mutation, `visibilitychange`, and `pagehide`, plus JSON Export (download or clipboard) and validated Import (file or paste). Backward-compatible migration handles legacy v1–v3 upstream saves.
- **Stakeholder Playtest Drawer (`#debug`):**
  - Time multiplier: `Pause (0x)`, `1x`, `10x`, `100x`
  - Fast-forward: `+1 Hour`, `+1 Day`
  - Instant triggers: `Drop Hunger`, `Spawn Poop`, `Trigger Sickness`, `Toggle Sleep`, `Next Evolution`, `Spawn Incident`, `Reset to Egg`
  - Design-fork toggles: **Stakes Mode** (*Cozy* warning, never dies vs. *Classic* neglect can kill) and **Pacing Preset** (*Casual* 1–2×/day vs. *Classic* brisk decay)

---

## Local Development

```bash
npm install
npm run dev      # Start Vite dev server
npm test         # Run deterministic simulation & save migration tests (Node native test runner)
npm run lint     # Run ESLint
npm run build    # Typecheck (tsc -b) + static production build to dist/
npm run preview  # Serve dist/ locally
```

---

## Customization Guide

| Area | File | What to Edit |
| --- | --- | --- |
| **Species, stages, themes, keepsakes, incidents** | `src/config/pets.ts` | Add new pet species, adjust evolution thresholds, or add room backdrops and keepsakes. |
| **Decay rates, pacing, stakes, care effects** | `src/config/balance.ts` | Tune `PACING_PRESETS`, `STAKES_RULES`, `BASE_DECAY_PER_MINUTE`, poop/sickness rules, and `CARE_ACTION_CONFIG`. |
| **Pixel-art sprites & animations** | `src/scene/pixelSprites.ts` & `PixelPetStage.tsx` | Edit the character-grid sprite matrices or swap behind `src/scene/PetRenderer.ts`. |
| **Deterministic simulation engine** | `src/game/progression.ts` | Pure TypeScript time catch-up (`settleTimedState`, `advanceSimulatedTime`) with zero React dependency. |
| **Persistence boundary** | `src/persistence/SaveRepository.ts` & `LocalStorageSaveRepository.ts` | Single-file swap to move from `localStorage` to Supabase, Cloudflare D1, or Capacitor Preferences. |
| **Browser/Capacitor wrappers** | `src/platform/device.ts` | Thin helpers for vibration, clipboard, file download, Web Audio, and notifications. |

---

## Deployment

- **GitHub Pages:** Pushing to `main` triggers `.github/workflows/deploy.yml`, running `npm ci`, `npm test`, and `npm run build` with `VITE_BASE_PATH=/${{ github.event.repository.name }}/`.
- **Cloudflare Pages / Capacitor `.apk`:** Running `npm run build` without `VITE_BASE_PATH` defaults Vite's `base` to `./` for self-contained relative static output.

---

## License & Upstream Attributions

Licensed under the **MIT License** — see [LICENSE](LICENSE).

- Core simulation, save, and arcade foundation adapted from [Tech-aficionado/Tamagochi---Open-Source-Game](https://github.com/Tech-aficionado/Tamagochi---Open-Source-Game) (MIT License, Copyright © 2026 Tamagochi contributors).
- `#debug` URL-hash live-tuning drawer pattern inspired by [cconsta1/tamagotchi](https://github.com/cconsta1/tamagotchi) (MIT License).
