/**
 * Centralized mobile interaction managers for Telegram-like messenger UX.
 * Overlay stacking, history-backed back navigation, keyboard state, and
 * ghost-click grace shared by confirm sheets / drawers.
 */

/** Ignore backdrop clicks for this long after open (mobile ghost-click). */
export const OPEN_CLICK_GRACE_MS = 700;

/**
 * Run after the current pointer gesture finishes so a leftover click
 * cannot hit a freshly opened confirm backdrop.
 */
export function openAfterPointerSettled(fn, delayMs = 60) {
  if (typeof fn !== 'function') return;
  const run = () => {
    try { fn(); } catch { /* noop */ }
  };
  if (typeof window === 'undefined') {
    run();
    return;
  }
  window.setTimeout(() => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(run);
    } else {
      run();
    }
  }, delayMs);
}

export function withinOpenGrace(openedAtMs, graceMs = OPEN_CLICK_GRACE_MS) {
  if (!openedAtMs) return false;
  return Date.now() - openedAtMs < graceMs;
}

/* ------------------------------------------------------------------ */
/* Overlay stack                                                      */
/* ------------------------------------------------------------------ */

const overlays = new Map(); // id → { id, kind, priority, close }
let overlaySeq = 0;

/**
 * Register an open overlay. Returns an unregister function.
 * Higher priority closes first on back. Same priority → LIFO.
 */
export function registerOverlay({ kind = 'overlay', priority = 100, close } = {}) {
  const id = `ov-${++overlaySeq}`;
  overlays.set(id, {
    id,
    kind: String(kind || 'overlay'),
    priority: Number(priority) || 100,
    close: typeof close === 'function' ? close : null,
    openedAt: Date.now(),
  });
  return () => {
    overlays.delete(id);
  };
}

export function getTopOverlay() {
  if (!overlays.size) return null;
  let top = null;
  for (const entry of overlays.values()) {
    if (!top
      || entry.priority > top.priority
      || (entry.priority === top.priority && entry.openedAt >= top.openedAt)) {
      top = entry;
    }
  }
  return top;
}

export function hasOverlayOfKind(kind) {
  const k = String(kind || '');
  for (const entry of overlays.values()) {
    if (entry.kind === k) return true;
  }
  return false;
}

export function overlayCount() {
  return overlays.size;
}

/** Close the highest-priority overlay. Returns true if one was closed (or stepped back). */
export function closeTopOverlay() {
  const top = getTopOverlay();
  if (!top?.close) return false;
  let res;
  try {
    res = top.close();
  } catch {
    /* noop */
  }
  if (res !== 'keep') {
    overlays.delete(top.id);
  }
  return true;
}

export function clearOverlayStack() {
  overlays.clear();
}

/* Overlay priority bands (higher = closer first) */
export const OVERLAY_PRIORITY = {
  confirm: 900,
  mediaViewer: 850,
  hold: 840,
  sheet: 800,
  menu: 750,
  popover: 700,
  emoji: 650,
  panel: 600,
  search: 550,
  modal: 500,
};

/* ------------------------------------------------------------------ */
/* Keyboard manager                                                   */
/* ------------------------------------------------------------------ */

const keyboardListeners = new Set();
let keyboardOpen = false;
let keyboardHeight = 0;
let vvBound = false;

function notifyKeyboard() {
  const snap = { open: keyboardOpen, height: keyboardHeight };
  keyboardListeners.forEach((fn) => {
    try { fn(snap); } catch { /* noop */ }
  });
}

function readKeyboardFromViewport() {
  if (typeof window === 'undefined') {
    keyboardOpen = false;
    keyboardHeight = 0;
    return;
  }
  const vv = window.visualViewport;
  if (!vv) {
    keyboardOpen = false;
    keyboardHeight = 0;
    return;
  }
  const inset = Math.max(0, Math.round(window.innerHeight - vv.height - (vv.offsetTop || 0)));
  keyboardHeight = inset;
  keyboardOpen = inset > 80;
}

function onViewportChange() {
  readKeyboardFromViewport();
  notifyKeyboard();
}

function ensureKeyboardBinding() {
  if (vvBound || typeof window === 'undefined') return;
  vvBound = true;
  readKeyboardFromViewport();
  window.addEventListener('resize', onViewportChange);
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', onViewportChange);
    window.visualViewport.addEventListener('scroll', onViewportChange);
  }
}

export function isKeyboardOpen() {
  ensureKeyboardBinding();
  readKeyboardFromViewport();
  return keyboardOpen;
}

export function getKeyboardHeight() {
  ensureKeyboardBinding();
  readKeyboardFromViewport();
  return keyboardHeight;
}

export function subscribeKeyboard(fn) {
  if (typeof fn !== 'function') return () => {};
  ensureKeyboardBinding();
  keyboardListeners.add(fn);
  fn({ open: keyboardOpen, height: keyboardHeight });
  return () => keyboardListeners.delete(fn);
}

/** Blur active editable so soft keyboard collapses. */
export function dismissKeyboard() {
  if (typeof document === 'undefined') return false;
  const el = document.activeElement;
  if (!el) return false;
  const tag = (el.tagName || '').toLowerCase();
  const editable = tag === 'textarea' || tag === 'input' || el.isContentEditable;
  if (!editable) return false;
  try { el.blur(); } catch { /* noop */ }
  return true;
}

/* ------------------------------------------------------------------ */
/* Navigation / History stack (Single Source of Truth)                */
/* ------------------------------------------------------------------ */

const HISTORY_KEY = 'mzrNav';
const TRAP_KEY = 'mzrTrap';
const NAV_ID_KEY = 'mzrNavId';
const SEQ_KEY = 'mzrSeq';
const URL_KEY = 'mzrUrl';
const MAX_GESTURE_CUSHION = 16;
let navInstanceSeq = 0;

function hasRealUserActivation() {
  if (typeof navigator === 'undefined' || !navigator.userActivation) return true;
  return !!navigator.userActivation.isActive;
}

function readCurrentRelativeUrl() {
  if (typeof window === 'undefined' || !window.location) return '/';
  const path = window.location.pathname || '/';
  const search = window.location.search || '';
  const hash = window.location.hash || '';
  return `${path}${search}${hash}` || '/';
}

export function isNonMessengerInternalPath(rawPath) {
  if (typeof rawPath !== 'string') return false;
  const p = rawPath.trim();
  if (!p.startsWith('/') || p.startsWith('//')) return false;
  if (p === '/messenger' || p.startsWith('/messenger/') || p.startsWith('/messenger?')) {
    return false;
  }
  return true;
}

function extractSameOriginNonMessengerPath(rawUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl || typeof window === 'undefined' || !window.location) {
    return null;
  }
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.origin !== window.location.origin) return null;
    const rel = `${parsed.pathname || '/'}${parsed.search || ''}${parsed.hash || ''}`;
    return isNonMessengerInternalPath(rel) ? rel : null;
  } catch {
    return null;
  }
}

function cloneRouterState(state) {
  if (!state || typeof state !== 'object') return {};
  const out = {};
  for (const key of Object.keys(state)) {
    const val = state[key];
    if (val === undefined || typeof val === 'function') continue;
    if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
      out[key] = val;
    } else if (key === 'scroll' && typeof val === 'object') {
      out.scroll = {
        left: Number(val.left) || 0,
        top: Number(val.top) || 0,
      };
    }
  }
  return out;
}

/**
 * Create a unified navigation / history controller for Android, Browser Back,
 * Escape key, and internal header Back buttons.
 *
 * Guarantees:
 * - Capture-phase `popstate` runs BEFORE Vue Router so back never leaks out of
 *   `/messenger` or jumps to a stale URL/chat.
 * - Trap states preserve Vue Router metadata (`current`, `back`, `position`)
 *   AND pass explicit `activeUrl` to `pushState`, never cloning popped foreign state.
 * - `$router.replace` updates can re-stamp the trap via `stampTrap()` without
 *   pushing duplicate entries or stripping trap state.
 * - `stepBack()` is the single source of truth called by OS back, browser back,
 *   and internal Back triggers alike.
 */
export function createNavigationHistory({ onBack, onRootBack, isAtRoot, isLocked } = {}) {
  const instanceId = `mzr-nav-${++navInstanceSeq}`;
  let armed = false;
  let exited = false;
  let handling = false;
  let seq = 0;
  let activeUrl = '/';
  let entryReturnPath = null;
  let savedRouterState = {};
  let gestureListenersBound = false;
  let gestureCushion = 0;

  function captureEntryReturnIfUnset() {
    if (entryReturnPath !== null || typeof window === 'undefined') return;
    const stateBack = window.history?.state?.back;
    if (isNonMessengerInternalPath(stateBack)) {
      entryReturnPath = stateBack;
      return;
    }
    if (typeof document !== 'undefined' && (window.history?.length || 0) > 1) {
      const refPath = extractSameOriginNonMessengerPath(document.referrer);
      if (refPath) {
        entryReturnPath = refPath;
        return;
      }
    }
    entryReturnPath = '';
  }

  function hasTrapOnTop() {
    if (typeof window === 'undefined') return true;
    const st = window.history?.state;
    return !!(st && typeof st === 'object' && st[NAV_ID_KEY] === instanceId && st[TRAP_KEY] === true);
  }

  function buildTrapState(baseState, url, { push = false } = {}) {
    const clean = cloneRouterState(baseState);
    const basePos = typeof clean.position === 'number' ? clean.position : 0;
    const nextPos = push ? basePos + 1 : basePos;
    return {
      ...clean,
      back: push ? (clean.current || url) : (clean.back ?? null),
      current: url,
      forward: null,
      position: nextPos,
      replaced: !push,
      [HISTORY_KEY]: true,
      [TRAP_KEY]: true,
      [NAV_ID_KEY]: instanceId,
      [SEQ_KEY]: ++seq,
      [URL_KEY]: url,
    };
  }

  function pushTrap({ useSaved = false, requireUserActivation = true } = {}) {
    if (typeof window === 'undefined') return false;
    if (requireUserActivation && !hasRealUserActivation()) return false;
    try {
      const targetUrl = activeUrl || readCurrentRelativeUrl();
      const base = useSaved
        ? savedRouterState
        : cloneRouterState(window.history?.state);
      const trapState = buildTrapState(base, targetUrl, { push: true });
      window.history.pushState(trapState, '', targetUrl);
      savedRouterState = cloneRouterState(window.history?.state || trapState);
      gestureCushion = Math.min(MAX_GESTURE_CUSHION, gestureCushion + 1);
      return true;
    } catch {
      return false;
    }
  }

  function setPendingUrl(nextUrl) {
    if (typeof nextUrl === 'string' && nextUrl.startsWith('/')) {
      activeUrl = nextUrl;
    }
  }

  function stampTrap(nextUrl) {
    if (!armed || exited || typeof window === 'undefined') return;
    const targetUrl = (typeof nextUrl === 'string' && nextUrl.startsWith('/'))
      ? nextUrl
      : readCurrentRelativeUrl();
    activeUrl = targetUrl;
    try {
      const currentState = cloneRouterState(window.history?.state);
      const stamped = buildTrapState(currentState, targetUrl, { push: false });
      window.history.replaceState(stamped, '', targetUrl);
      savedRouterState = cloneRouterState(window.history?.state || stamped);
    } catch {
      /* noop */
    }
  }

  function stepBack() {
    if (typeof isLocked === 'function' && isLocked()) {
      return true;
    }
    const handled = typeof onBack === 'function' ? !!onBack() : false;
    if (handled) return true;

    const atRoot = typeof isAtRoot === 'function' ? !!isAtRoot() : true;
    if (atRoot || !handled) {
      if (typeof onRootBack === 'function') onRootBack();
      return true;
    }
    return false;
  }

  function onPopState(e) {
    if (!armed || exited || handling) return;
    handling = true;
    try {
      if (e && typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation();
      if (e && typeof e.stopPropagation === 'function') e.stopPropagation();
      if (e && typeof e.preventDefault === 'function') e.preventDefault();

      if (gestureCushion > 0) {
        gestureCushion -= 1;
      }

      // Keep the address bar & Vue Router state aligned on the current messenger URL
      // using replaceState (never pushState without a real user gesture, which triggers
      // Chrome/Android's History Manipulation Intervention and skips back to prior sites).
      stampTrap(activeUrl);
      stepBack();
    } finally {
      handling = false;
    }
  }

  function onUserGesture(e) {
    if (!armed || exited || handling) return;
    if (e?.type === 'keydown' && e.repeat) return;
    // Push at most 1 entry per DOM gesture event so Chromium never flags
    // same-tick multi-push bursts as history manipulation.
    if (e?.type === 'click') {
      if (gestureCushion < 2) {
        pushTrap({ useSaved: false, requireUserActivation: false });
      }
      return;
    }
    if (gestureCushion < MAX_GESTURE_CUSHION) {
      pushTrap({ useSaved: false, requireUserActivation: false });
    }
  }

  function bindListeners() {
    if (typeof window === 'undefined') return;
    window.addEventListener('popstate', onPopState, true);
    if (!gestureListenersBound) {
      gestureListenersBound = true;
      window.addEventListener('pointerdown', onUserGesture, { capture: true, passive: true });
      window.addEventListener('click', onUserGesture, { capture: true, passive: true });
      window.addEventListener('keydown', onUserGesture, { capture: true, passive: true });
    }
  }

  function unbindListeners() {
    if (typeof window === 'undefined') return;
    window.removeEventListener('popstate', onPopState, true);
    if (gestureListenersBound) {
      gestureListenersBound = false;
      window.removeEventListener('pointerdown', onUserGesture, true);
      window.removeEventListener('click', onUserGesture, true);
      window.removeEventListener('keydown', onUserGesture, true);
    }
  }

  function arm() {
    if (typeof window === 'undefined') return;
    exited = false;
    activeUrl = readCurrentRelativeUrl();
    captureEntryReturnIfUnset();
    if (!armed) {
      armed = true;
      // Only push immediately if the browser currently has active user activation
      // (e.g. SPA navigation into /messenger). Otherwise wait for the first user
      // gesture so Chrome never flags the entry as skippable history manipulation.
      if (hasRealUserActivation() && gestureCushion === 0) {
        pushTrap({ useSaved: false, requireUserActivation: true });
      } else {
        stampTrap(activeUrl);
      }
      bindListeners();
      return;
    }
    stampTrap(activeUrl);
  }

  function rearm() {
    exited = false;
    armed = false;
    gestureCushion = 0;
    arm();
  }

  function disarm() {
    if (typeof window === 'undefined') {
      armed = false;
      return;
    }
    armed = false;
    unbindListeners();
  }

  /** Temporarily allow a real history exit (after user confirms leave). */
  function allowExit(navigate) {
    exited = true;
    disarm();
    if (typeof navigate === 'function') return navigate();
    return undefined;
  }

  function getEntryReturnPath() {
    return isNonMessengerInternalPath(entryReturnPath) ? entryReturnPath : null;
  }

  return {
    arm,
    rearm,
    disarm,
    allowExit,
    pushTrap,
    stepBack,
    stampTrap,
    setPendingUrl,
    getEntryReturnPath,
    getGestureCushion: () => gestureCushion,
    isArmed: () => armed && !exited,
    _instanceId: instanceId,
  };
}

/**
 * Priority-ordered back step helper used by MessengerPage.
 * Each handler returns true if it consumed the back press.
 */
export function runBackPriority(handlers = []) {
  for (const fn of handlers) {
    if (typeof fn !== 'function') continue;
    try {
      if (fn()) return true;
    } catch {
      /* continue */
    }
  }
  return false;
}
