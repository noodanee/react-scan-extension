const prefix = 'react-scan-extension:';

export const channelEventName = (key: string) => `${prefix}${key}`;

export const dispatchChannelEvent = (key: string, detail: unknown) => {
  const eventName = channelEventName(key);
  window.dispatchEvent(
    new CustomEvent(eventName, {
      detail,
      bubbles: true,
      cancelable: false
    })
  );
};

export const listenChannelEvent = <T>(
  key: string,
  handler: (detail: T) => void
) => {
  const eventName = channelEventName(key);
  const listener = (event: Event) => {
    if (!(event instanceof CustomEvent)) return;
    try {
      handler(event.detail as T);
    } catch (error) {
      console.error('Event listener error:', error);
    }
  };

  window.addEventListener(eventName, listener);
  return () => window.removeEventListener(eventName, listener);
};
