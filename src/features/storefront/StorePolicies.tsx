import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Page } from '../../components/Page';
import { buttonPrimary, copy } from './styles';

const support = 'shop@comfortskinbd.com';

export function StorePolicy({ kind }: { kind: 'privacy' | 'returns' | 'shipping' | 'terms' }) {
  const titles = { privacy: 'Privacy policy', returns: 'Returns and exchanges', shipping: 'Shipping and delivery', terms: 'Terms of sale' };
  return <Page title={titles[kind]}>
    <div className={copy}>
      {kind === 'privacy' && <>
        <p>Comfort Skin uses the contact and delivery details you provide to verify your account, process orders, deliver parcels, and help with order enquiries.</p>
        <p>We use essential cookies for sign-in and checkout. This browser also stores your shopping bag and cookie-notice preference. Turning off browser storage can affect these features.</p>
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
  const [visible, setVisible] = useState(() => {
    try { return localStorage.getItem('comfort-skin-cookie-notice') !== 'accepted'; } catch { return true; }
  });
  if (!visible) return null;
  return <section aria-label="Cookie notice" className="fixed inset-x-3 bottom-17 z-40 ml-auto flex max-w-md flex-wrap items-center gap-3 rounded-lg border border-neutral-300 bg-white p-4 text-sm shadow-xl md:right-5 md:bottom-5 md:left-auto">
    <p>We use essential cookies for sign-in and checkout. <Link className="underline" to="/privacy">Privacy policy</Link></p>
    <button type="button" className={buttonPrimary} onClick={() => {
      try { localStorage.setItem('comfort-skin-cookie-notice', 'accepted'); } catch { /* Dismiss for this visit. */ }
      setVisible(false);
    }}>Accept essential cookies</button>
  </section>;
}
