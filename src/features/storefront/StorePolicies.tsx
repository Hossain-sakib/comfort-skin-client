import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Page } from '../../components/Page';
import { syncMetaPixel } from '../marketing/metaPixel';
import { useResource } from './model';
import { buttonOutline, buttonPrimary, copy } from './styles';

const support = 'shop@comfortskinbd.com';

export function StorePolicy({ kind }: { kind: 'privacy' | 'returns' | 'shipping' | 'terms' }) {
  const titles = { privacy: 'Privacy policy', returns: 'Returns and exchanges', shipping: 'Shipping and delivery', terms: 'Terms of sale' };
  return <Page title={titles[kind]}>
    <div className={copy}>
      {kind === 'privacy' && <>
        <p>Comfort Skin uses the contact and delivery details you provide to verify your account, process orders, deliver parcels, and help with order enquiries.</p>
        <p>We use essential cookies for sign-in and checkout. This browser also stores your shopping bag and cookie-notice preference. Turning off browser storage can affect these features.</p>
        <p>When you allow marketing cookies, Meta receives page-view events from public shopping pages to help measure advertising. You can change this choice under Cookie preferences.</p>
        <p>Delivery and verification providers receive the information needed to perform those services. If you contact us through WhatsApp or Facebook, the platform’s privacy policy also applies.</p>
        <p>Email us to ask about your information or request a correction or deletion. We may need to retain order records for legal, accounting, or dispute-resolution purposes.</p>
      </>}
      {kind === 'returns' && <>
        <p>If an order arrives damaged or incorrect, contact us with your order reference and photos. Keep the product and packaging while we review the issue.</p>
        <p>Underwear returns are subject to hygiene restrictions. Contact us before sending a parcel so we can confirm eligibility, the return address, and any applicable costs. Your statutory rights apply.</p>
      </>}
      {kind === 'shipping' && <>
        <p>We ship within Bangladesh. Enter your division, district, and complete address at checkout. Review the delivery fee shown in your order total before placing the order.</p>
        <p>Delivery timing depends on the destination and courier. Use your order reference to check progress.</p>
        <p><Link className="underline" to="/track">Track an order</Link></p>
      </>}
      {kind === 'terms' && <>
        <p>Prices are listed in Bangladeshi taka. Review your selections, delivery fee, discounts, and total before placing an order. Availability is confirmed when you place the order.</p>
        <p>Keep your order reference for support. Review our <Link className="underline" to="/shipping">shipping policy</Link> and <Link className="underline" to="/returns">returns policy</Link> before ordering.</p>
      </>}
      <p>Contact <a className="underline" href={`mailto:${support}`}>{support}</a> for help.</p>
    </div>
  </Page>;
}

export function CookieNotice() {
  const [choice, setChoice] = useState(() => {
    try { return localStorage.getItem('comfort-skin-cookie-notice'); } catch { return null; }
  });
  const [showPreferences, setShowPreferences] = useState(false);
  const settings = useResource<{ pixelId: string }>('/marketing/meta');
  const location = useLocation();
  const pixelId = settings.data?.pixelId ?? '';

  useEffect(() => {
    syncMetaPixel(pixelId, choice === 'marketing' && !location.search && !location.hash, location.pathname);
  }, [choice, pixelId, location.pathname, location.search, location.hash]);

  function save(value: string) {
    try { localStorage.setItem('comfort-skin-cookie-notice', value); } catch { /* Keep this choice for the current visit. */ }
    setChoice(value);
    setShowPreferences(false);
  }

  return <>
    <button type="button" className="min-h-10 text-sm underline underline-offset-4" onClick={() => setShowPreferences(true)}>Cookie preferences</button>
    {(showPreferences || choice === null) && <section aria-label="Cookie notice" className="fixed inset-x-3 bottom-17 z-40 ml-auto grid max-w-md gap-3 rounded-lg border border-neutral-300 bg-white p-4 text-sm text-neutral-950 shadow-xl md:right-5 md:bottom-5 md:left-auto">
      <p>Essential cookies support sign-in and checkout. {pixelId && 'Optional marketing cookies help measure our Meta ads. '}<Link className="underline" to="/privacy">Privacy policy</Link></p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={pixelId ? buttonOutline : buttonPrimary} onClick={() => save('accepted')}>Accept essential cookies</button>
        {pixelId && <button type="button" className={buttonPrimary} onClick={() => save('marketing')}>Allow marketing cookies</button>}
      </div>
    </section>}
  </>;
}
