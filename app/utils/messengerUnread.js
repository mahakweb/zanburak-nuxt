/**
 * Helpers for locating the first unread message when opening a conversation
 * and deciding whether unread messages overflow a single ChatArea viewport
 * enough to show the "New messages" divider banner and scroll-to-bottom FAB.
 */

export function isCountableUnreadMessage(m, meId = null) {
  if (!m) return false;
  if (meId != null && m.user_id != null && Number(m.user_id) === Number(meId)) {
    return false;
  }
  if (m.type === 'system') {
    if (m.meta?.event === 'call_log' || m.type === 'call_log' || m.type === 'call') {
      return true;
    }
    if (typeof m.body === 'string' && m.body.trim().startsWith('{')) {
      try {
        const parsed = JSON.parse(m.body);
        if (parsed && parsed.event === 'call_log') return true;
      } catch {
        return false;
      }
    }
    return false;
  }
  return true;
}

export function findFirstUnreadMessageId(
  messages = [],
  {
    unreadCount = 0,
    lastReadMessageId = null,
    lastReadAtMs = null,
    hintFirstUnreadId = null,
    alreadyReadIds = null,
    meId = null,
  } = {}
) {
  if (!Array.isArray(messages) || !messages.length) return null;
  const count = Number(unreadCount) || 0;
  if (count <= 0) return null;

  const readSet = new Set();
  if (alreadyReadIds) {
    for (const rid of alreadyReadIds) {
      if (rid != null) {
        readSet.add(String(rid));
      }
    }
  }
  const isAlreadyRead = (m) => !!(m && readSet.has(String(m.id)));

  const incoming = messages.filter((m) => isCountableUnreadMessage(m, meId) && !isAlreadyRead(m));
  if (!incoming.length) return null;

  const cursorId = lastReadMessageId != null ? Number(lastReadMessageId) : 0;
  if (Number.isFinite(cursorId) && cursorId > 0) {
    const byId = incoming.find((m) => {
      const idNum = Number(m.id);
      return Number.isFinite(idNum) && idNum > cursorId;
    });
    if (byId) return byId.id;
  }

  const cursorTs = lastReadAtMs != null ? Number(lastReadAtMs) : 0;
  if (Number.isFinite(cursorTs) && cursorTs > 0) {
    const byTime = incoming.find((m) => {
      const t = Date.parse(m.created_at || '');
      return Number.isFinite(t) && t > cursorTs;
    });
    if (byTime) return byTime.id;
  }

  if (hintFirstUnreadId != null) {
    const hinted = incoming.find((m) => m.id === hintFirstUnreadId || Number(m.id) === Number(hintFirstUnreadId));
    if (hinted) return hinted.id;
  }

  const idx = Math.max(0, incoming.length - Math.max(1, count));
  return incoming[idx]?.id ?? null;
}

export function countUnreadFromMessageId(messages = [], firstUnreadId = null, meId = null) {
  if (!Array.isArray(messages) || !messages.length || firstUnreadId == null) return 0;
  const startIdx = messages.findIndex(
    (m) => m && (m.id === firstUnreadId || Number(m.id) === Number(firstUnreadId))
  );
  if (startIdx < 0) return 0;
  let total = 0;
  for (let i = startIdx; i < messages.length; i++) {
    if (isCountableUnreadMessage(messages[i], meId)) total++;
  }
  return total;
}

/**
 * Show the "New messages" divider bar and jump to the first unread message ONLY
 * when the unread span exceeds one ChatArea viewport (leaving scrollable
 * unread messages below / insufficient room for older context above).
 * When 1-2 (or a few) messages fit comfortably in one viewport alongside older
 * messages, omit the divider and stay scrolled to the bottom.
 */
export function shouldShowUnreadDivider({
  unreadTotalHeight = 0,
  viewportHeight = 0,
  targetScrollTop = 0,
  maxScrollTop = 0,
} = {}) {
  const vh = Number(viewportHeight) || 0;
  const uh = Number(unreadTotalHeight) || 0;
  if (vh <= 0 || uh <= 0) return false;
  if (uh <= Math.max(0, vh - 64)) return false;
  if ((Number(maxScrollTop) - Number(targetScrollTop)) <= 40) return false;
  return true;
}
