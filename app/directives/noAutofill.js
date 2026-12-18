/**
 * Suppress browser / password-manager autofill bars (Chrome Android key/card/address strip).
 *
 * Usage:
 *   <input v-no-autofill />
 *   <input v-no-autofill="'strong'" />
 *
 * Leaves OTP fields alone — those should keep autocomplete="one-time-code".
 */

const STATIC_ATTRS = {
  autocorrect: 'off',
  autocapitalize: 'off',
  spellcheck: 'false',
  'aria-autocomplete': 'none',
  'data-lpignore': 'true',
  'data-1p-ignore': 'true',
  'data-bwignore': 'true',
  'data-form-type': 'other',
};

function resolveAutocomplete(el, binding) {
  const v = binding?.value;
  // Never emit autocomplete="new-password" — Chrome Android treats it as a
  // credential field and renders the [key / card / pin] bar above the keyboard.
  if (el?.type === 'password') {
    return 'off';
  }
  if (v === 'strong' || v === 'new-password' || binding?.arg === 'strong') {
    return 'off';
  }
  if (typeof v === 'string' && v.length) return v;
  return 'off';
}

function applyStaticAttrs(el, binding) {
  Object.entries(STATIC_ATTRS).forEach(([key, val]) => {
    el.setAttribute(key, val);
  });
  el.setAttribute('autocomplete', resolveAutocomplete(el, binding));
}

function bindUnlockOnInteract(el) {
  if (el._noAutofillBound) return;
  el._noAutofillBound = true;

  // Chrome scans focused/mountable fields; readonly until user interaction blocks that pass.
  el.setAttribute('readonly', 'readonly');
  el.dataset.noAutofillReadonly = '1';

  const unlock = () => {
    if (el.dataset.noAutofillReadonly === '1') {
      el.removeAttribute('readonly');
      delete el.dataset.noAutofillReadonly;
    }
  };

  el.addEventListener('focus', unlock);
  el.addEventListener('touchstart', unlock, { passive: true });
  el.addEventListener('mousedown', unlock);
  el._noAutofillUnlock = unlock;
}

function cleanup(el) {
  if (el._noAutofillUnlock) {
    el.removeEventListener('focus', el._noAutofillUnlock);
    el.removeEventListener('touchstart', el._noAutofillUnlock);
    el.removeEventListener('mousedown', el._noAutofillUnlock);
    delete el._noAutofillUnlock;
  }
  delete el._noAutofillBound;
  if (el.dataset.noAutofillReadonly === '1') {
    el.removeAttribute('readonly');
    delete el.dataset.noAutofillReadonly;
  }
}

export default {
  getSSRProps() { return {} },
  mounted(el, binding) {
    applyStaticAttrs(el, binding);
    bindUnlockOnInteract(el);
  },
  updated(el, binding) {
    applyStaticAttrs(el, binding);
  },
  unmounted(el) {
    cleanup(el);
  },
};
