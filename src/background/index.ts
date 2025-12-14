type IconState = 'enabled' | 'disabled';
type IconPathDictionary = { [size: number]: string };

const isInternalUrl = (url: string | undefined) => {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    const { protocol, hostname, pathname } = parsed;

    if (protocol !== 'http:' && protocol !== 'https:' && protocol !== 'file:')
      return true;

    if (hostname === 'chromewebstore.google.com') return true;
    if (hostname === 'chrome.google.com' && pathname.startsWith('/webstore')) return true;

    return false;
  } catch {
    return true;
  }
};

const actionApi = chrome.action ?? chrome.browserAction;

const cachedIcons = {
  enabled: {
    path: {
      16: chrome.runtime.getURL('icons/enabled/16.png'),
      32: chrome.runtime.getURL('icons/enabled/32.png'),
      48: chrome.runtime.getURL('icons/enabled/48.png'),
      128: chrome.runtime.getURL('icons/enabled/128.png')
    }
  },
  disabled: {
    path: {
      16: chrome.runtime.getURL('icons/disabled/16.png'),
      32: chrome.runtime.getURL('icons/disabled/32.png'),
      48: chrome.runtime.getURL('icons/disabled/48.png'),
      128: chrome.runtime.getURL('icons/disabled/128.png')
    }
  }
} satisfies Record<IconState, { path: IconPathDictionary }>;

const updateIconForTab = async (
  tabId: number,
  state: IconState,
  badgeText = 'on'
) => {
  if (!actionApi) return;

  try {
    if (state === 'enabled') {
      await actionApi.setIcon({ tabId, path: cachedIcons.enabled.path });
      if (badgeText) {
        await actionApi.setBadgeText({ tabId, text: badgeText });
        await actionApi.setBadgeBackgroundColor({ tabId, color: '#A295EE' });
      }
      return;
    }

    await actionApi.setIcon({ tabId, path: cachedIcons.disabled.path });
    await actionApi.setBadgeText({ tabId, text: '' });
  } catch {}
};

const sendMessageToTab = <T>(tabId: number, message: unknown) =>
  new Promise<T>((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, (response) => {
      const error = chrome.runtime.lastError;
      if (error) {
        reject(new Error(error.message));
        return;
      }
      resolve(response as T);
    });
  });

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (!actionApi) return;
  if (changeInfo.status !== 'loading') return;
  void updateIconForTab(tabId, 'disabled');
});

if (actionApi) {
  actionApi.onClicked.addListener((tab) => {
    if (!tab.id || !tab.url || isInternalUrl(tab.url)) {
      if (tab.id) void updateIconForTab(tab.id, 'disabled');
      return;
    }

    sendMessageToTab(tab.id, { type: 'react-scan:toggle-state' }).catch(() => {
      void updateIconForTab(tab.id!, 'disabled');
    });
  });
}

chrome.runtime.onMessage.addListener((message, sender) => {
  const tabId = sender.tab?.id;
  if (!tabId) return;
  if (!message || typeof message !== 'object') return;
  const msg = message as { type?: unknown; data?: unknown };
  if (msg.type !== 'react-scan:is-enabled') return;

  const data = msg.data as { state?: unknown } | undefined;
  void updateIconForTab(tabId, data?.state ? 'enabled' : 'disabled');
});
