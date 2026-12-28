/**
 * Telegram-style Messenger notifications:
 * - Synthesized two-tone chime via Web Audio API (no external asset dependency)
 * - Catch-up burst cooldown so reconnecting with 20 missed messages beeps once
 * - Browser / ServiceWorker OS notifications (desktop + mobile PWA)
 */

const NOTIF_PREFS_KEY = 'messenger_notifications';
const PERM_ASKED_KEY = 'zb_msg_notif_perm_asked';

let audioCtx = null;
let audioUnlocked = false;
let lastSoundAt = 0;
let streamResumedAt = 0;
let catchupSoundPlayed = false;
let lastBrowserNotifAt = 0;

const DEFAULT_CONTEXT_PREFS = { enabled: true, sound: true, preview: true };

export function defaultNotificationPrefs() {
  return {
    sound: true,
    inChatSounds: true,
    inChatIncomingSound: true,
    inChatOutgoingSound: true,
    soundMode: 'system', // 'system' | 'always' | 'off'
    preview: true,
    badge: true,
    private: { ...DEFAULT_CONTEXT_PREFS },
    groups: { ...DEFAULT_CONTEXT_PREFS },
    channels: { ...DEFAULT_CONTEXT_PREFS },
  };
}

export function normalizeNotificationPrefs(v) {
  const base = defaultNotificationPrefs();
  if (!v || typeof v !== 'object') return base;
  base.sound = v.sound !== false;
  base.inChatSounds = v.inChatSounds !== false;
  base.inChatIncomingSound = v.inChatIncomingSound !== false;
  base.inChatOutgoingSound = v.inChatOutgoingSound !== false;
  base.soundMode = ['system', 'always', 'off'].includes(v.soundMode) ? v.soundMode : 'system';
  base.preview = v.preview !== false;
  base.badge = v.badge !== false;
  for (const ctx of ['private', 'groups', 'channels']) {
    const slice = v[ctx];
    if (slice && typeof slice === 'object') {
      base[ctx] = {
        enabled: slice.enabled !== false,
        sound: slice.sound !== false,
        preview: slice.preview !== false,
      };
    }
  }
  return base;
}

export function readNotificationPrefs() {
  if (typeof localStorage === 'undefined') {
    return defaultNotificationPrefs();
  }
  try {
    const v = JSON.parse(localStorage.getItem(NOTIF_PREFS_KEY));
    return normalizeNotificationPrefs(v);
  } catch (e) { /* noop */ }
  return defaultNotificationPrefs();
}

export function writeNotificationPrefs(next) {
  const normalized = normalizeNotificationPrefs(next);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(normalized));
    } catch (e) { /* noop */ }
  }
  return normalized;
}

export function isConversationMuted(conv) {
  if (!conv) return false;
  return !!(
    conv.is_muted
    || conv.pivot?.muted_at
    || conv.pivot?.notification_mode === 'mute'
  );
}

export function resolveNotificationPolicy(conv, msg, prefs = readNotificationPrefs()) {
  if (msg?.meta?.silent || isConversationMuted(conv)) {
    return { show: false, sound: false, preview: false };
  }
  const normalized = normalizeNotificationPrefs(prefs);
  const t = String(conv?.type || 'private');
  const ctx = t === 'group' ? 'groups' : (t === 'channel' ? 'channels' : 'private');
  const ctxPrefs = normalized[ctx] || DEFAULT_CONTEXT_PREFS;
  const show = ctxPrefs.enabled !== false;
  const sound = show && normalized.sound !== false && ctxPrefs.sound !== false;
  const preview = show && normalized.preview !== false && ctxPrefs.preview !== false;
  return { show, sound, preview };
}

export function getNotificationPermissionState() {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission || 'default';
}

export async function requestNotificationPermission({ force = false } = {}) {
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'granted' || Notification.permission === 'denied') {
    return Notification.permission;
  }
  if (!force && typeof localStorage !== 'undefined') {
    try {
      if (localStorage.getItem(PERM_ASKED_KEY) === '1') return Notification.permission;
      localStorage.setItem(PERM_ASKED_KEY, '1');
    } catch (e) { /* noop */ }
  }
  try {
    return await Notification.requestPermission();
  } catch (e) {
    return Notification.permission || 'default';
  }
}

export function markNotificationStreamResumed() {
  streamResumedAt = Date.now();
  catchupSoundPlayed = false;
}

export function unlockNotificationAudio() {
  if (typeof window === 'undefined') return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    audioUnlocked = true;
  } catch (e) { /* noop */ }
}

export function shouldPlayNotificationSound({ isAway = false, now = Date.now() } = {}) {
  const inCatchupWindow = streamResumedAt > 0 && (now - streamResumedAt) < 2500;
  if (inCatchupWindow) {
    if (catchupSoundPlayed) return false;
    catchupSoundPlayed = true;
    lastSoundAt = now;
    return true;
  }
  const minGap = isAway ? 3500 : 220;
  if (now - lastSoundAt < minGap) return false;
  lastSoundAt = now;
  return true;
}

export function resetNotificationCooldownState() {
  lastSoundAt = 0;
  streamResumedAt = 0;
  catchupSoundPlayed = false;
  lastBrowserNotifAt = 0;
}

export function resolveInChatSoundPolicy(conv, msg, prefs = readNotificationPrefs(), { direction = 'incoming' } = {}) {
  const normalized = normalizeNotificationPrefs(prefs);
  if (normalized.soundMode === 'off') return false;
  if (!normalized.inChatSounds) return false;
  if (direction === 'incoming' && !normalized.inChatIncomingSound) return false;
  if (direction === 'outgoing' && !normalized.inChatOutgoingSound) return false;
  if (direction === 'incoming' && (msg?.meta?.silent || isConversationMuted(conv))) return false;
  const t = String(conv?.type || 'private');
  const ctx = t === 'group' ? 'groups' : (t === 'channel' ? 'channels' : 'private');
  const ctxPrefs = normalized[ctx] || DEFAULT_CONTEXT_PREFS;
  return ctxPrefs.sound !== false;
}

let lastInChatIncomingAt = 0;
let lastInChatOutgoingAt = 0;
const recentIncomingSoundKeys = new Map();
const SOUND_DEDUPE_TTL_MS = 15000;

function isDuplicateIncomingSound(msg) {
  if (!msg || typeof msg !== 'object') return false;
  const now = Date.now();
  for (const [k, ts] of recentIncomingSoundKeys) {
    if (now - ts > SOUND_DEDUPE_TTL_MS) recentIncomingSoundKeys.delete(k);
  }
  const keys = [];
  if (msg.client_id) keys.push(`c:${msg.client_id}`);
  if (msg.id != null && Number(msg.id) > 0) keys.push(`i:${msg.id}`);
  if (!keys.length) return false;
  if (keys.some((k) => recentIncomingSoundKeys.has(k))) return true;
  keys.forEach((k) => recentIncomingSoundKeys.set(k, now));
  return false;
}

function getRunningAudioCtx() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (audioCtx.state !== 'running' && !audioUnlocked) return null;
    return audioCtx;
  } catch (e) {
    return null;
  }
}

export function playInChatIncomingSound({ conv = null, msg = null, force = false } = {}) {
  if (typeof window === 'undefined') return false;
  const prefs = readNotificationPrefs();
  if (!force) {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return false;
    if (prefs.soundMode === 'system' && typeof navigator !== 'undefined' && navigator.audioSession?.type === 'ambient') {
      return false;
    }
    if (!resolveInChatSoundPolicy(conv, msg, prefs, { direction: 'incoming' })) return false;
    if (isDuplicateIncomingSound(msg)) return false;
    const now = Date.now();
    if (now - lastInChatIncomingAt < 180) return false;
    lastInChatIncomingAt = now;
  }
  const ctx = getRunningAudioCtx();
  if (!ctx) return false;
  try {
    const t0 = ctx.currentTime + 0.008;
    const notes = [
      { freq: 783.99, start: t0, dur: 0.075, peak: 0.24 },
      { freq: 987.77, start: t0 + 0.06, dur: 0.11, peak: 0.28 },
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, n.start);
      gain.gain.setValueAtTime(0.0001, n.start);
      gain.gain.exponentialRampToValueAtTime(n.peak, n.start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, n.start + n.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(n.start);
      osc.stop(n.start + n.dur + 0.02);
    }
    return true;
  } catch (e) {
    return false;
  }
}

export function playInChatOutgoingSound({ conv = null, msg = null, force = false } = {}) {
  if (typeof window === 'undefined') return false;
  const prefs = readNotificationPrefs();
  if (!force) {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return false;
    if (prefs.soundMode === 'system' && typeof navigator !== 'undefined' && navigator.audioSession?.type === 'ambient') {
      return false;
    }
    if (!resolveInChatSoundPolicy(conv, msg, prefs, { direction: 'outgoing' })) return false;
    const now = Date.now();
    if (now - lastInChatOutgoingAt < 120) return false;
    lastInChatOutgoingAt = now;
  }
  const ctx = getRunningAudioCtx();
  if (!ctx) return false;
  try {
    const t0 = ctx.currentTime + 0.005;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, t0);
    osc.frequency.exponentialRampToValueAtTime(820, t0 + 0.055);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.26, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.105);
    return true;
  } catch (e) {
    return false;
  }
}

export function playNotificationSound({ isAway = false, force = false } = {}) {
  if (typeof window === 'undefined') return false;
  const prefs = readNotificationPrefs();
  if (!force && (prefs.soundMode === 'off' || !prefs.sound)) return false;
  if (!force && !shouldPlayNotificationSound({ isAway })) return false;

  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return false;
  try {
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    if (audioCtx.state !== 'running' && !audioUnlocked) return false;

    const t0 = audioCtx.currentTime + 0.01;
    // Soft Telegram-style two-note chime (C6 -> E6)
    const notes = [
      { freq: 1046.5, start: t0, dur: 0.09, peak: 0.24 },
      { freq: 1318.5, start: t0 + 0.075, dur: 0.14, peak: 0.28 },
    ];
    for (const n of notes) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n.freq, n.start);
      gain.gain.setValueAtTime(0.0001, n.start);
      gain.gain.exponentialRampToValueAtTime(n.peak, n.start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, n.start + n.dur);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(n.start);
      osc.stop(n.start + n.dur + 0.02);
    }
    return true;
  } catch (e) {
    return false;
  }
}

export async function showBrowserNotification({
  title,
  body,
  icon = '/icons/messenger-192.png',
  conversationId = null,
  silent = true,
  onClick = null,
} = {}) {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const now = Date.now();
  const inCatchup = streamResumedAt > 0 && (now - streamResumedAt) < 2500;
  const renotify = !inCatchup && (now - lastBrowserNotifAt > 3000);
  lastBrowserNotifAt = now;

  const tag = conversationId != null ? `zb-msg-${conversationId}` : 'zb-msg-general';
  const targetUrl = conversationId != null ? `/messenger/${conversationId}` : '/messenger';
  const options = {
    body: String(body || ''),
    icon: icon || '/icons/messenger-192.png',
    badge: '/icons/messenger-badge-96.png?v=2',
    tag,
    renotify,
    silent: !!silent,
    data: { url: targetUrl, conversationId },
  };

  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(() => resolve(null), 350)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title || 'پیام‌رسان زنبورک', options);
        return true;
      }
    }
  } catch (e) { /* fallback to Notification constructor */ }

  try {
    const n = new Notification(title || 'پیام‌رسان زنبورک', options);
    n.onclick = () => {
      try { window.focus(); } catch (e) { /* noop */ }
      if (typeof onClick === 'function') onClick({ conversationId, url: targetUrl });
      n.close();
    };
    return true;
  } catch (e) {
    return false;
  }
}

export function createNotificationDeduplicator(maxSize = 300) {
  const seen = new Set();
  const order = [];

  const addKey = (key) => {
    if (!key || seen.has(key)) return;
    seen.add(key);
    order.push(key);
    while (order.length > maxSize) {
      const oldest = order.shift();
      if (oldest) seen.delete(oldest);
    }
  };

  return {
    /**
     * Returns true if this message has already been processed for notification.
     * Records both msg.id and msg.client_id keys when new.
     */
    checkAndMark(msg, cid) {
      if (!msg) return false;
      const prefix = cid != null ? String(cid) : '';
      const keys = [];
      if (msg.id != null) keys.push(`id:${prefix}:${msg.id}`);
      if (msg.client_id) keys.push(`cid:${prefix}:${msg.client_id}`);
      if (!keys.length) return false;
      if (keys.some((k) => seen.has(k))) return true;
      keys.forEach(addKey);
      return false;
    },
    clear() {
      seen.clear();
      order.length = 0;
    },
  };
}

export function upsertGroupedInAppNotification(existingList = [], incoming = {}, maxCards = 3) {
  const list = Array.isArray(existingList) ? existingList : [];
  const cid = incoming.conversationId ?? null;
  const groupId = cid != null ? `chat-${cid}` : String(incoming.id || `msg-${Date.now()}`);
  const msgKey = String(incoming.messageId || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`);
  const now = incoming.updatedAt || Date.now();

  const msgEntry = {
    id: msgKey,
    text: String(incoming.body || ''),
    senderName: incoming.msgSenderName || incoming.senderName || '',
    time: incoming.time || now,
  };

  const prevIdx = list.findIndex(
    (n) => n && (n.id === groupId || (cid != null && n.conversationId != null && String(n.conversationId) === String(cid)))
  );

  if (prevIdx !== -1) {
    const prev = list[prevIdx];
    const prevMsgs = Array.isArray(prev.messages) ? prev.messages : [];
    if (incoming.messageId && prevMsgs.some((m) => String(m.id) === String(incoming.messageId))) {
      return list;
    }
    const updated = {
      ...prev,
      id: groupId,
      conversationId: cid,
      sender: incoming.sender || prev.sender,
      senderName: incoming.senderName || prev.senderName,
      body: incoming.body,
      count: (Number(prev.count) || prevMsgs.length || 1) + 1,
      messages: [...prevMsgs, msgEntry].slice(-12),
      updatedAt: now,
    };
    const rest = list.filter((_, idx) => idx !== prevIdx);
    return [updated, ...rest].slice(0, maxCards);
  }

  const created = {
    id: groupId,
    conversationId: cid,
    sender: incoming.sender || null,
    senderName: incoming.senderName || 'پیام جدید',
    body: incoming.body || '',
    count: 1,
    messages: [msgEntry],
    updatedAt: now,
  };
  return [created, ...list].slice(0, maxCards);
}

export function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (String(base64String || '').length % 4)) % 4);
  const base64 = (String(base64String || '') + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = typeof atob === 'function'
    ? atob(base64)
    : Buffer.from(base64, 'base64').toString('binary');
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

let cachedVapidKey = null;
let syncedPushKey = null;
let pushSubscribeInFlight = null;

export async function subscribeWebPush({ getPublicKey, saveSubscription, userId = null, force = false } = {}) {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return { ok: false, reason: 'ssr' };
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) {
    return { ok: false, reason: 'unsupported' };
  }
  if (Notification.permission !== 'granted') {
    return { ok: false, reason: 'permission' };
  }
  if (typeof getPublicKey !== 'function' || typeof saveSubscription !== 'function') {
    return { ok: false, reason: 'missing_handlers' };
  }
  if (pushSubscribeInFlight && !force) return pushSubscribeInFlight;

  pushSubscribeInFlight = (async () => {
    try {
      if (typeof navigator.serviceWorker.getRegistration === 'function') {
        const existingReg = await navigator.serviceWorker.getRegistration('/');
        if (!existingReg && typeof navigator.serviceWorker.register === 'function') {
          await navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => null);
        }
      }
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(() => resolve(null), 5000)),
      ]);
      if (!reg || !reg.pushManager) return { ok: false, reason: 'no_sw' };

      if (!cachedVapidKey || force) {
        cachedVapidKey = await getPublicKey();
      }
      if (!cachedVapidKey) return { ok: false, reason: 'no_vapid_key' };

      let sub = await reg.pushManager.getSubscription();
      if (!sub || force) {
        if (sub && force) {
          try { await sub.unsubscribe(); } catch (e) { /* noop */ }
        }
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(cachedVapidKey),
        });
      }

      if (!sub || !sub.endpoint) return { ok: false, reason: 'subscribe_failed' };
      const syncKey = `${userId ?? ''}:${sub.endpoint}`;
      if (!force && syncedPushKey === syncKey) {
        return { ok: true, endpoint: sub.endpoint, cached: true };
      }

      const json = typeof sub.toJSON === 'function' ? sub.toJSON() : {};
      const contentEncoding = (Array.isArray(PushManager.supportedContentEncodings) && PushManager.supportedContentEncodings[0])
        || 'aes128gcm';

      await saveSubscription({
        endpoint: sub.endpoint,
        keys: {
          p256dh: json.keys?.p256dh || '',
          auth: json.keys?.auth || '',
        },
        content_encoding: contentEncoding,
      });

      syncedPushKey = syncKey;
      return { ok: true, endpoint: sub.endpoint };
    } catch (e) {
      return { ok: false, reason: 'error', error: e?.message || String(e) };
    } finally {
      pushSubscribeInFlight = null;
    }
  })();

  return pushSubscribeInFlight;
}

export async function unsubscribeWebPush({ deleteSubscription } = {}) {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return false;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return true;
    const endpoint = sub.endpoint;
    if (typeof deleteSubscription === 'function' && endpoint) {
      try { await deleteSubscription(endpoint); } catch (e) { /* noop */ }
    }
    await sub.unsubscribe();
    if (syncedPushKey && endpoint && syncedPushKey.endsWith(`:${endpoint}`)) syncedPushKey = null;
    return true;
  } catch (e) {
    return false;
  }
}
