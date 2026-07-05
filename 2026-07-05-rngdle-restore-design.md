# RNGdle Static Replica Design

Date: 2026-07-05

## Goal

Restore `https://www.rngdle.com/` inside this repository as a static, browser-only replica whose primary success criterion is a faithful homepage roll animation experience.

The replica must use the official RNGdle rule bundle already stored in this repository for badge, EP, and rarity calculations. It must allow unlimited re-rolls and maintain local-only best leaderboards in the browser.

## Confirmed Scope

### In scope

- Replace the existing `index.html` calculator with a RNGdle-style homepage.
- Prioritize near-perfect restoration of the homepage roll animation flow.
- Use `vendor/rngdle-main.js` as the source of official calculation behavior.
- Allow unlimited re-rolls; no daily roll limit.
- Save roll results locally in `localStorage`.
- Provide local Top 10 leaderboards:
  - Today
  - This Month
  - All-Time
- Add or update static pages:
  - `index.html` for the animated roll page
  - `leaderboard.html` for local best leaderboards
  - `about.html` for static game/rules explanation
- Keep `stats.html` available as an existing statistics page.
- Remain deployable as static files without a backend or build step.

### Out of scope

- Real account login.
- Real backend APIs.
- Database storage.
- Global/public leaderboard synchronization.
- Enforcing one roll per day.
- Full Next.js/React app parity outside the homepage roll experience.

## Current Repository Context

Relevant existing files:

- `vendor/rngdle-main.js` contains the official frontend rule bundle.
- `official_rules.json` contains extracted badge metadata for 203 official badges.
- `official_formula.md` documents official scoring behavior.
- `index.html` is the current calculator and may be replaced.
- `stats.html` is an existing enumeration/statistics page and should remain available.

Reference behavior observed from the live site:

- The homepage is a Next.js app with a compact top nav, theme controls, a central roll experience, a large number artifact, rarity styling, EP, sharing, badge breakdown, and daily/global concepts.
- The About page explains RNGdle, number rarity, badge rarity, badges, and community links.
- The Leaderboard page uses tabs such as Today, This Week, All-Time, and Badges; this replica will adapt the concept to local-only Today, This Month, and All-Time best records.

## Design Approach

Use a static page architecture with a dedicated animation timeline. Because animation fidelity is the main requirement, the implementation should use GSAP or an equivalent local timeline abstraction. Prefer vendoring GSAP locally under `vendor/` rather than relying on a CDN, so GitHub Pages and local file deployment remain reliable.

The implementation should not attempt to directly run the original Next.js chunks. Instead, it should recreate the visible roll animation and state transitions in focused, maintainable static JavaScript.

Recommended structure:

```text
index.html
leaderboard.html
about.html
stats.html
assets/
  rngdle-replica.css
  rngdle-replica.js
  leaderboard.js
  about.css (optional, if not sharing the main CSS)
vendor/
  rngdle-main.js
  gsap.min.js (or equivalent local animation dependency)
```

## Homepage Animation Flow

The homepage animation is the core feature. The roll flow should be implemented as a deterministic state machine with timeline-driven transitions.

States:

1. `idle`
   - Show a large six-slot artifact with `??????`.
   - ROLL button is enabled.
   - Show local best summary if data exists.

2. `charging`
   - ROLL button compresses/scales and enters a temporary disabled/loading state.
   - Number artifact glow activates.
   - Placeholder slots begin jittering or rolling random digits.

3. `reveal-digits`
   - Generate the target number using the official API.
   - Reveal digit slots from left to right.
   - Each slot spins/randomizes before settling on its final digit.
   - Short numbers should use the original-feeling behavior: six slots during reveal, then collapse leading blanks so the final number is visually centered/tight.

4. `reveal-rarity`
   - Apply card rarity styling to the artifact.
   - Show rarity pill.
   - Show percentile/top text.
   - Add glow/shimmer/pulse effects based on rarity.

5. `reveal-badges-and-ep`
   - Sort badge information so scoring badges drive the EP count-up timeline.
   - Reveal badges one by one.
   - For each scoring badge, animate EP from the previous subtotal to the next subtotal.
   - Family-shadowed badges may appear in the breakdown with reduced emphasis but must not increment EP.

6. `complete`
   - Show final Share control.
   - Show Badge Breakdown.
   - Save result to local storage.
   - Refresh local best summary.
   - Re-enable ROLL so the user can re-roll immediately.

Animation details to prioritize:

- Button press and release feel.
- Digit rolling cadence and per-digit settle timing.
- Number artifact glow/shimmer.
- Rarity pill entrance.
- EP count-up synchronized with badge reveal.
- Badge card entrance sequence.
- Smooth transition back to a ready state for unlimited re-rolls.

## Official Calculation Integration

Create a small official API loader, based on the pattern already used in the current `index.html`, to expose:

- `analyzeNumber(number)`
- `composeRollResult(number)`
- `rollRandomNumber()`
- `getPercentileForScore(score)`
- `getCardRarityTier(score)`
- `getBadgeRarityTier(score)`
- `getBadgeInfo(id)`
- `getBadgeContributors(id, number)` when needed for badge detail display

Calculation rules:

- Use the official bundle for every roll result.
- Use official family deduplication for scoring badges.
- Use official card rarity percentile thresholds.
- Do not duplicate badge logic manually except for presentation helpers.

## Local Leaderboard Design

Use browser `localStorage` only. Every completed roll should be stored as a compact record:

```js
{
  id: string,
  number: number,
  totalScore: number,
  cardRarity: string,
  percentile: number,
  badges: Array<{
    id: string,
    label: string,
    emoji: string,
    score: number,
    rarity: string,
    isScoring: boolean
  }>,
  scoringBadges: string[],
  createdAt: string
}
```

Storage behavior:

- Unlimited re-rolls are allowed.
- Save each completed roll.
- The UI leaderboards show Top 10 records per window.
- If raw history grows too large, keep the most recent 1000 records while preserving enough data to compute current Top 10 lists.

Leaderboard windows:

- `Today`: local-date records from the current day, sorted by EP descending, Top 10.
- `This Month`: local year-month records, sorted by EP descending, Top 10.
- `All-Time`: all retained records, sorted by EP descending, Top 10.

Leaderboard page behavior:

- `leaderboard.html` has tabs for Today, This Month, and All-Time.
- Each row shows rank, number card, EP, rarity, roll timestamp, and top badges.
- A record can expand inline to show more badge details.
- Include `Clear local data` for removing local records.

Homepage local best:

- Show a compact “Local Best” card using the All-Time best roll if available.
- This card updates after each completed roll.

## Pages and Components

### `index.html`

Main animated roll page:

- Top nav: RNGdle, About, Leaderboard, Stats, theme toggle.
- Central number artifact.
- ROLL button, always available except while animation is running.
- Result area: rarity, percentile, EP, share, badge breakdown.
- Local Best summary.

### `leaderboard.html`

Local leaderboard page:

- Shared nav and theme styling.
- Tabs: Today / This Month / All-Time.
- Top 10 rows per tab.
- Clear local data control.

### `about.html`

Static explanation page:

- What is RNGdle?
- How It Works.
- Number Rarity.
- Badge Rarity.
- Badges.
- Optional Discord/community link.

### `stats.html`

Existing statistics page remains available. It does not need to be visually identical to the new pages in this pass, but new nav links may point to it.

### Core frontend modules/components

Even if implemented in plain JavaScript, keep code organized around these conceptual units:

- `OfficialApiLoader`
- `RollStateMachine`
- `RollTimeline`
- `NumberArtifact`
- `BadgeBreakdown`
- `LocalLeaderboardStore`
- `ShareControl`
- `ThemeController`

## Error Handling

- If the official bundle fails to load, show a clear inline error and disable ROLL.
- If clipboard copy fails, fall back to selecting/share text or show a copy failure message.
- If `localStorage` is unavailable, allow rolling and animation but show that local leaderboard is disabled.
- If stored leaderboard data is corrupt, ignore invalid entries and keep the app usable.

## Testing and Verification

Automated or script-level checks:

- Official API loader returns expected values for known sample numbers.
- Leaderboard sorting returns Top 10 by EP descending.
- Today and This Month filters respect local dates.
- Share text generation includes number, rarity, badges, EP, and site label.

Manual animation verification:

- Multiple consecutive re-rolls.
- Short numbers and six-digit numbers.
- Low and high EP rolls.
- At least rare/epic/anomaly/mythic visual styles where sample numbers can trigger them.
- ROLL button is blocked only during active animation and re-enabled after completion.
- Results are saved after animation completes.
- Leaderboard tabs update after rolls.

Static deployment verification:

- Open `index.html` directly or via a simple static server.
- Verify no build step is required.
- Verify `stats.html`, `about.html`, and `leaderboard.html` are reachable.

## Implementation Order

1. Extract useful animation timing/style clues from the downloaded/live chunks and current reference pages.
2. Add local animation dependency or a small timeline abstraction.
3. Replace `index.html` with the new homepage structure.
4. Create shared CSS for RNGdle-style layout, rarity styling, artifact, badges, buttons, and nav.
5. Implement official API loader and roll result normalization.
6. Implement homepage roll state machine and animation timeline.
7. Implement local leaderboard storage.
8. Implement `leaderboard.html` rendering and interactions.
9. Implement `about.html`.
10. Verify calculations, local leaderboard behavior, and animation quality.
11. Tune animation timings and visual effects until the homepage roll flow is the dominant polished experience.

## Success Criteria

The work is successful when:

- The homepage feels like RNGdle’s roll experience rather than a calculator.
- The roll animation flow is smooth, sequential, and visually close to the live site.
- Users can re-roll indefinitely.
- Local Today, This Month, and All-Time Top 10 leaderboards work without a backend.
- Official EP, badge, and rarity calculations come from `vendor/rngdle-main.js`.
- The site remains a static GitHub Pages-compatible project.
