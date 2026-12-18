import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  findFirstUnreadMessageId,
  countUnreadFromMessageId,
  shouldShowUnreadDivider,
} from '../../app/utils/messengerUnread.js';

test('findFirstUnreadMessageId locates exact first unread via lastReadMessageId, lastReadAtMs, and unreadCount fallback', () => {
  const meId = 1;
  const msgs = [
    { id: 10, user_id: 2, type: 'text', created_at: '2026-12-16T10:00:00Z' },
    { id: 11, user_id: 1, type: 'text', created_at: '2026-12-16T10:01:00Z' },
    { id: 12, user_id: 2, type: 'text', created_at: '2026-12-16T10:02:00Z' },
    { id: 13, user_id: 2, type: 'text', created_at: '2026-12-16T10:03:00Z' },
    { id: 14, user_id: 2, type: 'text', created_at: '2026-12-16T10:04:00Z' },
  ];

  // Using lastReadMessageId=11 (skips my own message 11, lands on 12)
  assert.equal(
    findFirstUnreadMessageId(msgs, { unreadCount: 3, lastReadMessageId: 11, meId }),
    12
  );
  assert.equal(countUnreadFromMessageId(msgs, 12, meId), 3);

  // Using lastReadAtMs
  assert.equal(
    findFirstUnreadMessageId(msgs, {
      unreadCount: 2,
      lastReadAtMs: Date.parse('2026-12-16T10:02:00Z'),
      meId,
    }),
    13
  );

  // Using unreadCount fallback when no cursor exists (100+ messages case too)
  assert.equal(
    findFirstUnreadMessageId(msgs, { unreadCount: 2, meId }),
    13
  );

  // When unreadCount is 0, no divider
  assert.equal(findFirstUnreadMessageId(msgs, { unreadCount: 0, meId }), null);

  // Messages already read locally before opening must be skipped even when unreadCount is stale
  assert.equal(
    findFirstUnreadMessageId(msgs, {
      unreadCount: 4,
      alreadyReadIds: [10, 12],
      meId,
    }),
    13
  );
});

test('shouldShowUnreadDivider omits divider when 1-2 unread messages fit cleanly inside one ChatArea viewport', () => {
  // Viewport = 600px (holds ~5 normal messages). 2 short unread messages = 190px.
  assert.equal(
    shouldShowUnreadDivider({
      unreadTotalHeight: 190,
      viewportHeight: 600,
      targetScrollTop: 1800,
      maxScrollTop: 1800,
    }),
    false
  );

  // Edge case: 4 short messages = 460px, still fits in 600px leaving >64px above for older messages
  assert.equal(
    shouldShowUnreadDivider({
      unreadTotalHeight: 460,
      viewportHeight: 600,
      targetScrollTop: 1200,
      maxScrollTop: 1250,
    }),
    false
  );
});

test('shouldShowUnreadDivider shows divider and scrolls to first unread when unread span overflows viewport', () => {
  // Viewport = 600px. 10 unread messages = 1100px total height; targetTop leaves 516px below
  assert.equal(
    shouldShowUnreadDivider({
      unreadTotalHeight: 1100,
      viewportHeight: 600,
      targetScrollTop: 900,
      maxScrollTop: 1416,
    }),
    true
  );

  // 100 unread messages
  assert.equal(
    shouldShowUnreadDivider({
      unreadTotalHeight: 9500,
      viewportHeight: 600,
      targetScrollTop: 200,
      maxScrollTop: 9100,
    }),
    true
  );
});
