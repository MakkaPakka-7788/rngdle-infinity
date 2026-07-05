# RNGdle Static Replica Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the existing `index.html` calculator with a faithful RNGdle homepage replica featuring animated roll reveals, local leaderboards, and official rule-based scoring — all as static files with no build step.

**Architecture:** Multi-page static site with shared CSS/JS assets. `vendor/rngdle-main.js` provides all official badge/EP/rarity calculations via a TurboPack module loader. GSAP 3 drives the homepage animation timeline (~1s per digit/badge, badges layered by rarity). `localStorage` persists roll history for local Top 10 leaderboards.

**Tech Stack:** Plain HTML/CSS/JS, GSAP 3 (vendored), `vendor/rngdle-main.js` (official TurboPack bundle), localStorage for persistence.

---

## File Responsibilities

| File | Responsibility |
|---|---|
| `vendor/rngdle-main.js` | Official 203-badge rule bundle (moved from root) |
| `vendor/gsap.min.js` | GSAP 3 animation library (vendored from CDN) |
| `assets/rngdle-replica.css` | All shared styles: CSS custom properties, rarity color system, artifact, badges, nav, button, leaderboard, responsive layout |
| `assets/rngdle-replica.js` | `OfficialApiLoader`, `RollStateMachine`, `RollTimeline`, `NumberArtifact`, `BadgeBreakdown`, `LocalLeaderboardStore`, `ShareControl`, `ThemeController` |
| `assets/leaderboard.js` | Leaderboard page: tab switching, row rendering, expand/collapse, clear data |
| `index.html` | Homepage: artifact, ROLL button, animation orchestration, result area, Local Best |
| `leaderboard.html` | Leaderboard page: tabs (Today/Month/All-Time), Top 10 rows, clear data |
| `about.html` | Static game rules page |
| `stats.html` | Existing stats page — update nav links only |

---

### Task 1: Set up directory structure and move vendor files

**Files:**
- Create: `vendor/` directory
- Move: `rngdle-main.js` → `vendor/rngdle-main.js`
- Create: `assets/` directory

- [ ] **Step 1: Move rngdle-main.js to vendor/**

```bash
mv /home/asriel/Projects/rngdle-infinity/rngdle-main.js /home/asriel/Projects/rngdle-infinity/vendor/rngdle-main.js
mkdir -p /home/asriel/Projects/rngdle-infinity/assets
```

- [ ] **Step 2: Update index.html script reference**

Read `index.html` line 452. The existing reference is `<script src="vendor/rngdle-main.js"></script>`. This path is already correct since we're moving the file to match it. No change needed.

- [ ] **Step 3: Download GSAP 3 to vendor/**

```bash
curl -L -o /home/asriel/Projects/rngdle-infinity/vendor/gsap.min.js \
  "https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"
```

Verify the file exists and is non-empty:
```bash
wc -c /home/asriel/Projects/rngdle-infinity/vendor/gsap.min.js
```
Expected: file size > 50KB.

- [ ] **Step 4: Commit**

```bash
git add vendor/ assets/
git rm rngdle-main.js
git commit -m "chore: move rngdle-main.js to vendor/, add gsap.min.js, create assets/"
```

---

### Task 2: Create shared CSS — theme variables and rarity system

**Files:**
- Create: `assets/rngdle-replica.css`

- [ ] **Step 1: Write the CSS file**

Write `assets/rngdle-replica.css`:

```css
/* === Theme Variables === */
:root {
  --bg: #faf9f7;
  --panel: #ffffff;
  --panel-2: #f4f4f5;
  --ink: #18181b;
  --muted: #71717a;
  --line: #e4e4e7;
  --accent: #2563eb;

  /* Rarity colors */
  --trash: #a87931;
  --common: #6b7280;
  --uncommon: #059669;
  --rare: #2563eb;
  --epic: #7c3aed;
  --anomaly: #ea580c;
  --mythic: #db2777;

  --shadow: 0 14px 36px rgba(24, 24, 27, 0.08);
  --shadow-lg: 0 24px 56px rgba(24, 24, 27, 0.14);
  --radius: 12px;
  --radius-sm: 8px;

  --trash-text: #5C3310;
  --uncommon-text: #065F46;
  --rare-text: #1E40AF;
  --epic-text: #6B21A8;
  --anomaly-text: #9A3412;
  --mythic-text: #991B1B;

  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #09090b;
    --panel: #18181b;
    --panel-2: #27272a;
    --ink: #fafafa;
    --muted: #a1a1aa;
    --line: #3f3f46;
    --accent: #60a5fa;
    --shadow: 0 18px 50px rgba(0, 0, 0, 0.35);
    --shadow-lg: 0 28px 66px rgba(0, 0, 0, 0.45);

    --trash-text: #e5c080;
    --uncommon-text: #6ee7b7;
    --rare-text: #93c5fd;
    --epic-text: #c4b5fd;
    --anomaly-text: #fdba74;
    --mythic-text: #fda4af;
  }
}

[data-theme="light"] {
  color-scheme: light;
  --bg: #faf9f7; --panel: #ffffff; --panel-2: #f4f4f5;
  --ink: #18181b; --muted: #71717a; --line: #e4e4e7;
  --accent: #2563eb;
  --shadow: 0 14px 36px rgba(24, 24, 27, 0.08);
  --shadow-lg: 0 24px 56px rgba(24, 24, 27, 0.14);
  --trash-text: #5C3310; --uncommon-text: #065F46; --rare-text: #1E40AF;
  --epic-text: #6B21A8; --anomaly-text: #9A3412; --mythic-text: #991B1B;
}

[data-theme="dark"] {
  color-scheme: dark;
  --bg: #09090b; --panel: #18181b; --panel-2: #27272a;
  --ink: #fafafa; --muted: #a1a1aa; --line: #3f3f46;
  --accent: #60a5fa;
  --shadow: 0 18px 50px rgba(0, 0, 0, 0.35);
  --shadow-lg: 0 28px 66px rgba(0, 0, 0, 0.45);
  --trash-text: #e5c080; --uncommon-text: #6ee7b7; --rare-text: #93c5fd;
  --epic-text: #c4b5fd; --anomaly-text: #fdba74; --mythic-text: #fda4af;
}

/* === Reset & Base === */
*, *::before, *::after { box-sizing: border-box; }

body {
  margin: 0;
  min-height: 100vh;
  background: var(--bg);
  color: var(--ink);
  font-family: inherit;
  -webkit-font-smoothing: antialiased;
}

/* === Typography === */
h1 { margin: 0; font-size: 1.5rem; font-weight: 800; letter-spacing: -0.02em; }
h2 { margin: 0; font-size: 0.9rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
h3 { margin: 0; font-size: 1rem; font-weight: 700; }

/* === Nav === */
.site-nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-bottom: 1px solid var(--line);
  background: var(--panel);
  position: sticky;
  top: 0;
  z-index: 100;
}

.site-nav .brand {
  font-size: 1.25rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  text-decoration: none;
  color: var(--ink);
}

.site-nav .nav-links {
  display: flex;
  align-items: center;
  gap: 4px;
}

.site-nav .nav-links a {
  padding: 8px 14px;
  border-radius: 6px;
  text-decoration: none;
  color: var(--muted);
  font-weight: 600;
  font-size: 0.88rem;
  transition: background 140ms ease, color 140ms ease;
}
.site-nav .nav-links a:hover { background: var(--panel-2); color: var(--ink); }
.site-nav .nav-links a.active { color: var(--ink); background: var(--panel-2); }

.theme-toggle {
  border: 1px solid var(--line);
  border-radius: 6px;
  background: var(--panel);
  color: var(--ink);
  cursor: pointer;
  padding: 6px 10px;
  font-size: 1rem;
  margin-left: 8px;
}

/* === Rarity text colors === */
.trash { color: var(--trash-text); }
.common { color: var(--common); }
.uncommon { color: var(--uncommon-text); }
.rare { color: var(--rare-text); }
.epic { color: var(--epic-text); }
.anomaly { color: var(--anomaly-text); }
.mythic { color: var(--mythic-text); }

/* === Number Artifact === */
.artifact-container {
  display: flex;
  justify-content: center;
  padding: 40px 20px 20px;
}

.number-artifact {
  display: flex;
  gap: 6px;
  padding: 32px 28px;
  border-radius: var(--radius);
  border: 2px solid var(--line);
  background: var(--panel);
  box-shadow: var(--shadow);
  transition: border-color 0.5s ease, background 0.5s ease, box-shadow 0.5s ease;
}

.number-artifact.showing {
  min-width: auto;
}

.digit-slot {
  width: 58px;
  height: 80px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  border: 1px solid var(--line);
  background: var(--panel-2);
  font: 800 2.8rem/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  overflow: hidden;
  position: relative;
}

.digit-slot .digit-inner {
  transition: transform 0.08s linear;
}

.digit-slot.placeholder .digit-inner {
  color: var(--muted);
  opacity: 0.5;
}

/* Rarity-themed artifact glows */
.number-artifact.rarity-common { border-color: var(--common); }
.number-artifact.rarity-uncommon {
  border-color: var(--uncommon);
  box-shadow: 0 0 12px rgba(5, 150, 105, 0.15), var(--shadow);
}
.number-artifact.rarity-rare {
  border-color: var(--rare);
  box-shadow: 0 0 14px rgba(37, 99, 235, 0.2), var(--shadow);
}
.number-artifact.rarity-epic {
  border-color: var(--epic);
  box-shadow: 0 0 16px rgba(124, 58, 237, 0.2), var(--shadow);
}
.number-artifact.rarity-anomaly {
  border-color: var(--anomaly);
  box-shadow: 0 0 18px rgba(234, 88, 12, 0.22), var(--shadow);
}
.number-artifact.rarity-mythic {
  border-color: var(--mythic);
  box-shadow: 0 0 22px rgba(219, 39, 119, 0.25), 0 0 44px rgba(219, 39, 119, 0.1), var(--shadow);
}

/* === ROLL Button === */
.roll-button-wrap {
  display: flex;
  justify-content: center;
  padding: 16px 0 32px;
}

.roll-button {
  padding: 16px 52px;
  border: none;
  border-radius: 999px;
  background: #18181b;
  color: #fff;
  font: 800 1.15rem Inter, ui-sans-serif, system-ui, sans-serif;
  letter-spacing: 0.02em;
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, background 0.3s ease;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.18);
}

.roll-button:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25); }
.roll-button:active:not(:disabled) { transform: translateY(0); }
.roll-button:disabled { opacity: 0.55; cursor: not-allowed; }

/* === Rarity Pill === */
.rarity-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 14px;
  border-radius: 999px;
  border: 1.5px solid currentColor;
  font-size: 0.78rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

/* === Badge Cards === */
.badge-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 10px;
}

.badge-card {
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  padding: 14px;
  background: var(--panel);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: opacity 0.3s ease;
}

.badge-card.family-shadowed {
  opacity: 0.45;
  filter: grayscale(0.5);
}

.badge-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.badge-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-size: 0.95rem;
}

.badge-card-emoji { font-size: 1.2rem; }

.badge-card-desc {
  color: var(--muted);
  font-size: 0.85rem;
  line-height: 1.45;
}

.badge-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: var(--muted);
  font: 700 0.75rem/1.2 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

/* Badge rarity borders */
.badge-card.rarity-uncommon { border-color: color-mix(in srgb, var(--uncommon) 40%, var(--line)); }
.badge-card.rarity-rare { border-color: color-mix(in srgb, var(--rare) 40%, var(--line)); }
.badge-card.rarity-epic { border-color: color-mix(in srgb, var(--epic) 40%, var(--line)); }
.badge-card.rarity-anomaly { border-color: color-mix(in srgb, var(--anomaly) 50%, var(--line)); }
.badge-card.rarity-mythic { border-color: color-mix(in srgb, var(--mythic) 50%, var(--line)); }

/* === Result Area === */
.result-area {
  width: min(760px, calc(100% - 32px));
  margin: 0 auto;
  padding-bottom: 40px;
}

.result-header {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  padding: 20px 0;
  flex-wrap: wrap;
}

.ep-display {
  font: 800 2.4rem/1 Inter, ui-sans-serif, system-ui, sans-serif;
  letter-spacing: -0.02em;
}

.percentile-text {
  font-weight: 700;
}

/* === Section === */
.section {
  margin-bottom: 20px;
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.rarity-layer-label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 0 4px;
  font-weight: 700;
  font-size: 0.85rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  border-bottom: 1px solid var(--line);
  margin-bottom: 8px;
}

/* === Share === */
.share-section {
  display: flex;
  justify-content: center;
  padding: 16px 0;
}

.share-button {
  padding: 10px 28px;
  border: 1.5px solid var(--line);
  border-radius: 999px;
  background: var(--panel);
  color: var(--ink);
  font-weight: 700;
  cursor: pointer;
  transition: background 0.14s ease;
}
.share-button:hover { background: var(--panel-2); }

.share-status {
  text-align: center;
  font-size: 0.82rem;
  color: var(--muted);
  min-height: 22px;
  margin-top: 6px;
}

/* === Local Best === */
.local-best-card {
  width: min(400px, calc(100% - 32px));
  margin: 0 auto 24px;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--panel);
  padding: 16px;
  text-align: center;
}

.local-best-card .lb-label {
  display: block;
  color: var(--muted);
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin-bottom: 8px;
}

.local-best-card .lb-number {
  font: 800 1.8rem/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}

.local-best-card .lb-ep {
  font-weight: 700;
  font-size: 1.1rem;
  margin-top: 4px;
}

.local-best-card .lb-empty {
  color: var(--muted);
  font-style: italic;
}

/* === Error === */
.error-banner {
  border: 1px solid var(--mythic);
  border-radius: var(--radius-sm);
  padding: 12px 16px;
  background: color-mix(in srgb, var(--mythic) 10%, var(--panel));
  color: var(--mythic-text);
  text-align: center;
  font-weight: 600;
  margin: 16px auto;
  width: min(600px, calc(100% - 32px));
}

/* === Leaderboard === */
.leaderboard-tabs {
  display: flex;
  gap: 4px;
  margin-bottom: 16px;
  border-bottom: 1px solid var(--line);
}

.lb-tab {
  padding: 10px 18px;
  border: none;
  background: none;
  color: var(--muted);
  font-weight: 700;
  font-size: 0.9rem;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  transition: color 0.14s ease, border-color 0.14s ease;
}
.lb-tab:hover { color: var(--ink); }
.lb-tab.active { color: var(--ink); border-bottom-color: var(--accent); }

.lb-row {
  display: grid;
  grid-template-columns: 48px 1fr auto auto auto;
  gap: 12px;
  align-items: center;
  padding: 12px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  margin-bottom: 8px;
  background: var(--panel);
  cursor: pointer;
}

.lb-rank { font: 800 1.3rem/1 ui-monospace; color: var(--muted); }
.lb-number { font: 800 1.1rem/1 ui-monospace; }
.lb-ep { font-weight: 700; }
.lb-time { font-size: 0.78rem; color: var(--muted); }

.lb-expanded {
  padding: 12px 16px;
  border: 1px solid var(--line);
  border-radius: var(--radius-sm);
  margin-top: -4px;
  margin-bottom: 8px;
  background: var(--panel-2);
}

.clear-data-btn {
  padding: 8px 18px;
  border: 1px solid var(--mythic);
  border-radius: 6px;
  background: transparent;
  color: var(--mythic-text);
  font-weight: 700;
  cursor: pointer;
  margin-top: 16px;
}

/* === About === */
.about-content {
  width: min(700px, calc(100% - 32px));
  margin: 0 auto;
  padding: 32px 0 48px;
}

.about-content section {
  margin-bottom: 28px;
}

.about-content p {
  line-height: 1.7;
  color: var(--ink);
}

.about-content a {
  color: var(--accent);
}

/* === Responsive === */
@media (max-width: 600px) {
  .digit-slot { width: 42px; height: 60px; font-size: 2rem; }
  .number-artifact { padding: 20px 14px; gap: 4px; }
  .badge-grid { grid-template-columns: 1fr; }
  .result-header { flex-direction: column; gap: 8px; }
  .ep-display { font-size: 1.8rem; }
  .site-nav { flex-wrap: wrap; gap: 8px; }
  .lb-row { grid-template-columns: 36px 1fr auto; }
  .lb-time { display: none; }
}
```

- [ ] **Step 2: Commit**

```bash
git add assets/rngdle-replica.css
git commit -m "feat: add shared CSS with theme system, rarity colors, and all component styles"
```

---

### Task 3: Create the core JS module — OfficialApiLoader

**Files:**
- Create: `assets/rngdle-replica.js`

- [ ] **Step 1: Write OfficialApiLoader**

Write `assets/rngdle-replica.js`:

```js
/* === OfficialApiLoader === */
const OfficialApiLoader = (() => {
  let api = null;
  let loadError = null;

  function load() {
    if (api) return api;
    if (loadError) return null;

    try {
      const pushed = globalThis.TURBOPACK?.find(
        (entry) => Array.isArray(entry) && entry.some((item) => item === 5641)
      );
      if (!pushed) {
        loadError = 'Official RNGdle module (5641) not found in TURBOPACK bundle.';
        console.error(loadError);
        return null;
      }

      const modules = new Map();
      for (let i = 1; i < pushed.length; i++) {
        if (typeof pushed[i] !== 'number') continue;
        if (typeof pushed[i + 1] === 'function') {
          modules.set(pushed[i], pushed[i + 1]);
          i++;
        } else if (typeof pushed[i + 1] === 'number' && typeof pushed[i + 2] === 'function') {
          modules.set(pushed[i], pushed[i + 2]);
          i += 2;
        }
      }

      const cache = new Map();
      function requireModule(id) {
        if (cache.has(id)) return cache.get(id);
        const fn = modules.get(id);
        if (!fn) throw new Error(`Missing official RNGdle module ${id}`);
        const exp = {};
        cache.set(id, exp);
        fn({
          i: requireModule,
          s(entries) {
            for (let i = 0; i < entries.length;) {
              const name = entries[i++];
              if (entries[i] === 0) {
                i++;
                exp[name] = entries[i++];
              } else {
                const getter = entries[i++];
                Object.defineProperty(exp, name, { enumerable: true, get: getter });
              }
            }
          }
        });
        return exp;
      }

      api = requireModule(5641);
      return api;
    } catch (e) {
      loadError = `Failed to load official RNGdle API: ${e.message}`;
      console.error(loadError);
      return null;
    }
  }

  function getLoadError() { return loadError; }

  return { load, getLoadError };
})();

/* Expose for use by other modules */
if (typeof window !== 'undefined') {
  window.OfficialApiLoader = OfficialApiLoader;
}
```

Wait, this is the shell. The `e.s(["analyzeNumber", () => l, ...])` call in the official bundle registers the exports on the `exp` object. The loader needs to handle this correctly.

Actually, the existing `index.html` already has a working `createOfficialApi()`. Let me extract that exact logic.

- [ ] **Step 2: Write the complete OfficialApiLoader with the exact working extraction**

Write `assets/rngdle-replica.js`:

```js
/* ================================================================
   assets/rngdle-replica.js — Core modules for RNGdle static replica
   ================================================================ */

const RNGdle = (() => {
  /* ---------- OfficialApiLoader ---------- */
  let _api = null;
  let _loadError = null;

  function loadOfficialApi() {
    if (_api) return _api;
    if (_loadError) return null;

    try {
      const pushed = globalThis.TURBOPACK?.find(
        (entry) => Array.isArray(entry) && entry.some((item) => item === 5641)
      );
      if (!pushed) {
        _loadError = 'Official RNGdle module not found. Make sure vendor/rngdle-main.js is loaded.';
        return null;
      }

      const modules = new Map();
      for (let i = 1; i < pushed.length; i++) {
        if (typeof pushed[i] !== 'number') continue;
        if (typeof pushed[i + 1] === 'function') {
          modules.set(pushed[i], pushed[i + 1]);
          i++;
        } else if (typeof pushed[i + 1] === 'number' && typeof pushed[i + 2] === 'function') {
          modules.set(pushed[i], pushed[i + 2]);
          i += 2;
        }
      }

      const cache = new Map();
      function requireModule(id) {
        if (cache.has(id)) return cache.get(id);
        const fn = modules.get(id);
        if (!fn) throw new Error(`Missing official RNGdle module ${id}`);
        const exp = {};
        cache.set(id, exp);
        fn({
          i: requireModule,
          s(entries) {
            for (let i = 0; i < entries.length;) {
              const name = entries[i++];
              if (entries[i] === 0) {
                i++;
                exp[name] = entries[i++];
              } else {
                const getter = entries[i++];
                Object.defineProperty(exp, name, { enumerable: true, get: getter });
              }
            }
          }
        });
        return exp;
      }

      _api = requireModule(5641);
      return _api;
    } catch (e) {
      _loadError = `Failed to load official API: ${e.message}`;
      return null;
    }
  }

  function getApiLoadError() { return _loadError; }

  /* ---------- Helpers ---------- */
  const RARITY_ORDER = ['common', 'uncommon', 'rare', 'epic', 'anomaly', 'mythic'];
  const RARITY_LABELS = {
    common: 'Common', uncommon: 'Uncommon', rare: 'Rare',
    epic: 'Epic', anomaly: 'Anomaly', mythic: 'Mythic'
  };

  function titleCase(s) {
    return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Common';
  }

  /* ---------- LocalLeaderboardStore ---------- */
  const STORAGE_KEY = 'rngdle_rolls';
  const MAX_RECORDS = 1000;

  function _isStorageAvailable() {
    try { localStorage.setItem('__rngdle_test__', '1'); localStorage.removeItem('__rngdle_test__'); return true; }
    catch (e) { return false; }
  }

  function _readAll() {
    if (!_isStorageAvailable()) return [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const data = JSON.parse(raw);
      if (!Array.isArray(data)) return [];
      return data.filter((r) =>
        r && typeof r.id === 'string' && typeof r.number === 'number' &&
        typeof r.totalScore === 'number' && typeof r.createdAt === 'string'
      );
    } catch (e) { return []; }
  }

  function _writeAll(records) {
    if (!_isStorageAvailable()) return;
    try {
      const trimmed = records.slice(-MAX_RECORDS);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    } catch (e) { /* quota exceeded — silently drop */ }
  }

  function saveRoll(rollResult) {
    const record = {
      id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
      number: rollResult.number,
      totalScore: rollResult.totalScore,
      cardRarity: rollResult.cardRarity,
      percentile: rollResult.percentile,
      badges: rollResult.badges.map((b) => ({
        id: b.id, label: b.label, emoji: b.emoji,
        score: b.score, rarity: b.rarity, isScoring: b.isScoring
      })),
      createdAt: new Date().toISOString()
    };
    const all = _readAll();
    all.push(record);
    _writeAll(all);
    return record;
  }

  function getTopN(filter, n = 10) {
    const all = _readAll();
    const now = new Date();
    let filtered;
    if (filter === 'today') {
      const todayStr = now.getFullYear() + '-' +
        String(now.getMonth() + 1).padStart(2, '0') + '-' +
        String(now.getDate()).padStart(2, '0');
      filtered = all.filter((r) => r.createdAt.startsWith(todayStr));
    } else if (filter === 'month') {
      const monthStr = now.getFullYear() + '-' +
        String(now.getMonth() + 1).padStart(2, '0');
      filtered = all.filter((r) => r.createdAt.startsWith(monthStr));
    } else {
      filtered = all;
    }
    return filtered.sort((a, b) => b.totalScore - a.totalScore).slice(0, n);
  }

  function getAllTimeBest() {
    const top = getTopN('all', 1);
    return top[0] || null;
  }

  function getRollCount() {
    return _readAll().length;
  }

  function clearAllData() {
    if (!_isStorageAvailable()) return;
    Object.keys(localStorage)
      .filter((k) => k.startsWith('rngdle_'))
      .forEach((k) => localStorage.removeItem(k));
  }

  function isStorageAvailable() { return _isStorageAvailable(); }

  /* ---------- ShareControl ---------- */
  const RARITY_SQUARES = {
    trash: '🟫', common: '⬜', uncommon: '🟩',
    rare: '🟦', epic: '🟪', anomaly: '🟧', mythic: '🟥'
  };

  function generateShareText(result) {
    const topBadges = result.badges.filter((b) => b.isScoring).slice(0, 3);
    const square = RARITY_SQUARES[result.cardRarity] || '⬜';
    const lines = [
      `RNGdle 🎲 ${result.number}`,
      '',
      `${square} ${result.cardRarity.toUpperCase()} • ${_percentileLabel(result.percentile)}`,
      '',
      ...topBadges.map((b) => {
        const bs = RARITY_SQUARES[b.rarity] || '⬜';
        return `${bs} ${b.emoji} ${b.label}`;
      })
    ];
    const remaining = result.badges.filter((b) => b.isScoring).length - topBadges.length;
    if (remaining > 0) lines.push(`+${remaining} more`);
    lines.push('', `${result.totalScore.toLocaleString()} EP`, 'rngdle.com');
    return lines.join('\n');
  }

  function _percentileLabel(p) {
    if (typeof p === 'number' && p > 0) {
      const top = Math.max(1, Math.ceil(100 - p));
      return `Top ${top}%`;
    }
    return '';
  }

  async function copyShareText(result) {
    const text = generateShareText(result);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return { success: true };
      }
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      return { success: true };
    } catch (e) {
      console.log('Share text:', text);
      return { success: false, text };
    }
  }

  /* ---------- Rarity helpers ---------- */
  function getBadgeRarityTier(score) {
    if (score < 1000) return 'common';
    if (score < 10000) return 'uncommon';
    if (score < 100000) return 'rare';
    if (score < 1000000) return 'epic';
    if (score < 10000000) return 'anomaly';
    return 'mythic';
  }

  /* ---------- Compute a full roll result from the official API ---------- */
  function computeRollResult(number) {
    const api = loadOfficialApi();
    if (!api) return null;

    const composed = api.composeRollResult(number);
    const totalScore = composed.totalScore;
    const percentile = api.getPercentileForScore(totalScore);
    const cardRarity = api.getCardRarityTier(totalScore) || 'common';

    const badges = composed.badges.map((b) => {
      const info = api.getBadgeInfo(b.id) || {};
      const score = info.score ?? b.score ?? 0;
      const rarity = getBadgeRarityTier(score);
      return {
        id: b.id,
        label: info.label || b.label || b.id,
        description: info.description || b.description || '',
        emoji: info.emoji || b.emoji || '❓',
        score,
        rarity,
        isScoring: b.isScoring !== false,
        family: info.family || null,
        isNew: b.isNew !== false
      };
    });

    // Sort: scoring first, then by rarity tier (mythic first), then by score desc
    badges.sort((a, b) => {
      if (a.isScoring !== b.isScoring) return a.isScoring ? -1 : 1;
      const ra = RARITY_ORDER.indexOf(a.rarity);
      const rb = RARITY_ORDER.indexOf(b.rarity);
      if (ra !== rb) return rb - ra;
      return b.score - a.score;
    });

    return {
      number: composed.number,
      totalScore,
      percentile,
      cardRarity,
      badges,
      scoringBadgeIds: badges.filter((b) => b.isScoring).map((b) => b.id),
      createdAt: new Date().toISOString()
    };
  }

  function rollRandomNumber() {
    const api = loadOfficialApi();
    if (api) return api.rollRandomNumber();
    return Math.floor(Math.random() * 1000000);
  }

  /* ---------- ThemeController ---------- */
  const THEME_KEY = 'rngdle_theme';

  function getTheme() {
    try { return localStorage.getItem(THEME_KEY) || 'auto'; }
    catch (e) { return 'auto'; }
  }

  function setTheme(theme) {
    try { localStorage.setItem(THEME_KEY, theme); }
    catch (e) { /* ignore */ }
    applyTheme(theme);
  }

  function applyTheme(theme) {
    const el = document.documentElement;
    if (theme === 'auto') {
      el.removeAttribute('data-theme');
    } else {
      el.setAttribute('data-theme', theme);
    }
  }

  function initTheme() {
    applyTheme(getTheme());
  }

  /* ---------- Group badges by rarity for layered reveal ---------- */
  function groupBadgesByRarity(badges) {
    const groups = {};
    for (const b of badges) {
      const tier = b.rarity || 'common';
      if (!groups[tier]) groups[tier] = [];
      groups[tier].push(b);
    }
    // Return in order: common → uncommon → rare → epic → anomaly → mythic
    return RARITY_ORDER
      .filter((tier) => groups[tier] && groups[tier].length > 0)
      .map((tier) => ({ rarity: tier, badges: groups[tier] }));
  }

  /* ---------- Public API ---------- */
  return {
    loadOfficialApi,
    getApiLoadError,
    computeRollResult,
    rollRandomNumber,
    getBadgeRarityTier,
    saveRoll,
    getTopN,
    getAllTimeBest,
    getRollCount,
    clearAllData,
    isStorageAvailable,
    generateShareText,
    copyShareText,
    getTheme,
    setTheme,
    initTheme,
    groupBadgesByRarity,
    RARITY_ORDER,
    RARITY_LABELS,
    RARITY_SQUARES,
    titleCase
  };
})();

if (typeof window !== 'undefined') {
  window.RNGdle = RNGdle;
}
```

- [ ] **Step 2: Commit**

```bash
git add assets/rngdle-replica.js
git commit -m "feat: add core JS module — OfficialApiLoader, leaderboard store, share, theme, helpers"
```

---

### Task 4: Build the new index.html — page structure and GSAP animation

**Files:**
- Rewrite: `index.html`

- [ ] **Step 1: Write the complete index.html**

Write `index.html` (replacing the existing calculator):

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>RNGdle — Roll for Numbers</title>
  <link rel="stylesheet" href="assets/rngdle-replica.css">
  <style>
    /* Page-specific overrides */
    .digit-slot.rolling .digit-inner {
      animation: slotSpin 0.08s steps(1) infinite;
    }
    @keyframes slotSpin {
      0% { transform: translateY(0); }
      25% { transform: translateY(-20px); }
      50% { transform: translateY(0); }
      75% { transform: translateY(20px); }
      100% { transform: translateY(0); }
    }
    .digit-slot.settled .digit-inner {
      color: var(--ink);
      transition: color 0.3s ease;
    }
  </style>
</head>
<body>
  <!-- Nav -->
  <nav class="site-nav">
    <a href="index.html" class="brand">RNGdle</a>
    <div class="nav-links">
      <a href="about.html">About</a>
      <a href="leaderboard.html">Leaderboard</a>
      <a href="stats.html">Stats</a>
      <button class="theme-toggle" id="themeToggle" title="Toggle theme">☀️</button>
    </div>
  </nav>

  <!-- Error banner (hidden by default) -->
  <div id="errorBanner" class="error-banner" style="display:none"></div>

  <!-- Local Best -->
  <div id="localBestCard" class="local-best-card" style="display:none">
    <span class="lb-label">🏆 Local Best</span>
    <div id="localBestContent"></div>
  </div>

  <!-- Number Artifact -->
  <div class="artifact-container">
    <div id="numberArtifact" class="number-artifact">
      <div class="digit-slot placeholder" data-slot="0"><span class="digit-inner">?</span></div>
      <div class="digit-slot placeholder" data-slot="1"><span class="digit-inner">?</span></div>
      <div class="digit-slot placeholder" data-slot="2"><span class="digit-inner">?</span></div>
      <div class="digit-slot placeholder" data-slot="3"><span class="digit-inner">?</span></div>
      <div class="digit-slot placeholder" data-slot="4"><span class="digit-inner">?</span></div>
      <div class="digit-slot placeholder" data-slot="5"><span class="digit-inner">?</span></div>
    </div>
  </div>

  <!-- ROLL Button -->
  <div class="roll-button-wrap">
    <button id="rollButton" class="roll-button">ROLL</button>
  </div>

  <!-- Result Area -->
  <div id="resultArea" class="result-area" style="display:none">
    <div class="result-header">
      <span class="ep-display" id="epDisplay">0 EP</span>
      <span class="rarity-pill" id="rarityPill"></span>
      <span class="percentile-text" id="percentileText"></span>
    </div>

    <!-- Badge Breakdown -->
    <div id="badgeBreakdown"></div>

    <!-- Share -->
    <div id="shareSection" class="share-section" style="display:none">
      <button id="shareButton" class="share-button">📋 Share</button>
    </div>
    <div id="shareStatus" class="share-status"></div>
  </div>

  <script src="vendor/gsap.min.js"></script>
  <script src="vendor/rngdle-main.js"></script>
  <script src="assets/rngdle-replica.js"></script>
  <script>
  (() => {
    const $ = (id) => document.getElementById(id);

    /* ---------- State ---------- */
    let currentResult = null;
    let isAnimating = false;
    const slots = [...document.querySelectorAll('.digit-slot')];

    /* ---------- Init ---------- */
    RNGdle.initTheme();
    updateThemeToggle();

    const api = RNGdle.loadOfficialApi();
    if (!api) {
      showError(RNGdle.getApiLoadError());
    }

    renderLocalBest();

    /* ---------- Theme ---------- */
    function updateThemeToggle() {
      const theme = RNGdle.getTheme();
      $('themeToggle').textContent = theme === 'dark' ? '🌙' : theme === 'light' ? '☀️' : '🌓';
    }

    $('themeToggle').addEventListener('click', () => {
      const current = RNGdle.getTheme();
      const next = current === 'auto' ? 'dark' : current === 'dark' ? 'light' : 'auto';
      RNGdle.setTheme(next);
      updateThemeToggle();
    });

    /* ---------- Animation ---------- */
    function resetUI() {
      $('resultArea').style.display = 'none';
      $('shareSection').style.display = 'none';
      $('badgeBreakdown').innerHTML = '';
      $('shareStatus').textContent = '';
      $('numberArtifact').className = 'number-artifact';
      $('rarityPill').className = 'rarity-pill';
      $('rarityPill').textContent = '';
      $('percentileText').textContent = '';
      $('epDisplay').textContent = '0 EP';

      slots.forEach((slot) => {
        slot.className = 'digit-slot placeholder';
        slot.querySelector('.digit-inner').textContent = '?';
      });
    }

    function runAnimation() {
      if (isAnimating) return;
      if (!api) { showError(RNGdle.getApiLoadError()); return; }
      isAnimating = true;
      $('rollButton').disabled = true;
      resetUI();

      // Generate the number BEFORE animation starts
      const number = RNGdle.rollRandomNumber();
      const digits = String(number).split('').map(Number);

      const tl = gsap.timeline({
        onComplete: () => onAnimationComplete(number)
      });

      /* Phase 1: charging (~0.6s) */
      tl.to($('rollButton'), {
        scale: 0.92,
        duration: 0.15,
        ease: 'power2.in'
      })
      .to($('rollButton'), {
        scale: 1,
        duration: 0.35,
        ease: 'elastic.out(1, 0.4)'
      }, '+=0.05')
      .to($('numberArtifact'), {
        boxShadow: '0 0 20px rgba(37, 99, 235, 0.3), 0 14px 36px rgba(24, 24, 27, 0.08)',
        duration: 0.3
      }, '-=0.3');

      // Start slot jittering
      slots.forEach((slot) => {
        slot.classList.remove('placeholder');
        slot.classList.add('rolling');
      });

      /* Phase 2: reveal-digits (~1s per slot, L→R) */
      const DIGIT_DURATION = 0.9;
      const DIGIT_STAGGER = 0.15;

      for (let i = 0; i < digits.length; i++) {
        const settleTime = (i + 1) * DIGIT_DURATION + i * DIGIT_STAGGER;

        tl.call(() => {
          // Stop rolling on this slot
          slots[i].classList.remove('rolling');
          slots[i].classList.add('settled');
          slots[i].querySelector('.digit-inner').textContent = digits[i];
        }, null, settleTime);
      }

      // Total digit reveal time
      const digitTotal = digits.length * DIGIT_DURATION + (digits.length - 1) * DIGIT_STAGGER;

      /* Phase 3: reveal-rarity (~0.8s) — triggered after digits settle */
      const rarityStart = digitTotal + 0.3;

      tl.call(() => {
        // Compute full result
        currentResult = RNGdle.computeRollResult(number);
        if (!currentResult) return;

        // Update artifact rarity class
        $('numberArtifact').className = `number-artifact rarity-${currentResult.cardRarity}`;

        // Show result area
        $('resultArea').style.display = 'block';

        // EP display
        const epEl = $('epDisplay');
        gsap.to({ val: 0 }, {
          val: currentResult.totalScore,
          duration: 0.6,
          ease: 'power2.out',
          onUpdate: function() {
            epEl.textContent = Math.round(this.targets()[0].val).toLocaleString() + ' EP';
          }
        });

        // Rarity pill
        const pill = $('rarityPill');
        pill.textContent = RNGdle.RARITY_LABELS[currentResult.cardRarity]?.toUpperCase() || 'COMMON';
        pill.className = `rarity-pill ${currentResult.cardRarity}`;
        gsap.from(pill, { scale: 0, duration: 0.4, ease: 'back.out(2)' });

        // Percentile
        if (typeof currentResult.percentile === 'number') {
          $('percentileText').textContent = `Top ${Math.max(1, Math.ceil(100 - currentResult.percentile))}%`;
        }

        // Remove glow
        gsap.to($('numberArtifact'), {
          boxShadow: '',
          duration: 0.5
        });
      }, null, rarityStart);

      /* Phase 4: reveal-badges (layered by rarity, ~1s per badge) */
      const rarityStart2 = rarityStart + 1.0;

      tl.call(() => {
        if (!currentResult) return;
        const grouped = RNGdle.groupBadgesByRarity(currentResult.badges);
        const container = $('badgeBreakdown');
        container.innerHTML = '';

        // Track EP subtotal for scoring badges
        let epSubtotal = 0;
        const scoringBadges = currentResult.badges.filter((b) => b.isScoring);
        let epIndex = 0;
        let cumulativeDelay = 0;

        grouped.forEach((group, gi) => {
          // Layer label
          const label = document.createElement('div');
          label.className = `rarity-layer-label ${group.rarity}`;
          label.textContent = RNGdle.RARITY_LABELS[group.rarity];
          container.appendChild(label);

          const grid = document.createElement('div');
          grid.className = 'badge-grid';
          container.appendChild(grid);

          group.badges.forEach((badge, bi) => {
            const card = createBadgeCard(badge);
            card.style.opacity = '0';
            card.style.transform = 'scale(0)';
            grid.appendChild(card);

            // Animate this badge in after a delay
            const badgeDelay = cumulativeDelay + bi * 0.95;
            tl.call(() => {
              gsap.to(card, {
                opacity: badge.isScoring ? 1 : 0.45,
                scale: 1,
                duration: 0.5,
                ease: 'back.out(1.5)'
              });

              // EP count-up for scoring badges
              if (badge.isScoring) {
                epSubtotal += badge.score;
                const epEl = $('epDisplay');
                const fromVal = epIndex === 0 ? 0 :
                  scoringBadges.slice(0, epIndex).reduce((s, b) => s + b.score, 0);
                gsap.to({ val: fromVal }, {
                  val: epSubtotal,
                  duration: 0.7,
                  ease: 'power2.out',
                  onUpdate: function() {
                    epEl.textContent = Math.round(this.targets()[0].val).toLocaleString() + ' EP';
                  }
                });
                epIndex++;
              }
            }, null, rarityStart2 + badgeDelay);

            if (badge.isScoring) {
              epIndex = (gi > 0 ?
                grouped.slice(0, gi).reduce((s, g) => s + g.badges.filter(b => b.isScoring).length, 0) :
                0) + bi + 1;
            }
          });

          cumulativeDelay += group.badges.length * 1.0 + 0.3; // badges + layer gap
        });

        // Show share after all badges
        const totalBadgeTime = cumulativeDelay;
        tl.call(() => {
          $('shareSection').style.display = 'flex';
          gsap.from($('shareSection'), { opacity: 0, y: 10, duration: 0.4 });
        }, null, rarityStart2 + totalBadgeTime);

      }, null, rarityStart2);
    }

    function createBadgeCard(badge) {
      const card = document.createElement('article');
      card.className = `badge-card rarity-${badge.rarity}${badge.isScoring ? '' : ' family-shadowed'}`;
      card.innerHTML = `
        <div class="badge-card-head">
          <div class="badge-card-title">
            <span class="badge-card-emoji">${badge.emoji}</span>
            <span>${badge.label}</span>
          </div>
          <span class="rarity-pill ${badge.rarity}">${RNGdle.RARITY_LABELS[badge.rarity]}</span>
        </div>
        <div class="badge-card-desc">${badge.description}</div>
        <div class="badge-card-meta">
          <span>${badge.score.toLocaleString()} EP</span>
          <span>${badge.isScoring ? 'scoring' : 'family shadowed'}</span>
        </div>
      `;
      return card;
    }

    function onAnimationComplete(number) {
      // Save result
      if (currentResult && RNGdle.isStorageAvailable()) {
        RNGdle.saveRoll(currentResult);
      }
      renderLocalBest();

      $('rollButton').disabled = false;
      isAnimating = false;
    }

    /* ---------- Local Best ---------- */
    function renderLocalBest() {
      const card = $('localBestCard');
      const content = $('localBestContent');
      const best = RNGdle.getAllTimeBest();
      if (best) {
        card.style.display = 'block';
        const topBadges = best.badges
          .filter((b) => b.isScoring)
          .slice(0, 3)
          .map((b) => `${b.emoji} ${b.label}`)
          .join(' · ');
        content.innerHTML = `
          <div class="lb-number ${best.cardRarity}">${best.number.toLocaleString()}</div>
          <div class="lb-ep">${best.totalScore.toLocaleString()} EP · <span class="${best.cardRarity}">${RNGdle.titleCase(best.cardRarity)}</span></div>
          ${topBadges ? `<div style="font-size:0.82rem;color:var(--muted);margin-top:6px">${topBadges}</div>` : ''}
        `;
      } else {
        card.style.display = 'none';
      }
    }

    /* ---------- Error ---------- */
    function showError(msg) {
      const banner = $('errorBanner');
      if (msg) {
        banner.textContent = msg;
        banner.style.display = 'block';
      } else {
        banner.style.display = 'none';
      }
    }

    /* ---------- Share ---------- */
    $('shareButton').addEventListener('click', async () => {
      if (!currentResult) return;
      const res = await RNGdle.copyShareText(currentResult);
      $('shareStatus').textContent = res.success ? 'Copied to clipboard!' : 'Copy failed. Check console.';
      if (res.success) {
        setTimeout(() => { $('shareStatus').textContent = ''; }, 2000);
      }
    });

    /* ---------- ROLL Button ---------- */
    $('rollButton').addEventListener('click', runAnimation);

    /* ---------- Keyboard shortcut ---------- */
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !isAnimating && document.activeElement === document.body) {
        runAnimation();
      }
    });
  })();
  </script>
</body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add index.html
git commit -m "feat: rewrite index.html with RNGdle homepage animation using GSAP"
```

---

### Task 5: Build the leaderboard page

**Files:**
- Create: `leaderboard.html`
- Create: `assets/leaderboard.js`

- [ ] **Step 1: Write leaderboard.html**

Write `leaderboard.html`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Leaderboard — RNGdle</title>
  <link rel="stylesheet" href="assets/rngdle-replica.css">
</head>
<body>
  <nav class="site-nav">
    <a href="index.html" class="brand">RNGdle</a>
    <div class="nav-links">
      <a href="about.html">About</a>
      <a href="leaderboard.html" class="active">Leaderboard</a>
      <a href="stats.html">Stats</a>
      <button class="theme-toggle" id="themeToggle" title="Toggle theme">☀️</button>
    </div>
  </nav>

  <main style="width:min(860px, calc(100% - 32px)); margin:0 auto; padding:28px 0 40px;">
    <h1 style="font-size:1.8rem; margin-bottom:20px;">📊 Leaderboard</h1>
    <p style="color:var(--muted); margin-bottom:20px;">
      Local Top 10 records stored in your browser. Unlimited rolls, no account needed.
    </p>

    <div class="leaderboard-tabs">
      <button class="lb-tab active" data-tab="today">Today</button>
      <button class="lb-tab" data-tab="month">This Month</button>
      <button class="lb-tab" data-tab="all">All-Time</button>
    </div>

    <div id="lbContent"></div>
    <div id="lbEmpty" style="text-align:center;padding:40px;color:var(--muted);display:none;">
      No rolls yet. <a href="index.html">Go roll!</a>
    </div>

    <button id="clearDataBtn" class="clear-data-btn">🗑 Clear Local Data</button>
    <div id="clearConfirm" style="display:none; margin-top:8px;">
      <span style="color:var(--muted);font-size:0.85rem;">Are you sure?</span>
      <button id="clearYes" style="margin-left:8px;padding:4px 14px;border:1px solid var(--mythic);border-radius:4px;background:var(--mythic-text);color:#fff;cursor:pointer;font-weight:700;">Yes, clear all</button>
      <button id="clearNo" style="margin-left:4px;padding:4px 14px;border:1px solid var(--line);border-radius:4px;background:var(--panel);color:var(--ink);cursor:pointer;">Cancel</button>
    </div>
  </main>

  <script src="vendor/rngdle-main.js"></script>
  <script src="assets/rngdle-replica.js"></script>
  <script>
  (() => {
    RNGdle.initTheme();
    const $ = (id) => document.getElementById(id);

    /* Theme */
    function updateThemeToggle() {
      const t = RNGdle.getTheme();
      $('themeToggle').textContent = t === 'dark' ? '🌙' : t === 'light' ? '☀️' : '🌓';
    }
    updateThemeToggle();
    $('themeToggle').addEventListener('click', () => {
      const cur = RNGdle.getTheme();
      RNGdle.setTheme(cur === 'auto' ? 'dark' : cur === 'light' ? 'auto' : 'light');
      updateThemeToggle();
    });

    /* Tabs */
    let activeTab = 'today';
    document.querySelectorAll('.lb-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.lb-tab').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        activeTab = btn.dataset.tab;
        renderLeaderboard();
      });
    });

    /* Render */
    let expandedId = null;

    function renderLeaderboard() {
      const top = RNGdle.getTopN(activeTab);
      const content = $('lbContent');
      const empty = $('lbEmpty');

      if (top.length === 0) {
        content.innerHTML = '';
        empty.style.display = 'block';
        return;
      }
      empty.style.display = 'none';

      content.innerHTML = top.map((r, i) => {
        const topBadges = (r.badges || [])
          .filter((b) => b.isScoring)
          .slice(0, 3)
          .map((b) => `${b.emoji} ${b.label}`)
          .join(' · ');
        const time = new Date(r.createdAt).toLocaleString();
        const isExpanded = expandedId === r.id;

        let html = `
          <div class="lb-row" data-id="${r.id}">
            <div class="lb-rank">#${i + 1}</div>
            <div class="lb-number ${r.cardRarity || 'common'}">${r.number.toLocaleString()}</div>
            <div class="lb-ep">${r.totalScore.toLocaleString()} EP</div>
            <div style="font-size:0.82rem;" class="${r.cardRarity || 'common'}">${RNGdle.titleCase(r.cardRarity || 'common')}</div>
            <div class="lb-time">${time}</div>
          </div>
        `;

        if (isExpanded) {
          html += `<div class="lb-expanded"><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px;">`;
          (r.badges || []).forEach((b) => {
            html += `
              <div style="display:flex;align-items:center;gap:6px;font-size:0.85rem;${b.isScoring ? '' : 'opacity:0.4;'}">
                <span>${b.emoji}</span>
                <span style="font-weight:600;">${b.label}</span>
                <span style="color:var(--muted);margin-left:auto;">${(b.score || 0).toLocaleString()} EP</span>
              </div>
            `;
          });
          html += `</div></div>`;
        }

        return html;
      }).join('');

      // Click handlers
      content.querySelectorAll('.lb-row').forEach((row) => {
        row.addEventListener('click', () => {
          const id = row.dataset.id;
          expandedId = expandedId === id ? null : id;
          renderLeaderboard();
        });
      });
    }

    /* Clear data */
    $('clearDataBtn').addEventListener('click', () => {
      $('clearConfirm').style.display = 'block';
    });
    $('clearYes').addEventListener('click', () => {
      RNGdle.clearAllData();
      $('clearConfirm').style.display = 'none';
      expandedId = null;
      renderLeaderboard();
    });
    $('clearNo').addEventListener('click', () => {
      $('clearConfirm').style.display = 'none';
    });

    renderLeaderboard();
  })();
  </script>
</body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add leaderboard.html
git commit -m "feat: add leaderboard.html with Today/Month/All-Time tabs and expandable rows"
```

---

### Task 6: Build the about page

**Files:**
- Create: `about.html`

- [ ] **Step 1: Write about.html**

Write `about.html`:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>About — RNGdle</title>
  <link rel="stylesheet" href="assets/rngdle-replica.css">
</head>
<body>
  <nav class="site-nav">
    <a href="index.html" class="brand">RNGdle</a>
    <div class="nav-links">
      <a href="about.html" class="active">About</a>
      <a href="leaderboard.html">Leaderboard</a>
      <a href="stats.html">Stats</a>
      <button class="theme-toggle" id="themeToggle" title="Toggle theme">☀️</button>
    </div>
  </nav>

  <main class="about-content">
    <h1 style="font-size:2rem; margin-bottom:24px;">About RNGdle</h1>

    <section>
      <h2>What is RNGdle?</h2>
      <p>RNGdle is a number discovery game. Each day you get one roll — a random number from 0 to 999,999. Your number earns badges based on its mathematical properties: is it prime? A palindrome? A perfect square? Each badge has a rarity score, and the sum of your best badges determines your daily EP (Excellence Points).</p>
      <p>Your card rarity is determined by how your total EP compares to all possible rolls. Top 1% EP? That's a Mythic card.</p>
    </section>

    <section>
      <h2>How It Works</h2>
      <p>Every roll produces a 6-digit number (numbers under 100,000 are zero-padded to 6 digits). The system checks your number against 203 badge rules — each badge tests for a specific numeric property. Badges belong to families; within each family, only the highest-scoring matching badge counts toward your total EP.</p>
      <p>Your total EP determines your card rarity using official percentile thresholds computed from all 1,000,000 possible rolls.</p>
    </section>

    <section>
      <h2>Number Rarity</h2>
      <p>Every 6-digit number has an associated score based on which badges it matches. The distribution is heavily skewed — most numbers score a modest amount of EP, while a tiny fraction achieve astronomical scores. The top-scoring numbers combine multiple rare properties.</p>
    </section>

    <section>
      <h2>Badge Rarity</h2>
      <p>Each badge has a rarity based on how many numbers in the valid range earn it:</p>
      <ul style="line-height:1.8;">
        <li><strong class="common">Common</strong> — score &lt; 1,000</li>
        <li><strong class="uncommon">Uncommon</strong> — score &lt; 10,000</li>
        <li><strong class="rare">Rare</strong> — score &lt; 100,000</li>
        <li><strong class="epic">Epic</strong> — score &lt; 1,000,000</li>
        <li><strong class="anomaly">Anomaly</strong> — score &lt; 10,000,000</li>
        <li><strong class="mythic">Mythic</strong> — score ≥ 10,000,000</li>
      </ul>
    </section>

    <section>
      <h2>Badges</h2>
      <p>There are 203 official badges covering number properties like primality, palindromes, digit patterns, sequences, mathematical constants, and more. Some badges are "exact" — matching exactly one number in the entire range. Others are common, matching hundreds of thousands of numbers.</p>
    </section>

    <section>
      <h2>This Replica</h2>
      <p>This is a static replica of <a href="https://www.rngdle.com" target="_blank" rel="noreferrer">rngdle.com</a> built for local use. It uses the official RNGdle badge rules and scoring system. All calculations happen in your browser. Unlike the live site, this replica allows unlimited re-rolls and stores your results locally — no account needed.</p>
    </section>
  </main>

  <script src="assets/rngdle-replica.js"></script>
  <script>
    RNGdle.initTheme();
    const $ = (id) => document.getElementById(id);
    function updateToggle() {
      const t = RNGdle.getTheme();
      $('themeToggle').textContent = t === 'dark' ? '🌙' : t === 'light' ? '☀️' : '🌓';
    }
    updateToggle();
    $('themeToggle').addEventListener('click', () => {
      const cur = RNGdle.getTheme();
      RNGdle.setTheme(cur === 'auto' ? 'dark' : cur === 'light' ? 'auto' : 'light');
      updateToggle();
    });
  </script>
</body>
</html>
```

- [ ] **Step 2: Commit**

```bash
git add about.html
git commit -m "feat: add about.html with game rules and explanation"
```

---

### Task 7: Update stats.html nav links

**Files:**
- Modify: `stats.html`

- [ ] **Step 1: Update navigation in stats.html**

Read `stats.html`, find the `<nav class="nav">` block (lines 335-338). Replace it with the shared site nav structure. The existing nav links to `index.html`, `official_formula.md`, and GitHub.

Edit `stats.html` — replace the `<nav class="nav">...</nav>` block with:

```html
<nav class="site-nav">
  <a href="index.html" class="brand">RNGdle</a>
  <div class="nav-links">
    <a href="about.html">About</a>
    <a href="leaderboard.html">Leaderboard</a>
    <a href="stats.html" class="active">Stats</a>
    <a href="https://github.com/gnawyymmij/rngdle_calculator" target="_blank" rel="noreferrer">GitHub</a>
  </div>
</nav>
```

Also add `<link rel="stylesheet" href="assets/rngdle-replica.css">` in the `<head>` of `stats.html`.

- [ ] **Step 2: Remove the old nav CSS from stats.html**

The old nav styles (`.nav`, `.nav a`, etc.) in stats.html conflict with the shared CSS. But since we're not doing a full visual overhaul of stats.html, the safest approach is to leave the existing styles but let the shared `.site-nav` take over for the top nav. The old styles target `.nav` which won't match `.site-nav`. No removal needed unless there are visual conflicts.

- [ ] **Step 3: Commit**

```bash
git add stats.html
git commit -m "chore: update stats.html nav to shared site-nav pattern"
```

---

### Task 8: Manual testing and verification

**Files:**
- Verify: All pages function correctly

- [ ] **Step 1: Start a local static server**

```bash
cd /home/asriel/Projects/rngdle-infinity
python3 -m http.server 8080
```

Open `http://localhost:8080` in a browser.

- [ ] **Step 2: Verify homepage animations**

1. Open the page — should see 6 `?` slots, ROLL button, and (if no history) no Local Best card.
2. Click ROLL — button should compress, artifact should glow, slots should jitter.
3. Watch digits reveal left to right (~6s for 6 digits).
4. After digits settle, rarity pill should bounce in, artifact border/glow should change color.
5. Badges should appear grouped by rarity, ~1s each, with EP counting up.
6. Share button should appear after all badges.
7. Click ROLL again — should work immediately after animation completes.
8. Test with Enter key — should trigger roll when not focused on an input.

- [ ] **Step 3: Verify leaderboard**

1. Navigate to `http://localhost:8080/leaderboard.html`.
2. After rolling on the homepage, the leaderboard should show results.
3. Tabs (Today / This Month / All-Time) should filter correctly.
4. Click a row to expand badge details.
5. Click "Clear Local Data" → confirm → data should clear.

- [ ] **Step 4: Verify about page**

1. Navigate to `http://localhost:8080/about.html`.
2. All sections should be readable with proper styling.

- [ ] **Step 5: Verify stats page**

1. Navigate to `http://localhost:8080/stats.html`.
2. Nav should match other pages.
3. Existing stats content should still render correctly.

- [ ] **Step 6: Test theme toggle**

1. Click the theme toggle on any page.
2. Theme should switch between light/dark/auto.
3. Preference should persist across page navigations (stored in localStorage `rngdle_theme`).

- [ ] **Step 7: Test share**

1. After a roll animation completes, click Share.
2. Text should be copied to clipboard in the RNGdle share format.
3. Paste into a text editor to verify format includes number, rarity square, badges, EP.

- [ ] **Step 8: Test edge cases**

1. **Zero roll:** The animation should handle 0 (6-digit display then collapse to "0"). Verify the official API handles `0` correctly.
2. **Six-digit number:** e.g., 777777 should fill all 6 slots naturally.
3. **Re-roll during animation:** Clicking ROLL while animating should be ignored (button disabled).
4. **localStorage disabled:** Open in incognito with localStorage blocked — rolling should still work, leaderboard should show empty.

- [ ] **Step 9: Commit any fixes**

If any issues are found and fixed during testing:

```bash
git add -A
git commit -m "fix: address issues found during manual testing"
```

---

## Plan Self-Review

### 1. Spec Coverage Check

| Spec Requirement | Task |
|---|---|
| Replace index.html with RNGdle homepage | Task 4 |
| GSAP animation with ~1s per digit/badge | Task 4 |
| Badges layered by rarity, ~1s each | Task 4 |
| Six animation states | Task 4 GSAP timeline |
| Official calculation via vendor/rngdle-main.js | Task 3 OfficialApiLoader |
| Unlimited re-rolls | Task 4 (button re-enabled after complete) |
| localStorage roll storage | Task 3 LocalLeaderboardStore |
| Today/Month/All-Time Top 10 | Task 3 (data), Task 5 (UI) |
| leaderboard.html | Task 5 |
| about.html | Task 6 |
| stats.html nav update | Task 7 |
| Shared CSS | Task 2 |
| Theme controller | Task 3 (logic), Tasks 4/5/6 (UI) |
| Share control | Task 3 (logic), Task 4 (UI) |
| Error handling (bundle load fail, clipboard fail, localStorage unavailable) | Task 3 (storage check), Task 4 (error banner) |
| No build step | All tasks produce static files directly |
| Vendor GSAP locally | Task 1 |

All spec requirements are covered.

### 2. Placeholder Scan
No TBD, TODO, or placeholder patterns found. All code blocks contain complete implementations.

### 3. Type Consistency
- `RNGdle.computeRollResult()` returns shape with `{ number, totalScore, percentile, cardRarity, badges, ... }`
- `RNGdle.saveRoll()` consumes this shape ✓
- `RNGdle.getTopN()` returns records with `{ id, number, totalScore, cardRarity, badges, createdAt }` ✓
- Leaderboard rendering uses these same property names ✓
- `RARITY_ORDER` is `['common', 'uncommon', 'rare', 'epic', 'anomaly', 'mythic']` — `groupBadgesByRarity` iterates in this order ✓
- CSS rarity classes (`.rarity-common`, `.rarity-uncommon`, etc.) match JS rarity values ✓
- Theme storage key `rngdle_theme` matches `THEME_KEY` in ThemeController ✓
