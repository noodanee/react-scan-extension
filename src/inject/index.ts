import { scan, type Options } from 'react-scan';
import { dispatchChannelEvent, listenChannelEvent } from '../shared/channel';

declare global {
  interface Window {
    __REACT_SCAN_EXTENSION__?: boolean;
    __REACT_SCAN_EXTENSION_ACTIVE__?: boolean;
    __REACT_SCAN_EXTENSION_INJECTED__?: boolean;
    __REACT_SCAN_VERSION__?: string;
    hideIntro?: boolean;
  }
}

const STORAGE_KEY = 'react-scan-options';

const readStoredOptions = (): Partial<Options> => {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}') as Partial<Options>;
  } catch {
    return {};
  }
};

const writeStoredOptions = (value: unknown) => {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {}
};

const normalizeOptions = (stored: Partial<Options>): Options => {
  const enabled = typeof stored.enabled === 'boolean' ? stored.enabled : false;
  const showToolbar =
    typeof stored.showToolbar === 'boolean' ? stored.showToolbar : enabled;

  return {
    ...stored,
    enabled,
    showToolbar,
    dangerouslyForceRunInProduction: true
  } as Options;
};

const sendIsEnabledToBackground = (state: boolean) => {
  dispatchChannelEvent('react-scan:send-to-background', {
    type: 'react-scan:is-enabled',
    data: { state }
  });
};

const isRDTHookActive = () => {
  const hook = (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__;
  if (!hook || typeof hook !== 'object') return false;

  if (hook._instrumentationIsActive === true) return true;
  const renderersSize = hook.renderers?.size;
  return typeof renderersSize === 'number' && renderersSize > 0;
};

const ensureReactScanStarts = (options: Options) => {
  if (isRDTHookActive()) {
    try {
      scan(options);
    } catch {}
    return;
  }

  let checks = 0;
  const maxChecks = 300;
  const waitForHook = () => {
    if (isRDTHookActive()) {
      try {
        scan(options);
      } catch {}
      return;
    }

    checks++;
    if (checks < maxChecks) requestAnimationFrame(waitForHook);
  };

  requestAnimationFrame(waitForHook);
};

const applyEnabledState = (enabled: boolean) => {
  const stored = readStoredOptions();
  const next = normalizeOptions({
    ...stored,
    enabled,
    showToolbar: enabled,
    dangerouslyForceRunInProduction: true
  });

  writeStoredOptions(next);
  sendIsEnabledToBackground(enabled);

  if (!enabled) {
    try {
      scan(next);
    } catch {}
    return;
  }

  if (typeof window.__REACT_SCAN_VERSION__ === 'string' && window.__REACT_SCAN_VERSION__.length)
    return;

  window.__REACT_SCAN_EXTENSION_ACTIVE__ = true;
  window.hideIntro = true;
  ensureReactScanStarts(next);
};

const toggleEnabled = () => {
  const current = normalizeOptions(readStoredOptions());
  applyEnabledState(!current.enabled);
};

const isAlreadyInjected = window.__REACT_SCAN_EXTENSION_INJECTED__ === true;
window.__REACT_SCAN_EXTENSION_INJECTED__ = true;

if (!isAlreadyInjected) {
  window.__REACT_SCAN_EXTENSION__ = true;

  const initial = normalizeOptions(readStoredOptions());
  if (initial.enabled) applyEnabledState(true);

  listenChannelEvent('react-scan:toggle-state', () => toggleEnabled());
}
