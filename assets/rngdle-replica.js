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
    trash: 'Trash', common: 'Common', uncommon: 'Uncommon', rare: 'Rare',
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

  /* ---------- Shared theme controls ---------- */
  function bindThemeControls(root = document) {
    const controls = [...root.querySelectorAll('[data-theme-option]')];
    if (!controls.length) return;

    function render() {
      const active = getTheme();
      controls.forEach((control) => {
        const selected = control.dataset.themeOption === active;
        control.classList.toggle('active', selected);
        control.setAttribute('aria-pressed', String(selected));
      });
    }

    controls.forEach((control) => {
      control.addEventListener('click', () => {
        setTheme(control.dataset.themeOption || 'auto');
        render();
      });
    });
    render();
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
    bindThemeControls,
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
