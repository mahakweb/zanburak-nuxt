const THEMES = new Set(['system', 'light', 'dark']);

export function normalizeThemePreference(theme) {
  return THEMES.has(theme) ? theme : 'system';
}

export function applyThemePreference(theme, { persist = true, notify = true } = {}) {
  const preference = normalizeThemePreference(theme);
  const prefersDark = preference === 'dark'
    || (preference === 'system'
      && typeof window !== 'undefined'
      && window.matchMedia('(prefers-color-scheme: dark)').matches);

  if (typeof document !== 'undefined') {
    document.documentElement.classList.toggle('dark', prefersDark);
    if (notify) {
      document.documentElement.dispatchEvent(new Event('onChangeTheme'));
    }
  }

  if (persist && typeof localStorage !== 'undefined') {
    localStorage.setItem('theme', preference);
  }

  return preference;
}

export function runThemeViewTransition(event, applyFn) {
  if (typeof applyFn !== 'function') return;
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    applyFn();
    return;
  }
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  if (typeof document.startViewTransition !== 'function' || reducedMotion) {
    applyFn();
    return;
  }

  const rect = event?.currentTarget?.getBoundingClientRect?.();
  const hasCoords = typeof event?.clientX === 'number'
    && typeof event?.clientY === 'number'
    && (event.clientX !== 0 || event.clientY !== 0);
  const x = hasCoords ? event.clientX : (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
  const y = hasCoords ? event.clientY : (rect ? rect.top + rect.height / 2 : 28);
  const maxRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  document.documentElement.classList.add('tg-theme-vt');
  try {
    const vt = document.startViewTransition(() => {
      applyFn();
    });
    vt.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${maxRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 460,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          pseudoElement: '::view-transition-new(root)',
        }
      );
    }).catch(() => {});
    vt.finished.finally(() => {
      document.documentElement.classList.remove('tg-theme-vt');
    });
  } catch (err) {
    document.documentElement.classList.remove('tg-theme-vt');
    applyFn();
  }
}
