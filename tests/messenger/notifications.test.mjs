import test from 'node:test';
import assert from 'node:assert/strict';

import {
  markNotificationStreamResumed,
  shouldPlayNotificationSound,
  resetNotificationCooldownState,
  defaultNotificationPrefs,
  resolveNotificationPolicy,
  createNotificationDeduplicator,
  upsertGroupedInAppNotification,
  urlBase64ToUint8Array,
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

test('createNotificationDeduplicator blocks duplicate id and client_id across whisper and durable events', () => {
  const dedup = createNotificationDeduplicator(5);
  assert.equal(dedup.checkAndMark({ id: 101, client_id: 'c-1' }, 42), false);
  // Same id again
  assert.equal(dedup.checkAndMark({ id: 101 }, 42), true);
  // Same client_id again
  assert.equal(dedup.checkAndMark({ client_id: 'c-1' }, 42), true);
  // Different conversation with same client_id is distinct
  assert.equal(dedup.checkAndMark({ id: 202, client_id: 'c-1' }, 43), false);
});

test('upsertGroupedInAppNotification groups messages per conversation and caps visible cards', () => {
  let list = [];
  list = upsertGroupedInAppNotification(list, {
    conversationId: 10,
    messageId: 1,
    senderName: 'Ali',
    body: 'سلام',
  }, 2);
  assert.equal(list.length, 1);
  assert.equal(list[0].id, 'chat-10');
  assert.equal(list[0].count, 1);
  assert.equal(list[0].messages.length, 1);

  // Second message in same chat updates card in place instead of stacking
  list = upsertGroupedInAppNotification(list, {
    conversationId: 10,
    messageId: 2,
    senderName: 'Ali',
    body: 'چطوری؟',
  }, 2);
  assert.equal(list.length, 1);
  assert.equal(list[0].count, 2);
  assert.equal(list[0].body, 'چطوری؟');
  assert.equal(list[0].messages.length, 2);

  // Duplicate messageId in same chat is ignored
  list = upsertGroupedInAppNotification(list, {
    conversationId: 10,
    messageId: 2,
    senderName: 'Ali',
    body: 'چطوری؟',
  }, 2);
  assert.equal(list[0].count, 2);

  // Different chats cap at maxCards=2
  list = upsertGroupedInAppNotification(list, { conversationId: 20, messageId: 3, senderName: 'Sara', body: 'hi' }, 2);
  list = upsertGroupedInAppNotification(list, { conversationId: 30, messageId: 4, senderName: 'Reza', body: 'hey' }, 2);
  assert.equal(list.length, 2);
  assert.equal(list[0].conversationId, 30);
  assert.equal(list[1].conversationId, 20);
});

test('urlBase64ToUint8Array decodes VAPID base64url keys into Uint8Array', () => {
  const sample = 'BA9VW1qCua4-s0vX2puMs9mgvYS3mE3M-2YQFCd9p9-_tf04-F3OwiRVsw6D41ofHnYE3mCBAbyfyNCRXpZbiS4';
  const bytes = urlBase64ToUint8Array(sample);
  assert.equal(bytes instanceof Uint8Array, true);
  assert.equal(bytes.length, 65);
  assert.equal(bytes[0], 0x04);
});
