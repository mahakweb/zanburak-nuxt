import test from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeChatSwipeAction,
  evaluateStartToEndSwipe,
} from '../../app/views/components/messenger/chatSwipeSettings.js';

test('normalizeChatSwipeAction defaults to archive and accepts valid actions', () => {
  assert.equal(normalizeChatSwipeAction(null), 'archive');
  assert.equal(normalizeChatSwipeAction('unknown'), 'archive');
  for (const act of ['archive', 'delete', 'mute', 'read', 'none']) {
    assert.equal(normalizeChatSwipeAction(act), act);
  }
});

test('evaluateStartToEndSwipe only allows start-to-end swipe in RTL and LTR', () => {
  // RTL: start=right, end=left => negative dx is valid, positive dx is ignored
  const rtlOpp = evaluateStartToEndSwipe(50, { isRtl: true });
  assert.equal(rtlOpp.distance, 0);
  assert.equal(rtlOpp.offset, 0);
  assert.equal(rtlOpp.committed, false);

  const rtlCommit = evaluateStartToEndSwipe(-120, { isRtl: true, threshold: 40, maxOffset: 84 });
  assert.equal(rtlCommit.distance, 84);
  assert.equal(rtlCommit.offset, -84);
  assert.equal(rtlCommit.committed, true);

  // LTR: start=left, end=right => positive dx is valid, negative dx is ignored
  const ltrOpp = evaluateStartToEndSwipe(-50, { isRtl: false });
  assert.equal(ltrOpp.distance, 0);
  assert.equal(ltrOpp.offset, 0);

  const ltrCommit = evaluateStartToEndSwipe(50, { isRtl: false, threshold: 40, maxOffset: 84 });
  assert.equal(ltrCommit.distance, 50);
  assert.equal(ltrCommit.offset, 50);
  assert.equal(ltrCommit.committed, true);
});
