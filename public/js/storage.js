/**
 * Sharded CloudStorage + SRS Engine
 * Respects Telegram.WebApp.CloudStorage limits (<= 4096 bytes per value).
 * Keys:
 *   - meta_v1: { streak, lastStudyDayNum, currentDay, badges: [], speed: 1, dark: false }
 *   - done_v1: { days: [1,2,...], scores: { "30": 88 } }
 *   - srs_p1, srs_p2, srs_p3: { "d1_v1": [level, dueDayNum], ... }
 */

export const SRS_INTERVALS = [1, 3, 7, 14, 30];
const KEYS = ['meta_v1', 'done_v1', 'srs_p1', 'srs_p2', 'srs_p3'];
const LS_PREFIX = 'eng90_';

export function getTodayEpochDay() {
  const now = new Date();
  const localMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor(localMidnight.getTime() / 86400000);
}

function getTelegramCloud() {
  try {
    const tg = window.Telegram && window.Telegram.WebApp;
    if (tg && tg.CloudStorage && tg.initData) {
      return tg.CloudStorage;
    }
  } catch (_) {}
  return null;
}

function readRawItems(keys) {
  const cloud = getTelegramCloud();
  if (cloud) {
    return new Promise((resolve) => {
      cloud.getItems(keys, (err, values) => {
        if (err || !values) {
          resolve(readLocalItems(keys));
        } else {
          resolve(values);
        }
      });
    });
  }
  return Promise.resolve(readLocalItems(keys));
}

function readLocalItems(keys) {
  const out = {};
  for (const k of keys) {
    try {
      out[k] = localStorage.getItem(LS_PREFIX + k) || '';
    } catch (_) {
      out[k] = '';
    }
  }
  return out;
}

function writeRawItem(key, valueStr) {
  try {
    localStorage.setItem(LS_PREFIX + key, valueStr);
  } catch (_) {}

  const cloud = getTelegramCloud();
  if (cloud) {
    return new Promise((resolve) => {
      cloud.setItem(key, valueStr, () => resolve());
    });
  }
  return Promise.resolve();
}

function safeParse(str, fallback) {
  if (!str) return fallback;
  try {
    return JSON.parse(str);
  } catch (_) {
    return fallback;
  }
}

export class ProgressStore {
  constructor() {
    this.meta = {
      streak: 0,
      lastStudyDayNum: 0,
      currentDay: 1,
      badges: [],
      speed: 1.0,
      dark: false
    };
    this.done = {
      days: [],
      scores: {}
    };
    this.srs = {
      1: {},
      2: {},
      3: {}
    };
  }

  async load() {
    const raw = await readRawItems(KEYS);
    this.meta = { ...this.meta, ...safeParse(raw.meta_v1, {}) };
    this.done = { ...this.done, ...safeParse(raw.done_v1, {}) };
    if (!Array.isArray(this.done.days)) this.done.days = [];
    if (!this.done.scores || typeof this.done.scores !== 'object') this.done.scores = {};
    this.srs[1] = safeParse(raw.srs_p1, {});
    this.srs[2] = safeParse(raw.srs_p2, {});
    this.srs[3] = safeParse(raw.srs_p3, {});
    return this;
  }

  async saveMeta() {
    await writeRawItem('meta_v1', JSON.stringify(this.meta));
  }

  async saveDone() {
    await writeRawItem('done_v1', JSON.stringify(this.done));
  }

  async saveSrsPhase(phase) {
    const p = [1, 2, 3].includes(phase) ? phase : 1;
    await writeRawItem(`srs_p${p}`, JSON.stringify(this.srs[p]));
  }

  isDayDone(day) {
    return this.done.days.includes(day);
  }

  getAllSrsMap() {
    return { ...this.srs[1], ...this.srs[2], ...this.srs[3] };
  }

  getVocabState(vocabId) {
    return this.srs[1][vocabId] || this.srs[2][vocabId] || this.srs[3][vocabId] || null;
  }

  /**
   * Register newly learned words into SRS (due tomorrow = today + 1)
   */
  async registerLessonVocab(lesson) {
    if (!lesson || !Array.isArray(lesson.vocab)) return;
    const phase = lesson.phase || 1;
    const today = getTodayEpochDay();
    let changed = false;
    for (const v of lesson.vocab) {
      if (!this.srs[phase][v.id]) {
        this.srs[phase][v.id] = [0, today + SRS_INTERVALS[0]];
        changed = true;
      }
    }
    if (changed) {
      await this.saveSrsPhase(phase);
    }
  }

  /**
   * Record SRS review result:
   * - remembered = true -> advance level (0..4 -> intervals 1, 3, 7, 14, 30, then 60)
   * - remembered = false -> reset to level 0, due in 1 day
   */
  async recordSrsReview(vocabId, phase, remembered) {
    const p = [1, 2, 3].includes(phase) ? phase : 1;
    const today = getTodayEpochDay();
    const cur = this.srs[p][vocabId] || [0, today];
    let nextLevel = remembered ? Math.min(cur[0] + 1, SRS_INTERVALS.length) : 0;
    const interval = nextLevel < SRS_INTERVALS.length ? SRS_INTERVALS[nextLevel] : 60;
    this.srs[p][vocabId] = [nextLevel, today + interval];
    await this.saveSrsPhase(p);
    return { level: nextLevel, nextIntervalDays: interval };
  }

  /**
   * Get due SRS vocabulary IDs sorted by oldest due date first
   */
  getDueVocabIds(excludeIds = new Set()) {
    const today = getTodayEpochDay();
    const due = [];
    for (const phase of [1, 2, 3]) {
      for (const [id, [level, dueDay]] of Object.entries(this.srs[phase])) {
        if (dueDay <= today && !excludeIds.has(id)) {
          due.push({ id, phase, level, dueDay });
        }
      }
    }
    due.sort((a, b) => a.dueDay - b.dueDay || a.level - b.level);
    return due;
  }

  /**
   * Mark a day completed, update streak & currentDay pointer
   */
  async completeDay(day, score = null, badgeId = null) {
    if (!this.done.days.includes(day)) {
      this.done.days.push(day);
      this.done.days.sort((a, b) => a - b);
    }
    if (score !== null && score !== undefined) {
      const prev = this.done.scores[String(day)] || 0;
      this.done.scores[String(day)] = Math.max(prev, score);
    }
    if (badgeId && !this.meta.badges.includes(badgeId)) {
      this.meta.badges.push(badgeId);
    }

    const today = getTodayEpochDay();
    if (this.meta.lastStudyDayNum === 0) {
      this.meta.streak = 1;
    } else if (this.meta.lastStudyDayNum === today - 1) {
      this.meta.streak += 1;
    } else if (this.meta.lastStudyDayNum < today - 1) {
      this.meta.streak = 1;
    }
    this.meta.lastStudyDayNum = today;

    if (day >= this.meta.currentDay && day < 90) {
      this.meta.currentDay = day + 1;
    }

    await Promise.all([this.saveMeta(), this.saveDone()]);
  }

  getEffectiveStreak() {
    const today = getTodayEpochDay();
    if (this.meta.lastStudyDayNum === today || this.meta.lastStudyDayNum === today - 1) {
      return this.meta.streak;
    }
    return 0;
  }

  getMissedDays(upToDay) {
    const missed = [];
    for (let d = 1; d < upToDay; d++) {
      if (!this.done.days.includes(d)) {
        missed.push(d);
      }
    }
    return missed;
  }

  exportJSON() {
    return JSON.stringify({
      meta: this.meta,
      done: this.done,
      srs: this.srs
    }, null, 2);
  }

  async importJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (parsed.meta) this.meta = { ...this.meta, ...parsed.meta };
    if (parsed.done) this.done = { ...this.done, ...parsed.done };
    if (parsed.srs) {
      this.srs[1] = parsed.srs[1] || parsed.srs['1'] || {};
      this.srs[2] = parsed.srs[2] || parsed.srs['2'] || {};
      this.srs[3] = parsed.srs[3] || parsed.srs['3'] || {};
    }
    await Promise.all([
      this.saveMeta(),
      this.saveDone(),
      this.saveSrsPhase(1),
      this.saveSrsPhase(2),
      this.saveSrsPhase(3)
    ]);
  }

  async resetAll() {
    this.meta = { streak: 0, lastStudyDayNum: 0, currentDay: 1, badges: [], speed: 1.0, dark: this.meta.dark };
    this.done = { days: [], scores: {} };
    this.srs = { 1: {}, 2: {}, 3: {} };
    await Promise.all([
      this.saveMeta(),
      this.saveDone(),
      this.saveSrsPhase(1),
      this.saveSrsPhase(2),
      this.saveSrsPhase(3)
    ]);
  }
}
