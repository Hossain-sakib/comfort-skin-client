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
    <div lang="bn" className={copy}>
      {kind === 'privacy' && <>
        <p>অ্যাকাউন্ট যাচাই, অর্ডার প্রক্রিয়াকরণ, পার্সেল ডেলিভারি এবং অর্ডারসংক্রান্ত সহায়তার জন্য Comfort Skin আপনার দেওয়া যোগাযোগ ও ডেলিভারির তথ্য ব্যবহার করে।</p>
        <p>সাইন ইন ও চেকআউটের জন্য আমরা প্রয়োজনীয় কুকি ব্যবহার করি। আপনার শপিং ব্যাগ ও কুকির পছন্দও এই ব্রাউজারে সংরক্ষিত থাকে। ব্রাউজার স্টোরেজ বন্ধ করলে এসব সুবিধা প্রভাবিত হতে পারে।</p>
        <p>মার্কেটিং কুকির অনুমতি দিলে বিজ্ঞাপনের কার্যকারিতা পরিমাপের জন্য দোকানের সর্বসাধারণের পাতাগুলো দেখার তথ্য Meta পায়। Cookie preferences থেকে এই পছন্দ বদলাতে পারেন।</p>
        <p>ডেলিভারি ও যাচাই সেবাদাতারা নিজ নিজ কাজের জন্য প্রয়োজনীয় তথ্য পান। WhatsApp বা Facebook-এ যোগাযোগ করলে সেই প্ল্যাটফর্মের গোপনীয়তা নীতিও প্রযোজ্য।</p>
        <p>আপনার তথ্য সম্পর্কে জানতে বা সংশোধন কিংবা মুছে ফেলার অনুরোধ করতে ইমেইল করুন। আইনগত, হিসাবরক্ষণ বা বিরোধ নিষ্পত্তির প্রয়োজনে অর্ডারের রেকর্ড রাখতে হতে পারে।</p>
      </>}
      {kind === 'returns' && <>
        <p>পণ্য ক্ষতিগ্রস্ত বা ভুল হলে অর্ডার রেফারেন্স ও ছবিসহ যোগাযোগ করুন। আমরা বিষয়টি যাচাই করার সময় পণ্য ও প্যাকেট রেখে দিন।</p>
        <p>স্বাস্থ্যবিধির কারণে অন্তর্বাস ফেরত দেওয়ার ক্ষেত্রে বিধিনিষেধ রয়েছে। পার্সেল পাঠানোর আগে যোগাযোগ করুন, যাতে ফেরতের যোগ্যতা, ঠিকানা ও প্রযোজ্য খরচ জানাতে পারি। আপনার আইনগত অধিকার প্রযোজ্য থাকবে।</p>
      </>}
      {kind === 'shipping' && <>
        <p>আমরা বাংলাদেশের মধ্যে ডেলিভারি দিই। চেকআউটে বিভাগ, জেলা ও সম্পূর্ণ ঠিকানা লিখুন। অর্ডার দেওয়ার আগে মোট টাকার সঙ্গে দেখানো ডেলিভারি চার্জ দেখে নিন।</p>
        <p>ডেলিভারির সময় গন্তব্য ও কুরিয়ারের ওপর নির্ভর করে। অর্ডার রেফারেন্স দিয়ে অগ্রগতি দেখুন।</p>
        <p><Link lang="en" className="underline" to="/track">Track an order</Link></p>
      </>}
      {kind === 'terms' && <>
        <p>সব মূল্য বাংলাদেশি টাকায় দেওয়া আছে। অর্ডার করার আগে পণ্য, ডেলিভারি চার্জ, ছাড় ও মোট টাকা দেখে নিন। অর্ডার দেওয়ার সময় পণ্যের প্রাপ্যতা নিশ্চিত করা হয়।</p>
        <p>সহায়তার জন্য অর্ডার রেফারেন্স রেখে দিন। অর্ডার করার আগে <Link lang="en" className="underline" to="/shipping">shipping policy</Link> ও <Link lang="en" className="underline" to="/returns">returns policy</Link> দেখে নিন।</p>
      </>}
      <p>সহায়তার জন্য <a className="underline" href={`mailto:${support}`}>{support}</a> ঠিকানায় ইমেইল করুন।</p>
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
