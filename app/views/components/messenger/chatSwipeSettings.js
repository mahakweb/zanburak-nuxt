export const CHAT_SWIPE_STORAGE_KEY = 'messenger_chat_swipe_action';

export const CHAT_SWIPE_ACTIONS = ['archive', 'delete', 'mute', 'read', 'none'];

export function normalizeChatSwipeAction(value) {
  return CHAT_SWIPE_ACTIONS.includes(value) ? value : 'archive';
}

export function readChatSwipeAction() {
  if (typeof window === 'undefined') return 'archive';
  try {
    return normalizeChatSwipeAction(window.localStorage.getItem(CHAT_SWIPE_STORAGE_KEY));
  } catch (e) {
    return 'archive';
  }
}

export function writeChatSwipeAction(action) {
  const next = normalizeChatSwipeAction(action);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CHAT_SWIPE_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent('messenger-swipe-setting-changed', { detail: next }));
    } catch (e) { /* noop */ }
  }
  return next;
}

/**
 * Evaluates a single-direction start-to-end swipe gesture.
 * - RTL (start = right, end = left): only negative dx is allowed.
 * - LTR (start = left, end = right): only positive dx is allowed.
 */
export function evaluateStartToEndSwipe(dx, { isRtl = true, threshold = 40, maxOffset = 84 } = {}) {
  const dirSign = isRtl ? -1 : 1;
  const directed = dx * dirSign;
  if (directed <= 0) {
    return { offset: 0, distance: 0, progress: 0, committed: false };
  }
  const clamped = Math.min(directed, maxOffset);
  const offset = clamped * dirSign;
  return {
    offset,
    distance: clamped,
    progress: Math.min(1, clamped / threshold),
    committed: clamped >= threshold,
  };
}
