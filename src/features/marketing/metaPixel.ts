type Pixel = ((...args: unknown[]) => void) & {
  queue: unknown[][];
  callMethod?: (...args: unknown[]) => void;
  loaded: boolean;
  version: string;
  push: Pixel;
};

const pixelWindow = window as Window & { fbq?: Pixel; _fbq?: Pixel };
const initialized = new Set<string>();
let lastPage = '';

function pixel() {
  if (pixelWindow.fbq) return pixelWindow.fbq;
  const send = ((...args: unknown[]) => {
    if (send.callMethod) send.callMethod(...args);
    else send.queue.push(args);
  }) as Pixel;
  send.queue = [];
  send.loaded = true;
  send.version = '2.0';
  send.push = send;
  pixelWindow.fbq = pixelWindow._fbq = send;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://connect.facebook.net/en_US/fbevents.js';
  document.head.append(script);
  return send;
}

export function syncMetaPixel(pixelId: string, consent: boolean, path: string) {
  const publicCatalogPage = /^\/(?:|shop|collections\/[^/]+|products\/[^/]+|size-guide|wholesale)$/.test(path);
  if (!pixelId || !consent || !publicCatalogPage) {
    pixelWindow.fbq?.('consent', 'revoke');
    lastPage = '';
    return;
  }
  const track = pixel();
  track('consent', 'grant');
  if (!initialized.has(pixelId)) {
    track('set', 'autoConfig', false, pixelId);
    track('init', pixelId);
    initialized.add(pixelId);
  }
  const page = pixelId + path;
  if (lastPage === page) return;
  lastPage = page;
  track('trackSingle', pixelId, 'PageView');
}
