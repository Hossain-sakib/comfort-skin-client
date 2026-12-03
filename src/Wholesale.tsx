import { useRef, useState, type FormEvent } from 'react';
import { Link, Route, Routes, useNavigate } from 'react-router-dom';
import { api, money, type User } from './api';
import { CampaignBanner, Failure, Page } from './Catalog';
import { AddressFields, formText, freshKey, orderReference, readAddress, readOrderResponse, type CheckoutPayload, type Order } from './Shopping';
import { errorMessage, jsonBody, useAccount, useResource, type Banner, type EntityId } from './shop';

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

function WholesaleLanding({ banner }: { banner?: Banner }) {
  return <Page title="Wholesale" summary="Apply for a business account to view wholesale prices and order by size and SKU.">
    {banner ? <CampaignBanner banner={banner} /> : <section className="shop-collection-banner">
      <picture>
        <source media="(max-width: 620px)" srcSet="/media/wholesale-mobile.webp" />
        <img src="/media/wholesale.webp" loading="lazy" alt="Comfort Skin underwear displayed in a monochrome studio" />
      </picture>
      <div><h2>Order in bulk</h2><Link className="shop-link" to="/wholesale/portal">Go to wholesale portal</Link></div>
    </section>}
    <div className="shop-copy shop-stack">
      <p>Share your business details for approval. Approved buyers can order eligible stock, use quantity-based pricing, and request a quote.</p>
      <div><Link className="shop-button" to="/wholesale/portal">Apply or sign in</Link></div>
    </div>
  </Page>;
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
  return <section className="shop-panel shop-narrow shop-stack">
    <h2>Business application</h2>
    <form className="shop-form" onSubmit={(event) => void submit(event)}>
      <label className="shop-field">Business name<input name="businessName" required autoComplete="organization" maxLength={120} /></label>
      <label className="shop-field">Contact name<input name="contactName" required defaultValue={user.name} autoComplete="name" maxLength={100} /></label>
      <label className="shop-field">Business email<input name="email" type="email" required defaultValue={user.email} autoComplete="email" /></label>
      <label className="shop-field">Business phone<input name="phone" type="tel" required autoComplete="tel" /></label>
      <label className="shop-field">Business address<textarea name="address" required autoComplete="street-address" rows={3} maxLength={400} /></label>
      <label className="shop-field">Tax or registration ID <small>Optional</small><input name="taxId" maxLength={80} /></label>
      {status && <Failure message={status} />}
      <button className="shop-button" type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit application'}</button>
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
  if (!requests) return <p role="status">Loading quote requests…</p>;
  if (!requests.length) return <p>No quote requests yet.</p>;
  return <div className="shop-table-wrap"><table className="shop-table">
    <thead><tr><th scope="col">Request</th><th scope="col">Status</th><th scope="col">Quoted total</th><th scope="col">Order</th></tr></thead>
    <tbody>{requests.map((request) => <tr key={request.id}>
      <td>{request.id}</td><td><span className="shop-status">{request.status.replaceAll('_',' ')}</span></td>
      <td>{request.quote ? money(request.quote.total) : '—'}</td>
      <td>{request.order ? <Link to={`/orders/${encodeURIComponent(orderReference(request.order))}`}>{orderReference(request.order)}</Link> : '—'}</td>
    </tr>)}</tbody>
  </table></div>;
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
    : <p role="status">Loading wholesale catalog…</p>;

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

  return <div className="shop-stack">
    <form className="shop-form" onSubmit={(event) => void submit(event)}>
      <p>Minimum order quantity <strong>{minimumQuantity}</strong></p>
      {items.length ? <div className="shop-table-wrap"><table className="shop-table">
        <thead><tr><th scope="col">Product and SKU</th><th scope="col">Available</th><th scope="col">Price by quantity</th><th scope="col">Quantity</th></tr></thead>
        <tbody>{items.map((item) => <tr key={item.variantId}>
          <td><strong>{item.productName}</strong><br />{item.sku} · {item.color} · {item.size} · {item.packSize === 1 ? 'Single' : `${item.packSize} pack`}</td>
          <td>{item.available}</td>
          <td>{item.breaks.map((tier) => <div key={tier.minimumQuantity}>{tier.minimumQuantity}+ · {money(tier.unitPrice)} each</div>)}</td>
          <td><label className="shop-field"><span className="sr-shop">Quantity for {item.sku}</span>
            <input type="number" min="0" max={Math.min(item.available,10000)} inputMode="numeric" disabled={!item.available} value={counts[item.variantId] ?? ''} onChange={(event) => {
              const value = event.currentTarget.valueAsNumber;
              setCounts((old) => ({...old,[item.variantId]:Number.isInteger(value) ? Math.max(0,Math.min(value,item.available,10000)) : 0}));
            }} />
          </label></td>
        </tr>)}</tbody>
      </table></div> : <p className="shop-blank">No variants are currently available on your price list.</p>}
      <p className="shop-notice" role="status">{quantity} selected · Estimated subtotal {money(value)}</p>
      <div className="shop-narrow shop-stack">
        <AddressFields user={user} />
        <fieldset className="shop-form-section"><legend>Payment</legend>
          <label className="shop-inline"><input type="radio" name="paymentMethod" value="manual" defaultChecked /> Arrange manual payment with staff</label>
          <label className="shop-inline"><input type="radio" name="paymentMethod" value="cod" /> Cash on delivery</label>
        </fieldset>
        {notice && <p className="shop-notice" role="status">{notice}</p>}
        {problem && <Failure message={problem} />}
        <div className="shop-inline">
          <button className="shop-button" type="submit" value="order" disabled={busy || !meetsMinimum || !quantity}>{busy ? 'Submitting…' : 'Place bulk order'}</button>
          <button className="shop-button shop-button--outline" type="submit" value="quote" disabled={busy || !meetsMinimum || !quantity}>Request quote</button>
        </div>
      </div>
    </form>
    <section className="shop-panel shop-stack">
      <h2>Quote requests</h2>
      <QuoteHistory revision={revision} />
    </section>
  </div>;
}

function BuyerPortal() {
  const {user} = useAccount();
  const result = useResource<BuyerProfile | null>(user ? '/wholesale/profile' : undefined);
  return <Page title="Wholesale portal">
    {user === undefined ? <p role="status">Loading account…</p>
      : user === null ? <div className="shop-blank"><p>Sign in or create a customer account to apply.</p><Link className="shop-button" to="/account?next=%2Fwholesale%2Fportal">Sign in</Link></div>
      : result.error ? <Failure message={result.error} retry={result.retry} />
      : result.data === undefined ? <p role="status">Loading business profile…</p>
      : result.data === null ? <BuyerApplication user={user} refresh={result.retry} />
      : result.data.status === 'approved' ? <div className="shop-stack">
        <p className="shop-notice">Approved business account · {result.data.businessName}</p>
        <WholesaleCatalog user={user} />
      </div> : <div className="shop-panel shop-narrow shop-stack">
        <h2>{result.data.businessName}</h2>
        <p><span className="shop-status">Application {result.data.status}</span></p>
        <p>{result.data.status === 'pending' ? 'Your application is awaiting staff review.' : result.data.decisionNote || 'Your application was declined.'}</p>
      </div>}
  </Page>;
}

export default function WholesalePage({ banner }: { banner?: Banner }) {
  return <Routes>
    <Route index element={<WholesaleLanding banner={banner} />} />
    <Route path="apply" element={<BuyerPortal />} />
    <Route path="portal" element={<BuyerPortal />} />
  </Routes>;
}
