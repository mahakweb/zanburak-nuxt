/**
 * Comprehensive verification of Messenger unified Back Navigation (Single Source of Truth):
 * - Capture-phase popstate interception + Vue Router state/URL preservation
 * - syncChatUrl stampTrap without history bloat or state loss
 * - Lock-screen protection, overlay LIFO stack, MRU / visibility-aware back steps
 * - Exact Persian Exit Confirmation Sheet labels & safe exit behavior
 * - Vue SFC template & script parse checks for all edited components
 *
 * Runs with: node --test tests/messenger/back-navigation.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

import {
  createNavigationHistory,
  runBackPriority,
  registerOverlay,
  getTopOverlay,
  closeTopOverlay,
  clearOverlayStack,
  OVERLAY_PRIORITY,
  isNonMessengerInternalPath,
} from '../../app/views/components/messenger/interactionManagers.js';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nuxtRoot = path.resolve(__dirname, '../..');

function createMockBrowserEnv({
  initialHref = '/messenger',
  initialEntries = [{ url: '/messenger', state: { back: null, current: '/messenger', position: 0 }, skippable: false }],
  referrer = '',
  initialUserActivation = false,
} = {}) {
  const entries = initialEntries.map((e) => ({
    url: e.url,
    state: e.state ? { ...e.state } : null,
    skippable: !!e.skippable,
    external: !!e.external,
  }));
  let index = entries.length - 1;
  const captureListeners = new Map();
  const bubbleListeners = new Map();
  let windowClosed = false;
  let userActivationActive = !!initialUserActivation;

  const parseRel = (url) => {
    const u = new URL(url, 'https://zanburak.test');
    return `${u.pathname}${u.search}${u.hash}` || '/';
  };

  const syncLocation = () => {
    const cur = entries[index]?.url || initialHref;
    const u = new URL(cur, 'https://zanburak.test');
    mockWindow.location.pathname = u.pathname;
    mockWindow.location.search = u.search;
    mockWindow.location.hash = u.hash;
    mockWindow.location.href = u.href;
  };

  const dispatchDom = (type) => {
    const caps = captureListeners.get(type) || [];
    for (const fn of [...caps]) fn({ type });
    const bubs = bubbleListeners.get(type) || [];
    for (const fn of [...bubs]) fn({ type });
  };

  const mockWindow = {
    location: {
      origin: 'https://zanburak.test',
      pathname: '/messenger',
      search: '',
      hash: '',
      href: `https://zanburak.test${initialHref}`,
    },
    get closed() {
      return windowClosed;
    },
    close() {
      if (mockWindow._allowClose) windowClosed = true;
    },
    _allowClose: false,
    history: {
      get length() {
        return entries.length;
      },
      get state() {
        return entries[index]?.state ?? null;
      },
      pushState(state, _title, url) {
        entries.splice(index + 1);
        const nextUrl = url ? parseRel(url) : entries[index]?.url || '/';
        // Simulate Chromium History Manipulation Intervention:
        // pushState without transient user activation is marked skippable!
        entries.push({
          url: nextUrl,
          state: state ? { ...state } : null,
          skippable: !userActivationActive,
          external: false,
        });
        index = entries.length - 1;
        syncLocation();
      },
      replaceState(state, _title, url) {
        const nextUrl = url ? parseRel(url) : entries[index]?.url || '/';
        entries[index] = {
          url: nextUrl,
          state: state ? { ...state } : null,
          skippable: entries[index]?.skippable ?? false,
          external: entries[index]?.external ?? false,
        };
        syncLocation();
      },
      back() {
        if (index <= 0) return;
        // Chromium History Manipulation Intervention skips skippable entries on Back!
        let target = index - 1;
        while (target > 0 && entries[target]?.skippable) {
          target -= 1;
        }
        index = target;
        syncLocation();
        if (entries[index]?.external) {
          // Cross-origin navigation (e.g. Google Search): page unloaded, no popstate on SPA!
          return;
        }
        const prevActivation = userActivationActive;
        userActivationActive = false;
        try {
          const state = entries[index]?.state ?? null;
          let stoppedImmediate = false;
          const evt = {
            state,
            stopImmediatePropagation() { stoppedImmediate = true; },
            stopPropagation() {},
            preventDefault() {},
          };
          const caps = captureListeners.get('popstate') || [];
          for (const fn of [...caps]) {
            fn(evt);
          }
          if (!stoppedImmediate) {
            const bubs = bubbleListeners.get('popstate') || [];
            for (const fn of [...bubs]) {
              fn(evt);
            }
          }
        } finally {
          userActivationActive = prevActivation;
        }
      },
    },
    addEventListener(type, fn, opts) {
      const cap = typeof opts === 'boolean' ? opts : !!opts?.capture;
      const map = cap ? captureListeners : bubbleListeners;
      if (!map.has(type)) map.set(type, []);
      map.get(type).push(fn);
    },
    removeEventListener(type, fn, opts) {
      const cap = typeof opts === 'boolean' ? opts : !!opts?.capture;
      const map = cap ? captureListeners : bubbleListeners;
      const arr = map.get(type);
      if (!arr) return;
      map.set(type, arr.filter((item) => item !== fn));
    },
  };

  syncLocation();
  globalThis.window = mockWindow;
  globalThis.document = { referrer };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      userActivation: {
        get isActive() {
          return userActivationActive;
        },
      },
    },
  });

  return {
    mockWindow,
    triggerUserTap: (fn) => {
      userActivationActive = true;
      try {
        dispatchDom('pointerdown');
        if (typeof fn === 'function') fn();
        dispatchDom('click');
      } finally {
        userActivationActive = false;
      }
    },
    getStack: () => entries.map((e) => ({ ...e })),
    getIndex: () => index,
    addBubbleListener: (type, fn) => mockWindow.addEventListener(type, fn, false),
  };
}

test('Scenario 1 & 2 & 3: nested settings + profile + overlay back steps strictly 1 level via popstate and internal triggers', () => {
  clearOverlayStack();
  const vueRouterPopCalls = [];
  const env = createMockBrowserEnv({
    initialHref: '/messenger/chatA',
    initialEntries: [
      { url: '/courses', state: { back: null, current: '/courses', position: 0 } },
      { url: '/messenger/chatA', state: { back: '/courses', current: '/messenger/chatA', position: 1 } },
    ],
  });
  // Register bubble-phase Vue Router listener BEFORE Messenger mounts
  env.addBubbleListener('popstate', () => {
    vueRouterPopCalls.push(env.mockWindow.location.pathname);
  });

  // Simulated reactive messenger navigation state matching MessengerPage/MenuPanel/GroupInfoPanel
  const state = {
    locked: false,
    exitSheetOpen: false,
    activeChatId: 'chatA',
    profileOpen: false,
    profileView: null, // null | 'groupInfo' | 'memberProfile'
    menuPath: [], // e.g. ['root', 'settings', 'privacy', 'privacyDetail', 'privacyException']
    chatOverlays: [], // ['search', 'emoji', 'msgMenu', 'mediaViewer']
    keyboardOpen: false,
  };

  const handleMessengerBack = () => runBackPriority([
    () => {
      if (state.exitSheetOpen) {
        state.exitSheetOpen = false;
        return true;
      }
      const top = getTopOverlay();
      if (top) return closeTopOverlay();
      return false;
    },
    () => {
      if (state.chatOverlays.length) {
        state.chatOverlays.pop();
        return true;
      }
      return false;
    },
    () => {
      if (state.keyboardOpen) {
        state.keyboardOpen = false;
        return true;
      }
      return false;
    },
    () => {
      if (state.menuPath.length) {
        state.menuPath.pop();
        return true;
      }
      return false;
    },
    () => {
      if (state.profileOpen) {
        if (state.profileView === 'memberProfile') {
          state.profileView = 'groupInfo';
          return true;
        }
        state.profileOpen = false;
        state.profileView = null;
        return true;
      }
      return false;
    },
    () => {
      if (state.activeChatId) {
        state.activeChatId = null;
        return true;
      }
      return false;
    },
  ]);

  const isAtRoot = () => (
    !state.exitSheetOpen
    && !state.activeChatId
    && !state.profileOpen
    && !state.menuPath.length
    && !state.chatOverlays.length
    && !state.keyboardOpen
  );

  const nav = createNavigationHistory({
    isLocked: () => state.locked,
    isAtRoot,
    onBack: handleMessengerBack,
    onRootBack: () => { state.exitSheetOpen = true; },
  });
  nav.arm();

  // Verify entry return path captured /courses (not /messenger)
  assert.equal(nav.getEntryReturnPath(), '/courses');

  // Simulate real user gestures before tapping into nested states
  env.triggerUserTap(() => { state.profileOpen = true; state.profileView = 'groupInfo'; });
  env.triggerUserTap(() => { state.profileView = 'memberProfile'; });
  env.triggerUserTap(() => { state.chatOverlays.push('search'); });
  env.triggerUserTap(() => { state.chatOverlays.push('emoji'); });
  env.triggerUserTap(() => { state.chatOverlays.push('msgMenu'); state.keyboardOpen = true; });
  env.triggerUserTap(() => { state.menuPath = ['root']; });
  env.triggerUserTap(() => { state.menuPath.push('settings'); });
  env.triggerUserTap(() => { state.menuPath.push('privacy'); });
  env.triggerUserTap(() => { state.menuPath.push('privacyDetail'); });
  env.triggerUserTap(() => { state.menuPath.push('privacyException'); });

  // Simulate OS Back presses one by one and confirm EVERY press drops exactly 1 layer
  env.mockWindow.history.back(); // closes msgMenu (highest overlay)
  assert.deepEqual(state.chatOverlays, ['search', 'emoji']);
  assert.equal(env.mockWindow.location.pathname, '/messenger/chatA');
  assert.equal(vueRouterPopCalls.length, 0, 'Vue Router bubble popstate must be blocked');

  // Internal UI button trigger shares the EXACT same stepBack()
  nav.stepBack(); // closes emoji
  assert.deepEqual(state.chatOverlays, ['search']);
  env.mockWindow.history.back(); // closes search
  assert.deepEqual(state.chatOverlays, []);
  env.mockWindow.history.back(); // dismisses soft keyboard
  assert.equal(state.keyboardOpen, false);

  // Now step down nested settings 1 level per Back press
  for (const expectedTop of ['privacyDetail', 'privacy', 'settings', 'root']) {
    env.mockWindow.history.back();
    assert.equal(state.menuPath[state.menuPath.length - 1], expectedTop);
    assert.equal(state.activeChatId, 'chatA');
  }
  env.mockWindow.history.back(); // closes menu root
  assert.deepEqual(state.menuPath, []);
  assert.equal(state.profileOpen, true);

  // MemberProfile -> GroupInfo -> closes Profile -> closes Chat -> Chat List
  env.mockWindow.history.back();
  assert.equal(state.profileView, 'groupInfo');
  env.mockWindow.history.back();
  assert.equal(state.profileOpen, false);
  env.mockWindow.history.back();
  assert.equal(state.activeChatId, null);

  // Update URL synchronously like syncChatUrl(null) + stampTrap('/messenger')
  nav.setPendingUrl('/messenger');
  env.mockWindow.history.replaceState({ back: '/courses', current: '/messenger', position: 2 }, '', '/messenger');
  nav.stampTrap('/messenger');
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  // At true root, pressing Back opens Exit Confirmation Bottom Sheet (does NOT leave page!)
  env.mockWindow.history.back();
  assert.equal(state.exitSheetOpen, true);
  assert.equal(env.mockWindow.location.pathname, '/messenger');
  assert.equal(vueRouterPopCalls.length, 0);

  // Tapping Stay in App closes Exit Sheet cleanly and restores cushion for next Back
  env.triggerUserTap(() => { state.exitSheetOpen = false; });
  assert.equal(state.exitSheetOpen, false);
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  // User interacts again on list root, then presses Back to re-open Exit Sheet and confirm Leave
  env.triggerUserTap();
  env.mockWindow.history.back();
  assert.equal(state.exitSheetOpen, true);
  let navigatedDest = null;
  nav.allowExit(() => {
    navigatedDest = nav.getEntryReturnPath();
  });
  assert.equal(navigatedDest, '/courses');
  assert.equal(nav.isArmed(), false);
});

test('Scenario 5 & 6: syncChatUrl replaceState does not break trap + AppLock blocks back behind lock screen', () => {
  const env = createMockBrowserEnv({
    initialHref: '/messenger',
    initialEntries: [
      { url: '/messenger', state: { back: null, current: '/messenger', position: 0 } },
    ],
  });

  let locked = true;
  let steppedBehindLock = 0;
  let rootExitCalls = 0;

  const nav = createNavigationHistory({
    isLocked: () => locked,
    isAtRoot: () => true,
    onBack: () => { steppedBehindLock += 1; return false; },
    onRootBack: () => { rootExitCalls += 1; },
  });
  nav.arm();

  // Standalone open has no non-messenger internal return route
  assert.equal(nav.getEntryReturnPath(), null);

  // Simulate switching to chatB via router.replace() which normally strips __mzrTrap
  nav.setPendingUrl('/messenger/chatB');
  env.mockWindow.history.replaceState({ back: null, current: '/messenger/chatB', position: 1 }, '', '/messenger/chatB');
  nav.stampTrap('/messenger/chatB');
  assert.equal(env.mockWindow.history.state.mzrTrap, true);
  assert.equal(env.mockWindow.location.pathname, '/messenger/chatB');

  // Pressing Back while AppLock is active stays trapped and NEVER runs onBack/onRootBack
  env.mockWindow.history.back();
  assert.equal(steppedBehindLock, 0);
  assert.equal(rootExitCalls, 0);
  assert.equal(env.mockWindow.location.pathname, '/messenger/chatB');

  // Unlock -> trigger user tap & Back works immediately and preserves URL
  locked = false;
  env.triggerUserTap();
  env.mockWindow.history.back();
  assert.equal(steppedBehindLock, 1);
  assert.equal(rootExitCalls, 1);
  assert.equal(env.mockWindow.location.pathname, '/messenger/chatB');
  nav.disarm();
});

test('Exact User Repro (Google Search -> Settings -> Data -> Private Chats -> Back -> Privacy -> Back): never escapes to Google Search', () => {
  const env = createMockBrowserEnv({
    initialHref: '/messenger',
    initialEntries: [
      { url: 'https://www.google.com/search?q=zanburak', state: null, skippable: false, external: true },
      { url: '/messenger', state: { back: null, current: '/messenger', position: 0 }, skippable: false },
    ],
    referrer: 'https://www.google.com/',
    initialUserActivation: false,
  });

  const stack = [];
  let exitSheetOpen = false;
  const nav = createNavigationHistory({
    isAtRoot: () => stack.length === 0 && !exitSheetOpen,
    onBack: () => {
      if (exitSheetOpen) {
        exitSheetOpen = false;
        return true;
      }
      if (stack.length) {
        stack.pop();
        return true;
      }
      return false;
    },
    onRootBack: () => { exitSheetOpen = true; },
  });
  nav.arm();

  // Came from external Google Search: entryReturnPath must be null
  assert.equal(nav.getEntryReturnPath(), null);

  // User taps: Menu -> Settings -> Data -> Private Chats
  env.triggerUserTap(() => stack.push('menu'));
  env.triggerUserTap(() => stack.push('settings'));
  env.triggerUserTap(() => stack.push('data'));
  env.triggerUserTap(() => stack.push('dataPrivate'));

  // Back #1: Private Chats -> Data
  env.mockWindow.history.back();
  assert.deepEqual(stack, ['menu', 'settings', 'data']);
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  // User goes back to Settings and opens Privacy
  env.mockWindow.history.back();
  assert.deepEqual(stack, ['menu', 'settings']);
  env.triggerUserTap(() => stack.push('privacy'));

  // Back #2: Privacy -> Settings (MUST NOT escape to Google Search!)
  env.mockWindow.history.back();
  assert.deepEqual(stack, ['menu', 'settings']);
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  // Back #3 -> Menu, Back #4 -> List, Back #5 -> Exit Sheet
  env.mockWindow.history.back();
  assert.deepEqual(stack, ['menu']);
  env.mockWindow.history.back();
  assert.deepEqual(stack, []);
  assert.equal(exitSheetOpen, false);
  env.mockWindow.history.back();
  assert.equal(exitSheetOpen, true);
  assert.equal(env.mockWindow.location.pathname, '/messenger');
  nav.disarm();
});

test('Exact User Repro #2 (Deep-linked chat /messenger/chat9 -> close chat -> list -> Settings -> Back): never reopens closed chat or skips levels', () => {
  const env = createMockBrowserEnv({
    initialHref: '/messenger/chat9',
    initialEntries: [
      { url: '/courses', state: { back: null, current: '/courses', position: 0 }, skippable: false },
      { url: '/messenger/chat9', state: { back: '/courses', current: '/messenger/chat9', position: 1 }, skippable: false },
    ],
    initialUserActivation: false,
  });

  const vueRouterPopCalls = [];
  env.addBubbleListener('popstate', () => {
    vueRouterPopCalls.push(env.mockWindow.location.pathname);
  });

  let activeChatId = 'chat9';
  const menuPath = [];
  let exitSheetOpen = false;

  const nav = createNavigationHistory({
    isAtRoot: () => !activeChatId && menuPath.length === 0 && !exitSheetOpen,
    onBack: () => {
      if (exitSheetOpen) { exitSheetOpen = false; return true; }
      if (menuPath.length) { menuPath.pop(); return true; }
      if (activeChatId) { activeChatId = null; return true; }
      return false;
    },
    onRootBack: () => { exitSheetOpen = true; },
  });
  nav.arm();

  // User taps header back inside deep-linked chat9 -> closes chat & syncs URL to /messenger
  env.triggerUserTap(() => {
    activeChatId = null;
    nav.setPendingUrl('/messenger');
    env.mockWindow.history.replaceState({ back: '/courses', current: '/messenger', position: 2 }, '', '/messenger');
    nav.stampTrap('/messenger');
  });
  assert.equal(activeChatId, null);
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  // User opens Menu -> Settings -> Privacy
  env.triggerUserTap(() => menuPath.push('root'));
  env.triggerUserTap(() => menuPath.push('settings'));
  env.triggerUserTap(() => menuPath.push('privacy'));

  // Press OS Back repeatedly: privacy -> settings -> root -> list -> Exit Sheet
  env.mockWindow.history.back();
  assert.deepEqual(menuPath, ['root', 'settings']);
  assert.equal(activeChatId, null);
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  env.mockWindow.history.back();
  assert.deepEqual(menuPath, ['root']);
  assert.equal(activeChatId, null);
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  env.mockWindow.history.back();
  assert.deepEqual(menuPath, []);
  assert.equal(activeChatId, null);
  assert.equal(exitSheetOpen, false);
  assert.equal(env.mockWindow.location.pathname, '/messenger');

  env.mockWindow.history.back();
  assert.equal(exitSheetOpen, true);
  assert.equal(activeChatId, null);
  assert.equal(env.mockWindow.location.pathname, '/messenger');
  assert.equal(vueRouterPopCalls.length, 0);
  nav.disarm();
});

test('Overlay stack honors priority + LIFO for sheets and confirms', () => {
  clearOverlayStack();
  const closedOrder = [];
  const u1 = registerOverlay({ kind: 'sheet', priority: OVERLAY_PRIORITY.sheet, close: () => closedOrder.push('sheet') });
  const u2 = registerOverlay({ kind: 'sheet', priority: OVERLAY_PRIORITY.confirm, close: () => closedOrder.push('exitConfirm') });
  assert.equal(closeTopOverlay(), true);
  assert.equal(closeTopOverlay(), true);
  assert.deepEqual(closedOrder, ['exitConfirm', 'sheet']);
  u1();
  u2();
});

test('Multi-step overlays returning "keep" stay on stack until closed, one OS Back per sub-mode', () => {
  clearOverlayStack();
  const steps = ['filter', 'paint', 'crop'];
  let sheetOpen = true;
  let unreg = null;
  unreg = registerOverlay({
    kind: 'sheet',
    priority: OVERLAY_PRIORITY.sheet + 10,
    close: () => {
      if (steps.length > 0) {
        steps.pop();
        return 'keep';
      }
      sheetOpen = false;
      return true;
    },
  });

  // Back #1: exits crop, keeps composer open & registered
  assert.equal(closeTopOverlay(), true);
  assert.deepEqual(steps, ['filter', 'paint']);
  assert.equal(sheetOpen, true);
  assert.ok(getTopOverlay() !== null);

  // Back #2: exits paint, keeps composer open & registered
  assert.equal(closeTopOverlay(), true);
  assert.deepEqual(steps, ['filter']);
  assert.equal(sheetOpen, true);
  assert.ok(getTopOverlay() !== null);

  // Back #3: exits filter, keeps composer open & registered
  assert.equal(closeTopOverlay(), true);
  assert.deepEqual(steps, []);
  assert.equal(sheetOpen, true);
  assert.ok(getTopOverlay() !== null);

  // Back #4: at composer root -> closes composer & removes it from stack
  assert.equal(closeTopOverlay(), true);
  assert.equal(sheetOpen, false);
  assert.equal(getTopOverlay(), null);

  // Back #5: nothing left on overlay stack
  assert.equal(closeTopOverlay(), false);
  unreg?.();
});

test('isNonMessengerInternalPath rejects /messenger* and external URLs', () => {
  assert.equal(isNonMessengerInternalPath('/'), true);
  assert.equal(isNonMessengerInternalPath('/courses/123'), true);
  assert.equal(isNonMessengerInternalPath('/messenger'), false);
  assert.equal(isNonMessengerInternalPath('/messenger/abc'), false);
  assert.equal(isNonMessengerInternalPath('//evil.com'), false);
  assert.equal(isNonMessengerInternalPath('https://evil.com'), false);
});

test('Scenario 7 & Exit UX: fa.json & ExitMessengerSheet have exact required Persian text & actions', () => {
  const fa = JSON.parse(fs.readFileSync(path.join(nuxtRoot, 'app/translate/locales/fa.json'), 'utf8'));
  const en = JSON.parse(fs.readFileSync(path.join(nuxtRoot, 'app/translate/locales/en.json'), 'utf8'));

  assert.equal(fa['messenger.exitMessenger'], 'می‌خواهید از برنامه خارج شوید؟');
  assert.equal(fa['messenger.stayInMessenger'], 'ماندن در برنامه');
  assert.equal(fa['messenger.leaveMessenger'], 'خروج از برنامه');
  assert.ok(typeof fa['messenger.exitBlockedNotice'] === 'string' && fa['messenger.exitBlockedNotice'].length > 10);

  assert.ok(typeof en['messenger.exitMessenger'] === 'string');
  assert.ok(typeof en['messenger.stayInMessenger'] === 'string');
  assert.ok(typeof en['messenger.leaveMessenger'] === 'string');

  const sheetSrc = fs.readFileSync(
    path.join(nuxtRoot, 'app/views/components/messenger/ExitMessengerSheet.vue'),
    'utf8',
  );
  assert.match(sheetSrc, /backdrop-filter:\s*blur/);
  assert.match(sheetSrc, /messenger\.stayInMessenger/);
  assert.match(sheetSrc, /messenger\.leaveMessenger/);
  assert.match(sheetSrc, /registerOverlay/);
});

test('All modified Messenger Vue SFCs parse cleanly with zero syntax errors', () => {
  const { parse } = require('@vue/compiler-sfc');
  const files = [
    'app/views/page/messenger/MessengerPage.vue',
    'app/views/components/common/BottomSheetDrawer.vue',
    'app/views/components/messenger/ExitMessengerSheet.vue',
    'app/views/components/messenger/MessengerSidebar.vue',
    'app/views/components/messenger/ChatArea.vue',
    'app/views/components/messenger/MenuPanel.vue',
    'app/views/components/messenger/MediaComposerSheet.vue',
    'app/views/components/messenger/MediaViewerOverlay.vue',
    'app/views/components/messenger/SharedMediaSection.vue',
    'app/views/components/messenger/CameraCaptureSheet.vue',
    'app/views/components/messenger/StickerComposerSheet.vue',
    'app/views/components/messenger/StickerPackSheet.vue',
    'app/views/components/messenger/StickerSettingsSheet.vue',
    'app/views/components/messenger/ContactSyncPanel.vue',
    'app/views/components/messenger/GroupInfoPanel.vue',
    'app/views/components/messenger/ProfilePanel.vue',
    'app/views/components/messenger/CallOverlay.vue',
  ];

  for (const rel of files) {
    const abs = path.join(nuxtRoot, rel);
    const src = fs.readFileSync(abs, 'utf8');
    const result = parse(src, { filename: abs });
    assert.deepEqual(
      result.errors,
      [],
      `Expected no SFC parse errors in ${rel}, got: ${JSON.stringify(result.errors)}`,
    );
  }
});
