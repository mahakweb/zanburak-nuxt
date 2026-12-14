import test from 'node:test';
import assert from 'node:assert/strict';

import {
  markNotificationStreamResumed,
  shouldPlayNotificationSound,
  resetNotificationCooldownState,
  defaultNotificationPrefs,
  resolveNotificationPolicy,
} from '../../app/utils/messengerNotifications.js';

test('catch-up burst after stream resume plays notification sound only once', () => {
  resetNotificationCooldownState();
  markNotificationStreamResumed();
  const base = Date.now();
  assert.equal(shouldPlayNotificationSound({ isAway: true, now: base + 100 }), true);
  assert.equal(shouldPlayNotificationSound({ isAway: true, now: base + 200 }), false);
  assert.equal(shouldPlayNotificationSound({ isAway: false, now: base + 500 }), false);
});

test('away mode throttles notification sound while active messenger allows per-message chime', () => {
  resetNotificationCooldownState();
  const t0 = Date.now() + 10_000;
  assert.equal(shouldPlayNotificationSound({ isAway: true, now: t0 }), true);
  assert.equal(shouldPlayNotificationSound({ isAway: true, now: t0 + 1000 }), false);
  assert.equal(shouldPlayNotificationSound({ isAway: true, now: t0 + 4000 }), true);

  const t1 = t0 + 10_000;
  assert.equal(shouldPlayNotificationSound({ isAway: false, now: t1 }), true);
  assert.equal(shouldPlayNotificationSound({ isAway: false, now: t1 + 100 }), false);
  assert.equal(shouldPlayNotificationSound({ isAway: false, now: t1 + 300 }), true);
});

test('resolveNotificationPolicy enforces muted chats, silent messages, and per-context settings', () => {
  const prefs = defaultNotificationPrefs();
  assert.deepEqual(
    resolveNotificationPolicy({ type: 'private' }, { type: 'text' }, prefs),
    { show: true, sound: true, preview: true },
  );

  // Muted chat (via muted_at or notification_mode === 'mute')
  assert.deepEqual(
    resolveNotificationPolicy({ type: 'private', pivot: { muted_at: '2026-01-01' } }, { type: 'text' }, prefs),
    { show: false, sound: false, preview: false },
  );
  assert.deepEqual(
    resolveNotificationPolicy({ type: 'group', pivot: { notification_mode: 'mute' } }, { type: 'text' }, prefs),
    { show: false, sound: false, preview: false },
  );

  // Silent message
  assert.deepEqual(
    resolveNotificationPolicy({ type: 'channel' }, { type: 'text', meta: { silent: true } }, prefs),
    { show: false, sound: false, preview: false },
  );

  // Per-context sound/preview/enabled overrides
  const custom = {
    ...prefs,
    groups: { enabled: true, sound: false, preview: false },
    channels: { enabled: false, sound: true, preview: true },
  };
  assert.deepEqual(
    resolveNotificationPolicy({ type: 'group' }, { type: 'text' }, custom),
    { show: true, sound: false, preview: false },
  );
  assert.deepEqual(
    resolveNotificationPolicy({ type: 'channel' }, { type: 'text' }, custom),
    { show: false, sound: false, preview: false },
  );
  assert.deepEqual(
    resolveNotificationPolicy({ type: 'private' }, { type: 'text' }, custom),
    { show: true, sound: true, preview: true },
  );
});
