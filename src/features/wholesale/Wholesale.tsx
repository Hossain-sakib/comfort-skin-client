import { storeEmail, storeFacebook, storePhone, storeWhatsApp } from '../storefront/contactLinks';
import { Preloader } from '../../components/Preloader';
import { Facebook, Mail, MessageCircle, Phone, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, Route, Routes, useNavigate, useSearchParams } from 'react-router-dom';
import { api, money, type User } from '../../lib/api';
import { BannerCarousel } from '../storefront/BannerCarousel';
import { Failure, Page } from '../../components/Page';
import type { VerificationSettings } from '../identity/contact';
import { AddressFields, readAddress } from '../checkout/AddressFields';
import { formText } from '../../lib/forms';
import { freshKey, orderReference, readOrderResponse, type CheckoutPayload, type Order } from '../orders/model';
import { errorMessage, jsonBody, useAccount, useResource, type Banner, type EntityId } from '../storefront/model';
import { blank, buttonOutline, buttonPrimary, contentWidth, field, fieldControl, notice as noticeStyles } from '../storefront/styles';

interface BuyerProfile {
  id: EntityId;
  businessName: string;
  status: 'pending' | 'approved' | 'rejected';
  decisionNote?: string;
}

interface PriceBreak { minimumQuantity: number; unitPrice: number }

interface WholesaleItem {
  variantId: EntityId;
  sku: string;
  productName: string;
  color: string;
  size: string;
  packSize: number;
  available: number;
  breaks: PriceBreak[];
}

interface PriceList {
  minimumQuantity: number;
  items: WholesaleItem[];
}

interface QuoteRequest {
  id: EntityId;
  status: string;
  quote: { total: number } | null;
  order: Order | null;
}

const panel = 'grid gap-4 border border-neutral-300 p-5 leading-normal';
const heading = 'text-xl leading-tight font-bold tracking-tight';
const statusStyles = 'inline-flex items-center border border-neutral-400 bg-neutral-100 px-2 py-1 text-sm whitespace-nowrap text-neutral-800 capitalize';

function WholesaleTable({ label, columns, children }: { label: string; columns: string[]; children: ReactNode }) {
  return <div className="max-w-full overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
    role="region" tabIndex={0} aria-label={label}>
    <table className="w-full min-w-lg border-collapse text-left [&_td]:border-b [&_td]:border-neutral-300 [&_td]:px-3 [&_td]:py-3 [&_td]:align-top [&_td]:leading-snug [&_th]:border-b [&_th]:border-neutral-300 [&_th]:px-3 [&_th]:py-3 [&_th]:align-top [&_th]:text-sm [&_th]:font-semibold [&_th]:text-neutral-700">
      <thead><tr>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
      <tbody>{children}</tbody>
    </table>
  </div>;
}

function WholesaleLanding({ banners }: { banners: Banner[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useSearchParams();
  useEffect(() => {
    if (search.get('contact') === '1' && !dialog.current?.open) dialog.current?.showModal();
  }, [search]);
  const contact = useResource<{ facebookUrl?: string }>('/store-contact');
  const [draft, setDraft] = useState('Hello Comfort Skin, I’d like a wholesale quote.\n\nBrand or style: \nSizes and quantities: \nDelivery area: \n\nPlease share availability, minimum order quantity, and pricing.');
  const [copyStatus, setCopyStatus] = useState('');
  const message = encodeURIComponent(draft);
  const channels = [
    { label: 'WhatsApp', href: `${storeWhatsApp}?text=${message}`, Icon: MessageCircle },
    { label: 'Facebook', href: contact.data?.facebookUrl || storeFacebook, Icon: Facebook },
    { label: 'Call', href: `tel:${storePhone}`, Icon: Phone },
    { label: 'Email', href: `mailto:${storeEmail}?subject=Wholesale%20quote%20request&body=${message}`, Icon: Mail },
  ];
  return <>
    <section className={`${contentWidth} grid min-w-0 gap-5 bg-white py-6 md:py-10`}>
      <div className="grid items-end gap-4 md:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <h1 className="text-balance font-display text-[clamp(1.8rem,4.1vw,3.65rem)] leading-[1.08] font-bold tracking-[-.06em]">Wholesale for your business</h1>
        <div className="grid gap-3"><p className="max-w-md text-neutral-700">Tell us the brands, sizes, and quantities you need. We’ll confirm availability and pricing with you.</p>
        <div className="flex flex-wrap gap-3">
          <button className={buttonPrimary} type="button" onClick={() => dialog.current?.showModal()}>Buy wholesale</button>
          <Link className={buttonOutline} to="/wholesale/portal">Wholesale sign in</Link>
        </div>
      </div></div>
      <img src="/catalog/comfort-skin-trade-editorial.webp" alt="" className="aspect-[1.8] w-full rounded-lg bg-neutral-100 object-cover motion-safe:transition-opacity motion-safe:duration-500 motion-safe:starting:opacity-0 md:aspect-[3.4]" />
    </section>
    <dialog ref={dialog} onClose={() => { if (search.has('contact')) setSearch({}, { replace: true }); }} aria-labelledby="wholesale-contact-title" className="m-auto w-[min(94vw,28rem)] rounded-lg border border-neutral-200 bg-white p-5 shadow-xl backdrop:bg-black/60">
      <div className="flex items-start justify-between gap-3">
        <h2 id="wholesale-contact-title" className="text-xl font-bold">Contact us for wholesale</h2>
        <button type="button" className="grid size-10 shrink-0 place-items-center rounded border border-neutral-200" aria-label="Close contact options" onClick={() => dialog.current?.close()}><X size={18} /></button>
      </div>
      <label className="mt-3 grid gap-1 text-sm font-semibold">
        Your enquiry
        <textarea className="w-full rounded-md border border-neutral-300 p-3 text-base font-normal sm:text-sm" rows={5} maxLength={800}
          value={draft} onChange={(event) => { setDraft(event.target.value); setCopyStatus(''); }} />
      </label>
      <button className="min-h-11 text-sm underline underline-offset-4" type="button" onClick={async () => {
        try {
          await navigator.clipboard.writeText(draft);
          setCopyStatus('Message copied. You can paste it into Facebook.');
        } catch {
          setCopyStatus('Select and copy the enquiry to paste it into Facebook.');
        }
      }}>Copy message for Facebook</button>
      {copyStatus && <p className="mb-2 text-sm" role="status">{copyStatus}</p>}
      <div className="grid grid-cols-2 gap-2">
        {channels.map(({ label, href, Icon }) =>
          <a key={label} className={`${buttonOutline} justify-start gap-2 px-3`} href={href} target={href.startsWith('https:') ? '_blank' : undefined} rel={href.startsWith('https:') ? 'noopener noreferrer' : undefined}><Icon size={17} className="shrink-0" aria-hidden="true" />{label}</a>)}
      </div>
    </dialog>
    <section className={`${contentWidth} grid gap-3 py-8 sm:grid-cols-3 lg:py-12`} aria-label="How to order wholesale">
      {[
        ['Send your requirements', 'Share the brand, sizes and quantities you need.'],
        ['Review your quote', 'We confirm stock, trade pricing and delivery details.'],
        ['Confirm your order', 'Approve the quote with our team to proceed.'],
      ].map(([title, detail]) => <div key={title} className="rounded-sm border border-neutral-200 bg-white p-4 sm:p-6">
        <h2 className="font-bold">{title}</h2><p className="mt-2 text-sm text-neutral-700">{detail}</p>
      </div>)}
    </section>
    <section className={`${contentWidth} grid gap-5 border-t border-neutral-200 bg-neutral-50 py-8 md:grid-cols-[.85fr_1.15fr] md:gap-10 md:py-12`} aria-labelledby="wholesale-details">
      <div>
        <h2 id="wholesale-details" className="text-2xl font-bold tracking-tight md:text-3xl">Plan your wholesale order</h2>
        <p className="mt-3 max-w-[42ch] text-sm leading-relaxed text-neutral-700">For retailers and resellers. Start with the brands you want to carry and the size range you expect to sell.</p>
        <button className={`${buttonPrimary} mt-4`} type="button" onClick={() => dialog.current?.showModal()}>Request a quote</button>
      </div>
      <div className="divide-y divide-neutral-200 rounded-lg border border-neutral-200 bg-white">
        {[
          ['What should I include in my enquiry?', 'List the brand or style, the sizes, how many pairs or boxes you need, and your delivery district. If you’re restocking, include your previous order reference.'],
          ['How are trade prices and minimum quantities set?', 'Our team confirms trade pricing, any minimum quantities, and available colour and size combinations for your request before you commit.'],
          ['When will I know the delivery cost and payment details?', 'We confirm delivery options, charges, and payment terms with your quote. You can review those details before approving the order.'],
        ].map(([question, answer]) => <details key={question} className="px-4 py-3 sm:px-5">
          <summary className="cursor-pointer text-sm font-semibold">{question}</summary>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">{answer}</p>
        </details>)}
      </div>
    </section>
    {banners.length > 0 && <div className={`${contentWidth} pb-8`}><BannerCarousel slides={banners} label="Wholesale campaigns" /></div>}
  </>;
}

function BuyerApplication({ user, refresh }: { user: User; refresh: () => void }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus('');
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await api('/wholesale/applications', jsonBody('POST', {
        businessName: formText(form,'businessName'),
        contactName: formText(form,'contactName'),
        email: formText(form,'email'),
        phone: formText(form,'phone'),
        address: formText(form,'address'),
        taxId: formText(form,'taxId') || undefined,
      }));
      refresh();
    } catch (error) {
      setStatus(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return <section className={`${panel} max-w-[580px]`}>
    <h2 className={heading}>Business application</h2>
    <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
      <label className={field}>Business name<input className={fieldControl} name="businessName" required autoComplete="organization" maxLength={120} /></label>
      <label className={field}>Contact name<input className={fieldControl} name="contactName" required defaultValue={user.name} autoComplete="name" maxLength={100} /></label>
      <label className={field}>Business email<input className={fieldControl} name="email" type="email" required defaultValue={user.email ?? undefined} autoComplete="email" /></label>
      <label className={field}>Business phone<input className={fieldControl} name="phone" type="tel" required autoComplete="tel" /></label>
      <label className={field}>Business address<textarea className={fieldControl} name="address" required autoComplete="street-address" rows={3} maxLength={400} /></label>
      <label className={field}>Tax or registration ID <small className="text-xs font-normal text-neutral-600">Optional</small><input className={fieldControl} name="taxId" maxLength={80} /></label>
      {status && <Failure message={status} />}
      <button className={buttonPrimary} type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button>
    </form>
  </section>;
}

function applicablePrice(item: WholesaleItem, quantity: number) {
  return [...item.breaks].sort((a,b) => b.minimumQuantity - a.minimumQuantity).find((tier) => quantity >= tier.minimumQuantity)?.unitPrice;
}

function QuoteHistory({ revision }: { revision: number }) {
  const result = useResource<QuoteRequest[]>('/wholesale/requests' + (revision ? `?rev=${revision}` : ''));
  const requests = result.data;
  if (result.error) return <Failure message={result.error} retry={result.retry} />;
  if (!requests) return <Preloader label="Loading quote requests…" />;
  if (!requests.length) return <p>No quote requests yet.</p>;
  return <WholesaleTable label="Quote request history" columns={['Request', 'Status', 'Quoted total', 'Order']}>
    {requests.map((request) => <tr key={request.id}>
      <td>{request.id}</td><td><span className={statusStyles}>{request.status.replaceAll('_',' ')}</span></td>
      <td>{request.quote ? money(request.quote.total) : '—'}</td>
      <td>{request.order ? <Link className="underline underline-offset-4" to={`/orders/${encodeURIComponent(orderReference(request.order))}`}>{orderReference(request.order)}</Link> : '—'}</td>
    </tr>)}
  </WholesaleTable>;
}

function WholesaleCatalog({ user }: { user: User }) {
  const result = useResource<PriceList>('/wholesale/catalog');
  const navigate = useNavigate();
  const [counts, setCounts] = useState<Record<string,number>>({});
  const [problem, setProblem] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const request = useRef<{ fingerprint: string; key: string } | null>(null);
  const sending = useRef(false);
  if (!result.data) return result.error
    ? <Failure message={result.error} retry={result.retry} />
    : <Preloader label="Loading wholesale catalog…" />;

  const { items, minimumQuantity } = result.data;
  const chosen = items.filter((item) => (counts[item.variantId] ?? 0) > 0);
  const quantity = chosen.reduce((total,item) => total + counts[item.variantId],0);
  const value = chosen.reduce((total,item) => total + (applicablePrice(item,counts[item.variantId]) ?? 0)*counts[item.variantId],0);
  const meetsMinimum = quantity >= minimumQuantity && chosen.every((item) => applicablePrice(item,counts[item.variantId]) !== undefined);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    setProblem('');
    setNotice('');
    if (!meetsMinimum || !quantity) {
      setProblem('Choose quantities that meet the order minimum and the listed quantity breaks.');
      return;
    }
    const form = new FormData(event.currentTarget);
    const address = readAddress(form);
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(address.phone)) {
      setProblem('Enter a valid Bangladesh mobile number.');
      return;
    }
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const quote = submitter instanceof HTMLButtonElement && submitter.value === 'quote';
    const payload: CheckoutPayload = {
      items: chosen.map((item) => ({variantId:item.variantId,quantity:counts[item.variantId]})),
      address, paymentMethod: formText(form,'paymentMethod') === 'cod' ? 'cod' : 'manual',
    };
    sending.current = true;
    setBusy(true);
    try {
      const fingerprint = JSON.stringify({quote,payload});
      if (request.current?.fingerprint !== fingerprint) request.current = {fingerprint,key:freshKey()};
      const options = {...jsonBody('POST',payload), headers:{'Idempotency-Key':request.current.key}};
      if (quote) {
        await api('/wholesale/requests',options);
        request.current = null;
        setCounts({});
        setNotice('Quote request sent.');
        setRevision((value) => value + 1);
      } else {
        const result = await api<Order | {order:Order}>('/wholesale/orders',options);
        const order = readOrderResponse(result);
        navigate(`/orders/${encodeURIComponent(orderReference(order))}`,{replace:true,state:{order}});
      }
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return <div className="grid min-w-0 gap-4">
    <form className="grid min-w-0 gap-4" onSubmit={(event) => void submit(event)}>
      <p>Minimum order quantity <strong>{minimumQuantity}</strong></p>
      {items.length ? <WholesaleTable label="Wholesale catalog" columns={['Product and SKU', 'Available', 'Price by quantity', 'Quantity']}>
        {items.map((item) => <tr key={item.variantId}>
          <td><strong>{item.productName}</strong><br />{item.sku} · {item.color} · {item.size} · {item.packSize === 1 ? 'Single' : `${item.packSize} pack`}</td>
          <td>{item.available}</td>
          <td>{item.breaks.map((tier) => <div key={tier.minimumQuantity}>{tier.minimumQuantity}+ · {money(tier.unitPrice)} each</div>)}</td>
          <td><label className={field}><span className="sr-only">Quantity for {item.sku}</span>
            <input className={`${fieldControl} min-w-20 disabled:opacity-50`} type="number" min="0" max={Math.min(item.available,10000)} inputMode="numeric" disabled={!item.available} value={counts[item.variantId] ?? ''} onChange={(event) => {
              const value = event.currentTarget.valueAsNumber;
              setCounts((old) => ({...old,[item.variantId]:Number.isInteger(value) ? Math.max(0,Math.min(value,item.available,10000)) : 0}));
            }} />
          </label></td>
        </tr>)}
      </WholesaleTable> : <p className={blank}>No variants are currently available on your price list.</p>}
      <p className={noticeStyles} role="status">{quantity} selected · Estimated subtotal {money(value)}</p>
      <div className="grid max-w-[580px] min-w-0 gap-4">
        <AddressFields user={user} />
        <fieldset className="grid min-w-0 gap-3.5 border border-neutral-300 p-[1.15rem]">
          <legend className="px-1.5 text-base font-bold">Payment</legend>
          <label className="flex min-h-8 items-center gap-3"><input className="shrink-0 accent-neutral-950" type="radio" name="paymentMethod" value="manual" defaultChecked /> Arrange manual payment with staff</label>
          <label className="flex min-h-8 items-center gap-3"><input className="shrink-0 accent-neutral-950" type="radio" name="paymentMethod" value="cod" /> Cash on delivery</label>
        </fieldset>
        {notice && <p className={noticeStyles} role="status">{notice}</p>}
        {problem && <Failure message={problem} />}
        <div className="flex flex-wrap items-center gap-3">
          <button className={buttonPrimary} type="submit" value="order" disabled={busy || !meetsMinimum || !quantity}>{busy ? 'Submitting…' : 'Place bulk order'}</button>
          <button className={buttonOutline} type="submit" value="quote" disabled={busy || !meetsMinimum || !quantity}>Request quote</button>
        </div>
      </div>
    </form>
    <section className={`${panel} min-w-0`}>
      <h2 className={heading}>Quote requests</h2>
      <QuoteHistory revision={revision} />
    </section>
  </div>;
}

function BuyerPortal() {
  const {user} = useAccount();
  const result = useResource<BuyerProfile | null>(user ? '/wholesale/profile' : undefined);
  const settings = useResource<VerificationSettings>(user === null ? '/checkout/settings' : undefined);
  const signInUnavailable = settings.data?.verificationRequired && !settings.data.verificationMethods?.length;
  return <Page title="Wholesale portal">
    {user === undefined ? <Preloader label="Loading account…" />
      : user === null ? <div className={blank}>
        <p>{signInUnavailable ? 'Wholesale sign-in is temporarily unavailable. You can still place a wholesale enquiry directly.' : 'Sign in or create a customer account to apply.'}</p>
        <div className="flex flex-wrap gap-2">
          {settings.data && !signInUnavailable && <Link className={buttonPrimary} to="/account?next=%2Fwholesale%2Fportal">Wholesale sign in</Link>}
          <Link className={signInUnavailable ? buttonPrimary : buttonOutline} to="/wholesale?contact=1">Contact us for wholesale</Link>
        </div>
      </div>
      : result.error ? <Failure message={result.error} retry={result.retry} />
      : result.data === undefined ? <Preloader label="Loading business profile…" />
      : result.data === null ? <BuyerApplication user={user} refresh={result.retry} />
      : result.data.status === 'approved' ? <div className="grid min-w-0 gap-4">
        <p className={noticeStyles}>Approved business account · {result.data.businessName}</p>
        <WholesaleCatalog user={user} />
      </div> : <div className={`${panel} max-w-[580px]`}>
        <h2 className={heading}>{result.data.businessName}</h2>
        <p><span className={statusStyles}>Application {result.data.status}</span></p>
        <p>{result.data.status === 'pending' ? 'Your application is awaiting staff review.' : result.data.decisionNote || 'Your application was declined.'}</p>
      </div>}
  </Page>;
}

export default function WholesalePage({ banners }: { banners: Banner[] }) {
  return <Routes>
    <Route index element={<WholesaleLanding banners={banners} />} />
    <Route path="apply" element={<BuyerPortal />} />
    <Route path="portal" element={<BuyerPortal />} />
  </Routes>;
}
