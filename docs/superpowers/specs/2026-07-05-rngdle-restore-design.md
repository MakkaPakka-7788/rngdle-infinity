# RNGdle Static Replica Design

Date: 2026-07-05

## Goal

Restore `https://www.rngdle.com/` inside this repository as a static, browser-only replica whose primary success criterion is a faithful homepage roll animation experience.

The replica must use the official RNGdle rule bundle (`vendor/rngdle-main.js`) for badge, EP, and rarity calculations. It must allow unlimited re-rolls and maintain local-only best leaderboards in the browser.

## Confirmed Scope

### In scope

- Replace the existing `index.html` calculator with a RNGdle-style homepage.
- Prioritize near-perfect restoration of the homepage roll animation flow.
- Use `vendor/rngdle-main.js` as the source of official calculation behavior.
- Use GSAP (vendored locally at `vendor/gsap.min.js`) for animation timelines.
- Allow unlimited re-rolls; no daily roll limit.
- Save roll results locally in `localStorage`.
- Provide local Top 10 leaderboards: Today, This Month, All-Time.
- Add or update static pages: `index.html`, `leaderboard.html`, `about.html`.
- Keep `stats.html` available as an existing statistics page (visual style unchanged).
- Remain deployable as static files without a backend or build step.

### Out of scope

- Real account login, backend APIs, database storage.
- Global/public leaderboard synchronization.
- Enforcing one roll per day.
- Full Next.js/React app parity outside the homepage roll experience.
- Modifying `stats.html` visuals.

## Architecture

**Approach: Multi-page with shared static assets.**

```
rngdle-infinity/
├── index.html                  # Homepage: animated roll experience
├── leaderboard.html            # Local leaderboard (Today/Month/All-Time)
├── about.html                  # Game rules and explanations
├── stats.html                  # Enumeration statistics (preserved as-is)
├── official_rules.json         # Official badge metadata (existing)
├── official_formula.md         # Official scoring documentation (existing)
├── assets/
│   ├── rngdle-replica.css      # Shared CSS: theme vars, rarity colors, components
│   ├── rngdle-replica.js       # Core modules: OfficialApiLoader, RollStateMachine,
│   │                           #   RollTimeline, NumberArtifact, BadgeBreakdown,
│   │                           #   LocalLeaderboardStore, ShareControl, ThemeController
│   └── leaderboard.js          # Leaderboard page rendering logic
├── vendor/
│   ├── rngdle-main.js          # Official rule bundle (moved from root)
│   └── gsap.min.js             # GSAP animation library (vendored locally)
└── docs/superpowers/specs/
    └── 2026-07-05-rngdle-restore-design.md
```

Key decisions:
- `rngdle-main.js` moved from root to `vendor/` to match existing `index.html` references.
- `stats.html` preserved as-is; new nav links may point to it.
- All pages share `assets/rngdle-replica.css` for consistent visual style.
- Theme controller (light/dark) shared across pages; preference stored in `localStorage`.

## Homepage Animation Flow

The homepage animation is the core feature. The roll flow is implemented as a deterministic state machine with GSAP timeline-driven transitions. Overall visual pace: approximately 1 second per revealed item (digit or badge).

### Animation Library

GSAP 3.x, vendored locally as `vendor/gsap.min.js`. Zero CDN dependency.

### States

**1. idle** (static)
- Large six-slot artifact displaying `??????`.
- ROLL button enabled.
- Local Best summary card shown if data exists.

**2. charging** (~0.6s)
- ROLL button compresses (`scale(0.92)`) with `box-shadow` diffusion, then rebounds.
- Number artifact glow pulse activates.
- Placeholder slots begin jittering random digits rapidly.

**3. reveal-digits** (~6s)
- Generate the target number using `rollRandomNumber()` from the official API.
- Six slots reveal from left to right, each slot taking ~1s:
  - Slot spins random digits (vertical scroll effect)
  - Decelerates and settles on the final digit
- Short numbers: all six slots used during reveal, then leading blanks collapse so the final number is visually centered/tight.

**4. reveal-rarity** (~0.8s)
- Card artifact `border-color` and `background` gradient transition to rarity color.
- Rarity pill (e.g., "ANOMALY") bounces in.
- Percentile / "Top X%" text fades in.
- Artifact `box-shadow` glow/shimmer activates based on rarity tier.

**5. reveal-badges** (~0.5-1s per badge, layered by rarity)

Badges are revealed in two-level hierarchy:

- **Outer level — Rarity layers:** Common → Uncommon → Rare → Epic → Anomaly → Mythic.
  - Between layers: a brief visual separator (~0.3s) — rarity label fades in, or a subtle divider, or a short pause.
- **Inner level — Individual badges:** Within each rarity layer, badges reveal one by one at ~1s each.
  - Each badge card animates in from `scale(0)` + `opacity(0)` with a staggered bounce.
  - For each **scoring** badge: EP counter animates (number scroll animation) from the previous subtotal to the new subtotal.
  - **Family-shadowed** badges appear alongside scoring badges in the same layer but with dimmed styling (greyed/semi-transparent); they do NOT trigger EP increment.

**6. complete** (~0.5s)
- Share control appears.
- Badge Breakdown section shows all badges grouped by rarity.
- Result saved to `localStorage`.
- Local Best summary refreshed.
- ROLL button re-enabled for immediate re-roll.

### GSAP Timeline Structure

```js
const tl = gsap.timeline({ paused: true });
tl.add(chargingPhase)        // 0 - 0.6s
  .add(digitRevealPhase)     // 0.6 - 6.6s (6 slots × ~1s)
  .add(rarityRevealPhase)    // 6.6 - 7.4s
  .add(badgeRevealPhase)     // 7.4s+, dynamic: N badges × ~1s + layer gaps
  .add(completePhase);       // last 0.5s
```

### Animation Details to Prioritize

- Button press and release feel (scale + shadow spring).
- Digit rolling cadence: per-slot ~1s with spin → decelerate → settle.
- Number artifact glow/shimmer transition to rarity color.
- Rarity pill bounce entrance.
- Badge card stagger bounce entrance, layered by rarity.
- EP count-up synchronized with each scoring badge reveal.
- Family-shadowed badges visually distinct (dimmed, no EP trigger).
- Smooth transition back to ready state for unlimited re-rolls.

## Official Calculation Integration

### API Loader

Extract the TurboPack loader logic from the existing `index.html` (`createOfficialApi`) into `assets/rngdle-replica.js` as a shared `OfficialApiLoader` module.

Exposed API surface:

```
analyzeNumber(number)          → { badges: [...], scoringBadges: [...], ... }
composeRollResult(number)      → { badges: [...], totalScore, ... }
rollRandomNumber()             → random integer 0-999999
getPercentileForScore(score)   → percentile (0-100)
getCardRarityTier(score)       → 'trash' | 'common' | 'uncommon' | 'rare' | 'epic' | 'anomaly' | 'mythic'
getBadgeRarityTier(score)      → 'common' | 'uncommon' | 'rare' | 'epic' | 'anomaly' | 'mythic'
getBadgeInfo(id)               → { id, label, emoji, score, probability, family, ... }
getBadgeContributors(id, num)  → badge detail (when needed)
```

### Roll Result Shape

```js
{
  id: crypto.randomUUID(),
  number: 1337,
  totalScore: 100157256,
  percentile: 98.5,
  cardRarity: 'anomaly',
  badges: [
    { id, label, emoji, score, rarity, isScoring, family },
    // ... sorted by rarity tier then by isScoring
  ],
  scoringBadgeIds: ['LEET', 'PRIME', 'PALINDROME', ...],
  createdAt: '2026-07-05T12:00:00.000Z'
}
```

### Calculation Rules

- All EP, percentile, badge scoring, and rarity decisions go through the official bundle.
- No local duplication of badge logic except for presentation helpers (e.g., color maps).
- Family deduplication: within the same family, only the highest-score matched badge is scoring. The official bundle handles this via `composeRollResult`.
- Fallback: if the official bundle fails to load, the existing local `rules` array in `index.html` provides degraded-but-functional calculation.

## Local Leaderboard Design

### Storage

- Key: `rngdle_rolls` in `localStorage`.
- Each completed roll appended as a record (shape above).
- Retention: keep most recent 1000 records; trim oldest when exceeded.
- Corruption handling: validate each record on read; skip invalid entries silently.

### Leaderboard Windows

| Window | Filter | Sort | Limit |
|---|---|---|---|
| Today | `createdAt` matches current local date (`YYYY-MM-DD`) | EP descending | Top 10 |
| This Month | `createdAt` matches current `YYYY-MM` | EP descending | Top 10 |
| All-Time | All retained records | EP descending | Top 10 |

### Leaderboard Page (`leaderboard.html`)

- Tab navigation: Today / This Month / All-Time.
- Each row: rank, number card, EP, rarity, roll timestamp, top badges (up to 3).
- Click a row to expand inline badge details.
- "Clear Local Data" button with confirmation dialog; removes all `rngdle_`-prefixed `localStorage` keys.

### Homepage Local Best

- Compact card on `index.html` showing the All-Time #1 roll.
- Displays: number, EP, card rarity, top 3 badges.
- Refreshes after each completed roll.

## Pages and Components

### `index.html` — Main Animated Roll Page

- Top nav: RNGdle (home), About, Leaderboard, Stats, theme toggle (☀️/🌙).
- Central number artifact (6-slot display).
- ROLL button: always visible, disabled only during active animation.
- Result area: rarity pill, percentile/Top X%, EP display, share button, badge breakdown (grouped by rarity).
- Local Best summary card (collapsed above or below artifact).

### `leaderboard.html` — Local Leaderboard

- Shared nav and theme styling from `assets/rngdle-replica.css`.
- Tab bar: Today / This Month / All-Time.
- Top 10 rows per tab with expandable badge details.
- Clear Local Data button with confirmation.

### `about.html` — Game Explanation

- Shared nav and theme styling.
- Sections: What is RNGdle?, How It Works, Number Rarity, Badge Rarity, Badges, Community/Discord link.

### `stats.html` — Statistics (Preserved)

- Existing page remains available and linked from nav.
- Visual style unchanged; not required to match new pages in this pass.

### Core Frontend Modules (in `assets/rngdle-replica.js`)

- `OfficialApiLoader` — TurboPack loader, exposes all 8 API functions.
- `RollStateMachine` — state transitions: idle → charging → revealDigits → revealRarity → revealBadges → complete → idle.
- `RollTimeline` — GSAP timeline construction and playback control.
- `NumberArtifact` — six-slot digit display, DOM updates.
- `BadgeBreakdown` — grouped badge rendering, EP counter animation.
- `LocalLeaderboardStore` — localStorage read/write, top-N queries, trim.
- `ShareControl` — clipboard copy, fallback to text selection.
- `ThemeController` — light/dark toggle, reads/writes `localStorage`.

## Error Handling

- **Official bundle load failure:** Show inline error message, disable ROLL, fall back to local rules for calculation if possible.
- **Clipboard copy failure:** Fall back to text selection or display share text in a modal for manual copy.
- **localStorage unavailable:** Allow rolling and animation; show "Leaderboard disabled" notice; skip save attempts.
- **Corrupt leaderboard data:** Validate each record on read; skip invalid entries; log count of skipped records for debugging.
- **GSAP load failure:** Disable animations; show static results immediately.

## Testing and Verification

### Automated / Script-Level Checks

- Official API loader returns expected values for known sample numbers.
- Leaderboard sorting returns Top 10 by EP descending.
- Today and This Month filters respect local dates.
- Share text generation includes number, rarity, badges, EP, and site label.
- localStorage trim keeps most recent 1000 records.

### Manual Animation Verification

- Multiple consecutive re-rolls without glitches.
- Short numbers (e.g., 42, 7) and six-digit numbers (e.g., 777777, 123456).
- Low and high EP rolls.
- At least rare/epic/anomaly/mythic visual styles where sample numbers can trigger them.
- ROLL button blocked only during active animation; re-enabled after completion.
- Results saved after animation completes.
- Leaderboard tabs update after rolls.

### Static Deployment Verification

- Open `index.html` directly or via a simple static server (e.g., `python3 -m http.server`).
- Verify no build step is required.
- Verify all four pages (`index.html`, `leaderboard.html`, `about.html`, `stats.html`) are reachable via nav links.

## Implementation Order

1. Move `rngdle-main.js` to `vendor/`; vendor GSAP locally.
2. Create `assets/rngdle-replica.css` with shared theme, rarity colors, and component styles.
3. Extract `OfficialApiLoader` from existing `index.html` into `assets/rngdle-replica.js`.
4. Build the `index.html` homepage structure: nav, artifact, button, result area, local best.
5. Implement `RollStateMachine` + `RollTimeline` with GSAP.
6. Implement animation phases: charging → reveal-digits → reveal-rarity → reveal-badges → complete.
7. Implement `LocalLeaderboardStore` and `BadgeBreakdown`.
8. Implement `ShareControl` and `ThemeController`.
9. Build `leaderboard.html` with tabs and expandable rows.
10. Build `about.html` with static content.
11. Update `stats.html` nav links to point to new pages.
12. Verify calculations against known sample numbers.
13. Manual animation testing and timing tuning.
14. Static deployment check (no build step, all pages reachable).

## Success Criteria

The work is successful when:

- The homepage feels like RNGdle's roll experience rather than a calculator.
- The roll animation flow is smooth, sequential, and visually close to the live site, with ~1s per digit/badge pacing.
- Badge reveals are layered by rarity tier (Common→Mythic), with individual badge reveals within each layer.
- Users can re-roll indefinitely.
- Local Today, This Month, and All-Time Top 10 leaderboards work without a backend.
- Official EP, badge, and rarity calculations come from `vendor/rngdle-main.js`.
- The site remains a static GitHub Pages-compatible project with no build step.
