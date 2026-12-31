# Reduchotchi

A mobile-first, offline-capable virtual pet (Tamagotchi-style) web prototype built for rapid stakeholder playtesting on Android phones and desktop browsers.

- **Live Demo (GitHub Pages):** https://n9alv.github.io/Reduchotchi/
- **Playtest & Debug Drawer:** Append `#debug` to the URL (e.g. `https://n9alv.github.io/Reduchotchi/#debug`) or tap the gear (`⚙`) icon in the header / Settings section.

---

## Install on Android (PWA)

1. Open the live URL in **Chrome for Android**.
2. Tap the menu (`⋮`) → **Add to Home screen** / **Install app**.
3. Launch **Reduchotchi** full-screen from your home screen — it caches offline via Workbox.

---

## Core Features

- **4-Stage Lifecycle:** Mystery Egg (name & hatch) → Seedling → Bloom → Luminary.
- **Deterministic UTC Time Catch-Up:** Stats, sleep recovery, poop spawning, sickness, and incidents are calculated strictly from elapsed time (`Date.now() - lastUpdated`) on load, tab focus, and `visibilitychange`.
- **Care Loop:** Feed, Play, Clean (scoops poop), Sleep/Wake (lights toggle + energy regen), Medicine (cures sickness), Cuddle, Explore, and 2 Arcade mini-games (*Star Catch* and *Signal Memory*).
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

The architecture isolates config, simulation, persistence, rendering, and browser APIs for easy iteration:

| Area | File | What to Edit |
| --- | --- | --- |
| **Species, stages, themes, keepsakes, incidents** | `src/config/pets.ts` | Add new pet species, adjust evolution thresholds, or add shell themes and room keepsakes. |
| **Decay rates, pacing, stakes, care effects** | `src/config/balance.ts` | Tune `PACING_PRESETS`, `STAKES_RULES`, `BASE_DECAY_PER_MINUTE`, poop/sickness rules, and `CARE_ACTION_CONFIG`. |
| **Deterministic simulation engine** | `src/game/progression.ts` | Pure TypeScript time catch-up (`settleTimedState`, `advanceSimulatedTime`) with zero React dependency. |
| **Persistence boundary** | `src/persistence/SaveRepository.ts` & `LocalStorageSaveRepository.ts` | Single-file swap to move from `localStorage` to Supabase, Cloudflare D1, or Capacitor Preferences. |
| **Swappable visual renderer** | `src/scene/PetRenderer.ts`, `PetScene.tsx`, `FallbackPetView.tsx` | State-driven prop contract so the 3D WebGL scene can be swapped with 2D canvas or CSS sprites. |
| **Browser/Capacitor wrappers** | `src/platform/device.ts` | Thin helpers for vibration, clipboard, file download, Web Audio, and notifications. |

---

## Deployment

### GitHub Pages (Automated)
Pushing to `main` triggers `.github/workflows/deploy.yml`, which runs `npm ci`, `npm test`, and `npm run build` with `VITE_BASE_PATH=/${{ github.event.repository.name }}/` and publishes `dist/` to GitHub Pages.

### Cloudflare Pages / Capacitor `.apk`
Building without `VITE_BASE_PATH` defaults Vite's `base` to `./`, producing a self-contained static `dist/` folder with relative asset paths compatible with Cloudflare Pages and future Capacitor Android packaging:

```bash
npm run build
```

---

## License & Upstream Attributions

Licensed under the **MIT License** — see [LICENSE](LICENSE).

- Core virtual pet codebase adapted from [Tech-aficionado/Tamagochi---Open-Source-Game](https://github.com/Tech-aficionado/Tamagochi---Open-Source-Game) (MIT License, Copyright © 2026 Tamagochi contributors).
- `#debug` URL-hash live-tuning drawer pattern inspired by [cconsta1/tamagotchi](https://github.com/cconsta1/tamagotchi) (MIT License).
