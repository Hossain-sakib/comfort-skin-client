import { useFeedback } from '../../components/ActionFeedback';
import type { ShippingMethod } from './shipping';
import { manualPaymentLabels, type ManualPaymentOption } from '../payments/manual';
import { Preloader } from '../../components/Preloader';
import { useId, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { CheckCircle2, Minus, Plus, Trash2 } from 'lucide-react';
import { ApiError, api, money, type User } from '../../lib/api';
import { SelectControl } from '../../components/SelectControl';
import { Failure, Page } from '../../components/Page';
import { OrderSummary, SummaryTotals } from '../cart/OrderSummary';
import { AddressFields, readAddress } from './AddressFields';
import { useCheckoutQuote } from './useCheckoutQuote';
import { orderReference, persistedKey, readOrderResponse, type CheckoutPayload, type Order } from '../orders/model';
import { ContactCode, ContactMethodPicker } from '../identity/ContactControls';
import { contactMatches, isContactValid, normalizeContact, profileContact, type ContactKind, type VerificationSettings, type VerifiedContact } from '../identity/contact';
import { errorMessage, jsonBody, useAccount, useCart, useResource } from '../storefront/model';
import { buttonOutline, field, fieldControl, fieldLegend as legend, fieldSet as formSection, inlineActions as inline, primarySubmit as submitButton, shoppingColumns as columns, stacked as stack, underlinedLink } from '../storefront/styles';

export function CheckoutPage() {
  const { items } = useCart();
  const { user } = useAccount();
  const completed = useRef(false);
  const settings = useResource<CheckoutSettings>('/checkout/settings');
  const proof = useResource<{ verified: VerifiedContact | null }>(settings.data?.verificationRequired && user === null ? '/auth/contact/status' : undefined);
  if (!items.length && !completed.current) return <Navigate to="/cart" replace />;
  if (settings.error) return <Page title="Checkout"><Failure message={settings.error} retry={settings.retry} /></Page>;
  if (!settings.data || user === undefined || (settings.data.verificationRequired && user === null && !proof.data && !proof.error)) {
    return <Page title="Checkout"><p role="status">Preparing checkout…</p></Page>;
  }
  return <CheckoutForm settings={settings.data} refreshSettings={settings.retry} initialProof={proof.data?.verified ?? null} onOrderPlaced={() => { completed.current = true; }} />;
}

function CheckoutDiscount({ pricing, busy }: { pricing: ReturnType<typeof useCheckoutQuote>; busy: boolean }) {
  const id = useId();
  const [draft, setDraft] = useState('');
  const notify = useFeedback();
  const code = draft.trim().toUpperCase();
  const selected = pricing.appliedCode || pricing.pendingCode;
  const canApply = !busy && Boolean(code && code !== selected);

  function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (canApply) pricing.apply(code);
  }

  return <form className="grid gap-2 border-t border-neutral-300 pt-4" onSubmit={apply}>
    <label className={field} htmlFor={id}>Discount code</label>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
      <input id={id} className={fieldControl} value={draft} onChange={event => setDraft(event.currentTarget.value)} maxLength={40} autoComplete="off" disabled={busy} />
      <button className={`${buttonOutline} min-w-0 px-3 text-sm`} type="submit" disabled={!canApply}>Apply</button>
    </div>
    {selected && <div className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
      <span role="status">{pricing.appliedCode ? <><strong>{pricing.appliedCode}</strong> applied</> : <>Checking <strong>{pricing.pendingCode}</strong>…</>}</span>
      <button className={underlinedLink} type="button" disabled={busy} onClick={() => {
        setDraft('');
        pricing.apply('');
        notify(pricing.appliedCode ? 'success' : 'cancelled', pricing.appliedCode ? 'Discount code removed.' : 'Discount code check cancelled.');
      }}>
        {pricing.appliedCode ? 'Remove code' : 'Cancel'}
      </button>
    </div>}
    {pricing.discountError && <Failure message={pricing.discountError} />}
  </form>;
}

type CheckoutSettings = VerificationSettings & { codEnabled?: boolean; shippingMethods?: ShippingMethod[]; manualPaymentOptions?: Pick<ManualPaymentOption, 'provider'>[] };

function CheckoutForm({ settings, refreshSettings, initialProof, onOrderPlaced }: {
  settings: CheckoutSettings;
  refreshSettings: () => void;
  initialProof: VerifiedContact | null;
  onOrderPlaced: () => void;
}) {
  const { items, update, clear } = useCart();
  const { user, setUser } = useAccount();
  const orderFormId = useId();
  const orderItems = useMemo(() => {
    const totals = new Map<string, { variantId: (typeof items)[number]['variantId']; quantity: number }>();
    for (const item of items) {
      for (const component of item.components ?? [{ variantId: item.variantId, quantity: 1 }]) {
        const key = String(component.variantId);
        const quantity = item.quantity * component.quantity + (totals.get(key)?.quantity ?? 0);
        totals.set(key, { variantId: component.variantId, quantity });
      }
    }
    return [...totals.values()];
  }, [items]);
  const [district, setDistrict] = useState('');
  const area = district ? (district === 'Dhaka' ? 'dhaka' : 'outside_dhaka') : undefined;
  const shippingMethods = settings.shippingMethods?.filter(method => !method.coverage || method.coverage === 'all' || method.coverage === area);
  const [selectedShippingId, setShippingMethodId] = useState<number>();
  const shippingMethodId = shippingMethods?.find(method => method.id === selectedShippingId)?.id ?? shippingMethods?.[0]?.id;
  const hasShippingOption = shippingMethods === undefined || shippingMethods.length > 0;
  const pricing = useCheckoutQuote(orderItems, shippingMethodId, district || undefined, hasShippingOption);
  const paymentOptions = settings.manualPaymentOptions ?? [];
  const codEnabled = settings.codEnabled !== false;
  const [selectedPayment, setSelectedPayment] = useState<string>();
  const selectedManualProvider = paymentOptions.find(option => option.provider === selectedPayment)?.provider;
  const paymentChoice = selectedManualProvider ?? (codEnabled ? 'cod' : paymentOptions[0]?.provider);
  const hasPaymentOption = Boolean(paymentChoice);
  const verificationRequired = Boolean(settings.verificationRequired);
  const providers = settings.verificationMethods ?? [];
  const profile = profileContact(user);
  const [proof, setProof] = useState(initialProof);
  const [retryAccountVerification, setRetryAccountVerification] = useState(false);
  const [method, setMethod] = useState<ContactKind>(profile?.kind ?? initialProof?.kind ?? providers[0] ?? 'email');
  const [phone, setPhone] = useState(profile?.kind === 'phone' ? profile.contact : initialProof?.kind === 'phone' ? initialProof.contact : user?.phone ?? '');
  const [email, setEmail] = useState(profile?.kind === 'email' ? profile.contact : initialProof?.kind === 'email' ? initialProof.contact : '');
  const notify = useFeedback();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const current = useRef<{ payload: string; key: string } | null>(null);
  const submitGuard = useRef(false);
  const navigate = useNavigate();
  const destination = method === 'email' ? email : phone;
  const verifiedProfile = user?.contactVerified && !retryAccountVerification ? profile : null;
  const verified = !verificationRequired || contactMatches(user ? verifiedProfile : proof, method, destination);
  const methods = profile ? [profile.kind] : Array.from(new Set([...providers, ...(proof ? [proof.kind] : [])]));
  const staff = Boolean(user && user.role !== 'customer');
  const profileMismatch = Boolean(user && !contactMatches(profile, method, destination));
  const canOrder = hasShippingOption && hasPaymentOption && verified && Boolean(pricing.quote) && !staff;
  const prices = new Map(pricing.quote?.items.map(({ variantId, unitPrice }) => [String(variantId), unitPrice]));
  const quotedLines = pricing.quote && items.map((item) => {
    const unitPrice = item.components
      ? item.components.reduce((sum, part) => sum + (prices.get(String(part.variantId)) ?? 0) * part.quantity, 0)
      : prices.get(String(item.variantId)) ?? item.price;
    const count = item.quantity;
    const pack = item.pack === 1 ? `${count} ${count === 1 ? 'single item' : 'single items'}`
      : `${count} × ${item.pack}-piece box`;
    return {
      id: item.variantId, name: item.name, total: unitPrice * count,
      detail: [pack, item.size, item.color].filter(Boolean).join(' · '),
    };
  });

  function changeMethod(next: ContactKind) {
    setMethod(next);
    setProblem('');
  }

  function verificationControls() {
    if (verified) return <p className="flex items-center gap-2 text-sm font-semibold" role="status"><CheckCircle2 aria-hidden="true" size={18} />{method === 'email' ? 'Email verified' : 'Mobile number verified'}</p>;
    if (profileMismatch) return <p className="text-sm" role="status">Use your account {profile?.kind === 'phone' ? 'mobile number' : 'email address'} to verify checkout.</p>;
    if (!providers.length) return <p className="text-sm" role="status">Online order verification is temporarily unavailable. <a className="underline underline-offset-4" href="mailto:shop@comfortskinbd.com">Contact Comfort Skin</a></p>;
    if (!providers.includes(method)) return <p className="text-sm" role="status">Verification codes are currently unavailable for this method.</p>;
    return <ContactCode key={method + ':' + normalizeContact(method, destination)} kind={method} contact={destination}
      purpose={user ? 'account' : 'checkout'} onVerified={result => {
        setProblem('');
        if (user) {
          if (!result.user) throw new Error('We could not verify your account. Try again.');
          setUser(result.user);
          setRetryAccountVerification(false);
        } else {
          setProof(result.verified);
        }
      }} />;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quote = pricing.quote;
    if (submitGuard.current || !items.length || !canOrder || !quote) return;
    const data = new FormData(event.currentTarget);
    const address = readAddress(data);
    if (!isContactValid('phone', address.phone)) {
      setProblem('Enter a Bangladesh mobile number, such as 017XXXXXXXX.');
      return;
    }
    if (verificationRequired) {
      address.phone = normalizeContact('phone', address.phone);
      address.email = method === 'email' ? normalizeContact('email', address.email) : '';
    }
    const manualProvider = paymentChoice === 'cod' ? undefined : paymentChoice;
    const payload: CheckoutPayload & { mixedPacks?: { variantIds: (typeof items)[number]['variantId'][]; quantity: number }[] } = {
      items: orderItems,
      mixedPacks: items.some((item) => item.components) ? items.flatMap((item) => item.components
        ? [{ variantIds: item.components.flatMap((part) => Array.from({ length: part.quantity }, () => part.variantId)), quantity: item.quantity }]
        : []) : undefined,
      address,
      paymentMethod: manualProvider ? 'manual' : 'cod',
      manualProvider,
      shippingMethodId,
      discountCode: pricing.appliedCode || undefined,
    };
    submitGuard.current = true;
    setBusy(true);
    setProblem('');
    try {
      const fingerprint = JSON.stringify(payload);
      if (current.current?.payload !== fingerprint) current.current = { payload: fingerprint, key: await persistedKey(payload) };
      const result = await api<Order | { order: Order; user?: User; accessToken?: string; guestToken?: string }>('/orders', {
        ...jsonBody('POST', { ...payload, expectedTotal: quote.total }), headers: { 'Idempotency-Key': current.current.key },
      });
      const order = readOrderResponse(result);
      if ('order' in result && result.user) setUser(result.user);
      try {
        sessionStorage.removeItem('comfort-skin-checkout-key');
      } catch {
        // The confirmation page also receives the order in navigation state.
      }
      onOrderPlaced();
      notify('success', 'Your order was placed.');
      clear();
      navigate(`/orders/${encodeURIComponent(orderReference(order))}`, { replace: true, state: { order } });
    } catch (error) {
      if (error instanceof ApiError) {
        if (verificationRequired && error.status === 428) {
          setProof(null);
          setRetryAccountVerification(true);
        }
        if (error.status === 409) {
          refreshSettings();
          pricing.retry();
        }
      }
      const message = errorMessage(error);
      setProblem(message);
      notify('rejected', message);
      submitGuard.current = false;
      setBusy(false);
    }
  }

  return <Page title="Checkout">
    <div className={columns}>
      <div className="overflow-hidden rounded-md border border-neutral-200 bg-white md:hidden">
        <table className="w-full table-fixed text-xs" aria-label="Cart items">
          <thead className="bg-black text-white">
            <tr><th scope="col" colSpan={4} className="px-3 py-2.5 text-left">Products in your cart</th></tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {items.map((item, index) => <tr key={item.variantId} className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 px-3 py-2">
              <td className="col-span-3 py-1"><Link to={`/products/${encodeURIComponent(item.slug)}`} className="flex min-w-0 items-center gap-1.5 no-underline hover:underline">
                {item.image && <img src={item.image} className="size-8 shrink-0 rounded-sm bg-neutral-50 object-contain" alt="" />}
                <span className="min-w-0 wrap-anywhere">{item.name}<small className="block text-neutral-600">{item.size}{item.pack > 1 && ` · ${item.pack}-piece box`}</small></span>
              </Link></td>
              <td className="text-left font-semibold tabular-nums"><span className="sr-only">Price: </span>{money(quotedLines?.[index]?.total ?? item.price * item.quantity)}</td>
              <td><div className="flex items-center justify-center gap-1">
                <button className="grid size-11 place-items-center rounded-md border border-neutral-300" type="button"
                  disabled={busy || item.quantity <= 1} aria-label={`Decrease quantity of ${item.name}`} onClick={() => update(item.variantId, item.quantity - 1)}><Minus size={12} aria-hidden="true" /></button>
                <span className="min-w-3 text-center tabular-nums">{item.quantity}</span>
                <button className="grid size-11 place-items-center rounded-md border border-neutral-300" type="button"
                  disabled={busy || item.quantity >= Math.min(99, item.availability ?? 99)} aria-label={`Increase quantity of ${item.name}`} onClick={() => update(item.variantId, item.quantity + 1)}><Plus size={12} aria-hidden="true" /></button>
              </div></td>
              <td className="text-center"><button className="inline-grid size-11 place-items-center rounded-md hover:bg-neutral-100" type="button"
                disabled={busy} aria-label={`Remove ${item.name}`} onClick={() => update(item.variantId, 0)}><Trash2 size={15} aria-hidden="true" /></button></td>
            </tr>)}
          </tbody>
        </table>
      </div>
      <form id={orderFormId} className={stack} onSubmit={(event) => void submit(event)}>
        <AddressFields user={user} onDistrictChange={setDistrict} requireEmail={verificationRequired && method === 'email'} contact={verificationRequired ? { phone, email, onPhoneChange: setPhone, onEmailChange: setEmail, showEmail: method === 'email' } : undefined}
          verification={staff ? <p className="text-sm" role="alert">Sign out of your staff session to check out. <Link className="underline underline-offset-4" to="/account">Go to your account</Link></p> : verificationRequired ? <>
            {!profile && methods.length > 1 && <ContactMethodPicker methods={methods} value={method} onChange={changeMethod} />}
            {verificationControls()}
          </> : undefined} />
        {shippingMethods && <fieldset className={formSection}>
          <legend className={legend}>Shipping method</legend>
          {!hasShippingOption && <p role="status">{!district && settings.shippingMethods?.length ? 'Choose a district to see delivery options.' : 'Delivery is unavailable for this district.'}</p>}
          {hasShippingOption && <SelectControl className={fieldControl} name="shippingMethod" aria-label="Choose delivery area"
            disabled={busy} value={shippingMethodId ?? ''} onChange={event => setShippingMethodId(Number(event.currentTarget.value))}>
            {shippingMethods.map(method => <option key={method.id} value={method.id}>{method.name} · {money(method.fee)}</option>)}
          </SelectControl>}
        </fieldset>}
        <fieldset className={formSection}>
          <legend className={legend}>Payment</legend>
          {codEnabled && <label className={inline}><input className="size-4 accent-neutral-950" type="radio" name="paymentMethod" value="cod" checked={paymentChoice === 'cod'} onChange={() => setSelectedPayment('cod')} /> Cash on delivery</label>}
          {!hasPaymentOption && <p role="status">No payment methods are available at the moment.</p>}
          {paymentOptions.map(option => <label key={option.provider} className={inline}>
            <input className="size-4 accent-neutral-950" type="radio" name="paymentMethod" value={option.provider} checked={paymentChoice === option.provider} onChange={() => setSelectedPayment(option.provider)} /> {manualPaymentLabels[option.provider]} (manual transfer)
          </label>)}
        </fieldset>
      </form>
      <OrderSummary>
        {!hasShippingOption ? null : pricing.quote ? <SummaryTotals subtotal={pricing.quote.subtotal} shipping={pricing.quote.shipping}
          discount={pricing.quote.discount} total={pricing.quote.total} lines={quotedLines} hideLinesOnMobile />
          : pricing.error ? <Failure message={pricing.error} retry={() => { refreshSettings(); pricing.retry(); }} />
          : <Preloader inline label="Checking current prices and availability…" />}
        <CheckoutDiscount pricing={pricing} busy={busy} />
        {problem && <Failure message={problem} />}
        <button className={submitButton} form={orderFormId} type="submit" disabled={busy || !canOrder}>{busy ? 'Placing order…' : 'Place order'}</button>
        <Link className={`${underlinedLink} justify-center text-sm`} to="/cart">Edit cart</Link>
      </OrderSummary>
    </div>
  </Page>;
}
