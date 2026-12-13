/**
 * Shared helpers for parsing and formatting Messenger call_log messages
 * consistently across MessageBubble, ReplyQuotePreview, and ChatArea.
 */

export function parseCallLogData(message) {
  if (!message || typeof message !== 'object') return null;
  if (message.meta?.event === 'call_log') {
    try {
      const parsed = typeof message.body === 'string' && message.body.trim().startsWith('{')
        ? JSON.parse(message.body)
        : {};
      return { ...message.meta, ...parsed };
    } catch (e) {
      return message.meta;
    }
  }
  if (typeof message.body === 'string' && message.body.includes('"call_log"')) {
    const trimmed = message.body.trim();
    if (trimmed.startsWith('{') && (message.type === 'system' || message.type === 'call_log' || !message.type || message.type === 'text')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed?.event === 'call_log') return parsed;
      } catch (e) { /* noop */ }
    }
  }
  return null;
}

export function isCallLogMessage(message) {
  return !!parseCallLogData(message);
}

export function isCallLogMine(message, meId, data = null) {
  const d = data || parseCallLogData(message);
  if (meId != null && d?.caller_id != null) {
    return Number(d.caller_id) === Number(meId);
  }
  if (meId != null && message?.user_id != null) {
    return Number(message.user_id) === Number(meId);
  }
  return false;
}

function normalizeCallStatus(status) {
  const st = String(status || 'ended').toLowerCase();
  if (st === 'declined') return 'rejected';
  if (st === 'canceled') return 'cancelled';
  if (st === 'unanswered' || st === 'no_answer' || st === 'timeout') return 'missed';
  if (st === 'answered' || st === 'connected' || st === 'completed') return 'ended';
  return st;
}

export function isCallLogFailedOrMissed(data) {
  const st = normalizeCallStatus(data?.status);
  return st === 'missed' || st === 'rejected' || st === 'cancelled' || st === 'failed';
}

export function formatCallDurationClock(seconds) {
  const sec = Number(seconds) || 0;
  if (sec <= 0) return '';
  const m = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function getCallLogTitle(t, _data, isMine) {
  return t(isMine ? 'messenger.callOutgoing' : 'messenger.callIncoming');
}

export function getCallLogSubtitle(t, data) {
  const d = data || {};
  const st = normalizeCallStatus(d.status);

  if (st === 'ended') {
    const clock = formatCallDurationClock(d.duration_seconds);
    const answered = t('messenger.callAnswered');
    return clock ? `${answered} · ${clock}` : answered;
  }

  if (st === 'rejected') return t('messenger.callDeclined');
  if (st === 'missed') return t('messenger.callMissed');
  if (st === 'cancelled') return t('messenger.callCancelled');
  if (st === 'failed') return t('messenger.callFailed');
  return t('messenger.callEnded');
}

export function getCallLogSummary(t, data, isMine) {
  const d = data || {};
  const isVideo = d.call_type === 'video';
  const st = normalizeCallStatus(d.status);
  if (isMine) {
    if (st === 'cancelled') return t(isVideo ? 'messenger.callOutgoingCancelledVideo' : 'messenger.callOutgoingCancelled');
    if (st === 'rejected') return t(isVideo ? 'messenger.callOutgoingDeclinedVideo' : 'messenger.callOutgoingDeclined');
    if (st === 'missed') return t(isVideo ? 'messenger.callOutgoingMissedVideo' : 'messenger.callOutgoingMissed');
    if (st === 'failed') return t(isVideo ? 'messenger.callOutgoingFailedVideo' : 'messenger.callOutgoingFailed');
  } else {
    if (st === 'cancelled') return t(isVideo ? 'messenger.callIncomingCancelledVideo' : 'messenger.callIncomingCancelled');
    if (st === 'rejected') return t(isVideo ? 'messenger.callIncomingDeclinedVideo' : 'messenger.callIncomingDeclined');
    if (st === 'missed') return t(isVideo ? 'messenger.callIncomingMissedVideo' : 'messenger.callIncomingMissed');
    if (st === 'failed') return t(isVideo ? 'messenger.callIncomingFailedVideo' : 'messenger.callIncomingFailed');
  }
  const title = t(isMine ? (isVideo ? 'messenger.callOutgoingVideo' : 'messenger.callOutgoingAudio') : (isVideo ? 'messenger.callIncomingVideo' : 'messenger.callIncomingAudio'));
  if (st === 'ended') {
    const clock = formatCallDurationClock(d.duration_seconds);
    if (clock) return `${title} (${clock})`;
  }
  return title;
}
