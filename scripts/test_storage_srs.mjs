#!/usr/bin/env node
/**
 * Unit tests for ProgressStore (SRS intervals, streak logic, missed days,
 * and Telegram.WebApp.CloudStorage <= 4096 bytes shard limit across all 315 words).
 */
import assert from 'node:assert/strict';

// Minimal localStorage + window polyfill for Node test
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
};
globalThis.window = { Telegram: null };

const { ProgressStore, SRS_INTERVALS, getTodayEpochDay } = await import('../public/js/storage.js');

const store = new ProgressStore();
await store.load();

// 1. Register 315 vocab items across 3 phases (105 per phase) and verify CloudStorage byte limits
for (let phase = 1; phase <= 3; phase++) {
  for (let d = 1; d <= 21; d++) {
    const day = (phase - 1) * 30 + d;
    await store.registerLessonVocab({
      day,
      phase,
      vocab: [1, 2, 3, 4, 5].map((i) => ({ id: `d${day}_v${i}` })),
    });
  }
}

for (const key of ['meta_v1', 'done_v1', 'srs_p1', 'srs_p2', 'srs_p3']) {
  const raw = localStorage.getItem('eng90_' + key) || '';
  const byteLen = Buffer.byteLength(raw, 'utf8');
  assert.ok(byteLen < 4096, `Key ${key} exceeded 4096 bytes (${byteLen})`);
  console.log(`  CloudStorage shard ${key}: ${byteLen} / 4096 bytes OK`);
}

// 2. Test SRS interval progression [1, 3, 7, 14, 30] and reset on forgot
const today = getTodayEpochDay();
let res = await store.recordSrsReview('d1_v1', 1, true);
assert.equal(res.level, 1);
assert.equal(res.nextIntervalDays, SRS_INTERVALS[1]); // 3 days

res = await store.recordSrsReview('d1_v1', 1, true);
assert.equal(res.level, 2);
assert.equal(res.nextIntervalDays, SRS_INTERVALS[2]); // 7 days

res = await store.recordSrsReview('d1_v1', 1, false);
assert.equal(res.level, 0);
assert.equal(res.nextIntervalDays, SRS_INTERVALS[0]); // reset to 1 day

// 3. Test due detection
store.srs[1]['d1_v2'] = [0, today - 1];
store.srs[2]['d31_v1'] = [2, today];
const due = store.getDueVocabIds();
assert.ok(due.some((x) => x.id === 'd1_v2'), 'Overdue word should be returned');
assert.ok(due.some((x) => x.id === 'd31_v1'), 'Word due today should be returned');
assert.equal(due[0].id, 'd1_v2', 'Oldest overdue word should sort first');

// 4. Test streak, completion, badges, and missed days
await store.completeDay(1, 100);
await store.completeDay(3, 85);
await store.completeDay(30, 92, 'badge_p1');
assert.equal(store.getEffectiveStreak(), 1);
assert.ok(store.meta.badges.includes('badge_p1'));
assert.deepEqual(store.getMissedDays(5), [2, 4]);

// Simulate yesterday study -> streak increments to 2
store.meta.lastStudyDayNum = today - 1;
await store.completeDay(2, 100);
assert.equal(store.getEffectiveStreak(), 2);

console.log('ALL SRS & CLOUDSTORAGE TESTS PASSED!');
