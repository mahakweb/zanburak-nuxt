/**
 * Syncs browser chrome / URL bar / status bar color (<meta name="theme-color">)
 * with the active page background (site vs. Messenger, light vs. dark) so the
 * browser header blends seamlessly like a native app.
 */

export const BROWSER_THEME_COLORS = {
  siteLight: '#f1f5f9',
  siteDark: '#1f2937',
  messengerLight: '#f4f4f5',
  messengerDark: '#0e1621',
};

export function resolveBrowserThemeColor({ path = '/', isDark = false } = {}) {
  const cleanPath = String(path || '/');
  const inMessenger = cleanPath === '/messenger'
    || cleanPath.startsWith('/messenger/')
    || cleanPath.startsWith('/messenger?');

  if (inMessenger) {
    return isDark ? BROWSER_THEME_COLORS.messengerDark : BROWSER_THEME_COLORS.messengerLight;
  }
  return isDark ? BROWSER_THEME_COLORS.siteDark : BROWSER_THEME_COLORS.siteLight;
}

export function syncBrowserThemeColor(pathOverride = null) {
  if (typeof document === 'undefined') return null;

  const root = document.documentElement;
  const isDark = root.classList.contains('dark');
  const currentPath = typeof pathOverride === 'string' && pathOverride
    ? pathOverride
    : (typeof window !== 'undefined' ? window.location.pathname : '/');
  const color = resolveBrowserThemeColor({ path: currentPath, isDark });

  root.style.colorScheme = isDark ? 'dark' : 'light';
  root.style.backgroundColor = color;
  if (document.body) {
    document.body.style.backgroundColor = color;
  }

  // Keep a single canonical theme-color meta tag so SEO/page heads cannot shadow it.
  const existing = document.querySelectorAll('meta[name="theme-color"]');
  let tag = existing[0] || null;
  for (let i = 1; i < existing.length; i += 1) {
    existing[i].remove();
  }
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute('name', 'theme-color');
    document.head?.appendChild(tag);
  }
  if (tag.getAttribute('content') !== color) {
    tag.setAttribute('content', color);
  }

  // Keep Windows/Edge/Android legacy navbutton & iOS status bar in sync.
  let navTag = document.querySelector('meta[name="msapplication-navbutton-color"]');
  if (!navTag && document.head) {
    navTag = document.createElement('meta');
    navTag.setAttribute('name', 'msapplication-navbutton-color');
    document.head.appendChild(navTag);
  }
  if (navTag && navTag.getAttribute('content') !== color) {
    navTag.setAttribute('content', color);
  }

  let iosBar = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]');
  if (!iosBar && document.head) {
    iosBar = document.createElement('meta');
    iosBar.setAttribute('name', 'apple-mobile-web-app-status-bar-style');
    document.head.appendChild(iosBar);
  }
  if (iosBar) {
    const nextStyle = isDark ? 'black-translucent' : 'default';
    if (iosBar.getAttribute('content') !== nextStyle) {
      iosBar.setAttribute('content', nextStyle);
    }
  }

  return color;
}
