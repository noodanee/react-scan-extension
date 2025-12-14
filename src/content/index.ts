import { dispatchChannelEvent, listenChannelEvent } from '../shared/channel';

type BackgroundToContentType =
  | 'react-scan:toggle-state';

type BackgroundToContentMessage = {
  type: BackgroundToContentType;
  data?: unknown;
};

type ContentToBackgroundMessage = {
  type: string;
  data?: unknown;
};

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isBackgroundToContentMessage = (
  value: unknown
): value is BackgroundToContentMessage => {
  if (!isObject(value)) return false;
  const type = value.type;
  if (type === 'react-scan:toggle-state') return true;
  return false;
};

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!isBackgroundToContentMessage(message)) return false;

  dispatchChannelEvent('react-scan:toggle-state', undefined);
  sendResponse({ ok: true });
  return false;
});

listenChannelEvent<ContentToBackgroundMessage>(
  'react-scan:send-to-background',
  (message) => {
    if (!isObject(message) || typeof message.type !== 'string') return;
    try {
      chrome.runtime.sendMessage(message);
    } catch {}
  }
);
