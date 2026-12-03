import { useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Box, CheckCircle2, Truck } from 'lucide-react';
import { api, money, type User } from './api';
import { Failure, Page } from './Catalog';
import { bangladeshDate, errorMessage, jsonBody, useAccount, useCart, useResource, type CartItem, type EntityId } from './shop';

const districts: Record<string, string[]> = {
  Barishal: ['Barguna', 'Barishal', 'Bhola', 'Jhalokati', 'Patuakhali', 'Pirojpur'],
  Chattogram: ['Bandarban', 'Brahmanbaria', 'Chandpur', 'Chattogram', 'Cumilla', "Cox’s Bazar", 'Feni', 'Khagrachhari', 'Lakshmipur', 'Noakhali', 'Rangamati'],
  Dhaka: ['Dhaka', 'Faridpur', 'Gazipur', 'Gopalganj', 'Kishoreganj', 'Madaripur', 'Manikganj', 'Munshiganj', 'Narayanganj', 'Narsingdi', 'Rajbari', 'Shariatpur', 'Tangail'],
  Khulna: ['Bagerhat', 'Chuadanga', 'Jashore', 'Jhenaidah', 'Khulna', 'Kushtia', 'Magura', 'Meherpur', 'Narail', 'Satkhira'],
  Mymensingh: ['Jamalpur', 'Mymensingh', 'Netrokona', 'Sherpur'],
  Rajshahi: ['Bogura', 'Chapainawabganj', 'Joypurhat', 'Naogaon', 'Natore', 'Pabna', 'Rajshahi', 'Sirajganj'],
  Rangpur: ['Dinajpur', 'Gaibandha', 'Kurigram', 'Lalmonirhat', 'Nilphamari', 'Panchagarh', 'Rangpur', 'Thakurgaon'],
  Sylhet: ['Habiganj', 'Moulvibazar', 'Sunamganj', 'Sylhet'],
};

export interface Address {
  name: string;
  phone: string;
  email: string;
  street: string;
  area: string;
  district: string;
  division: string;
  postalCode?: string;
}

export interface CheckoutPayload {
  items: { variantId: EntityId; quantity: number }[];
  address: Address;
  paymentMethod: 'cod' | 'manual';
  discountCode?: string;
}

interface OrderLine {
  id?: EntityId;
  variantId?: EntityId;
  name?: string;
  productName?: string;
  sku?: string;
  color?: string;
  size?: string;
  pack?: number;
  packSize?: number;
  quantity: number;
  unitPrice?: number;
  total?: number;
}

export interface Order {
  id: EntityId;
  reference?: string;
  code?: string;
  number?: string;
  orderNumber?: string;
  accessToken?: string;
  trackingToken?: string;
  guestToken?: string;
  createdAt?: string;
  channel?: string;
  status?: string;
  fulfillmentStatus?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  deliveryFee?: number;
  total?: number;
  trackingNumber?: string;
  carrier?: string;
  items?: OrderLine[];
  address?: Address;
}

export function formText(data: FormData, name: string): string {
  return String(data.get(name) ?? '').trim();
}

export function readAddress(data: FormData): Address {
  return {
    name: formText(data,'name'), phone: formText(data,'phone').replace(/[\s-]/g, ''),
    email: formText(data,'email'), street: formText(data,'street'),
    area: formText(data,'area'), district: formText(data,'district'), division: formText(data,'division'),
    postalCode: formText(data,'postalCode') || undefined,
  };
}

export function AddressFields({ user }: { user?: User | null }) {
  const [division, setDivision] = useState('Dhaka');
  return <fieldset className="shop-form-section">
    <legend>Contact and delivery</legend>
    <div className="shop-fields">
      <label className="shop-field">Full name<input name="name" autoComplete="name" required minLength={2} maxLength={100} defaultValue={user?.name} /></label>
      <label className="shop-field">Mobile number<input name="phone" type="tel" autoComplete="tel" inputMode="tel" placeholder="01XXXXXXXXX" required maxLength={18} /></label>
      <label className="shop-field shop-span">Email address
        <input name="email" type="email" autoComplete="email" required defaultValue={user?.email} maxLength={180} />
      </label>
      <label className="shop-field shop-span">House, road and street address<input name="street" autoComplete="address-line1" required minLength={5} maxLength={240} /></label>
      <label className="shop-field shop-span">Area or upazila<input name="area" autoComplete="address-line2" required maxLength={100} /></label>
      <label className="shop-field">Division
        <select name="division" value={division} onChange={(event) => setDivision(event.currentTarget.value)} autoComplete="address-level1" required>
          {Object.keys(districts).map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="shop-field">District
        <select name="district" key={division} autoComplete="address-level2" required defaultValue="">
          <option value="">Select a district</option>
          {districts[division]?.map((value) => <option key={value}>{value}</option>)}
        </select>
      </label>
      <label className="shop-field">Postal code <small>Optional</small>
        <input name="postalCode" autoComplete="postal-code" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} />
      </label>
    </div>
  </fieldset>;
}

function subtotal(items: CartItem[]) {
  return items.reduce((total, item) => total + item.price * item.quantity, 0);
}

export function freshKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(18));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function persistedKey(payload: CheckoutPayload) {
  const key = freshKey();
  if (!crypto.subtle) return key;
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(payload)));
    const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
    const previous = sessionStorage.getItem('comfort-skin-checkout-key');
    if (previous?.startsWith(fingerprint + ':')) return previous.slice(fingerprint.length + 1);
    sessionStorage.setItem('comfort-skin-checkout-key', fingerprint + ':' + key);
  } catch {
    // The current tab can still retry with the in-memory key.
  }
  return key;
}

export function orderReference(order: Order) {
  return order.reference ?? order.code ?? order.orderNumber ?? order.number ?? String(order.id);
}

export function readOrderResponse(value: Order | { order: Order; accessToken?: string; guestToken?: string; trackingToken?: string }): Order {
  if ('order' in value) return {
    ...value.order,
    accessToken: value.accessToken ?? value.guestToken ?? value.trackingToken ?? value.order.accessToken ?? value.order.guestToken,
  };
  return value;
}

function Summary({ items, checkout = false }: { items: CartItem[]; checkout?: boolean }) {
  const value = subtotal(items);
  const settings = useResource<{ shippingFee: number }>(checkout ? '/checkout/settings' : undefined);
  const shipping = settings.data?.shippingFee;
  return <aside className="shop-summary" aria-label="Order summary">
    <h2>Order summary</h2>
    <dl>
      {checkout && items.map((item) => <div key={item.variantId}>
        <dt>{item.name} · {item.size} × {item.quantity}</dt><dd>{money(item.price * item.quantity)}</dd>
      </div>)}
      <div><dt>Subtotal</dt><dd>{money(value)}</dd></div>
      <div><dt>Delivery</dt><dd>{typeof shipping === 'number' ? money(shipping) : 'At checkout'}</dd></div>
      {typeof shipping === 'number' && <div className="shop-total"><dt>Total before discounts</dt><dd>{money(value + shipping)}</dd></div>}
    </dl>
    {!checkout && items.length > 0 && <Link className="shop-button shop-button--wide" to="/checkout">Checkout</Link>}
  </aside>;
}

export function CartPage() {
  const { items, update } = useCart();
  return <Page title="Your bag">
    {items.length ? <div className="shop-columns">
      <div className="shop-stack">
        {items.map((item) => <article className="shop-cart-line" key={item.variantId}>
          {item.image && <img src={item.image} alt={item.name} loading="lazy" />}
          <div className="shop-stack shop-stack--small">
            <div>
              <h2><Link to={`/products/${encodeURIComponent(item.slug)}`}>{item.name}</Link></h2>
              <p>{item.color} · {item.size} · {item.pack === 1 ? 'Single' : `${item.pack} pack`}</p>
            </div>
            <label className="shop-field">Quantity
              <input type="number" inputMode="numeric" min="1" max={Math.min(item.availability ?? 99,99)} value={item.quantity} onChange={(event) => {
                const quantity = event.currentTarget.valueAsNumber;
                if (Number.isInteger(quantity) && quantity > 0) update(item.variantId,quantity);
              }} aria-label={`Quantity for ${item.name}, size ${item.size}`} />
            </label>
          </div>
          <div className="shop-stack shop-stack--small">
            <strong>{money(item.price * item.quantity)}</strong>
            <button className="shop-text-button" type="button" onClick={() => update(item.variantId,0)} aria-label={`Remove ${item.name}, size ${item.size}`}>Remove</button>
          </div>
        </article>)}
        <Link className="shop-link" to="/shop">Continue shopping</Link>
      </div>
      <Summary items={items} />
    </div> : <div className="shop-blank">
      <p>Your bag is empty.</p>
      <Link className="shop-button" to="/shop">Shop underwear</Link>
    </div>}
  </Page>;
}

export function CheckoutPage() {
  const { items, clear } = useCart();
  const { user } = useAccount();
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const current = useRef<{ payload: string; key: string } | null>(null);
  const submitGuard = useRef(false);
  const navigate = useNavigate();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitGuard.current || !items.length) return;
    const data = new FormData(event.currentTarget);
    const address = readAddress(data);
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(address.phone)) {
      setProblem('Enter a Bangladesh mobile number, such as 017XXXXXXXX.');
      return;
    }
    const payload: CheckoutPayload = {
      items: items.map(({ variantId, quantity }) => ({ variantId, quantity })),
      address,
      paymentMethod: formText(data,'paymentMethod') === 'manual' ? 'manual' : 'cod',
      discountCode: formText(data,'discountCode') || undefined,
    };
    submitGuard.current = true;
    setBusy(true);
    setProblem('');
    try {
      const fingerprint = JSON.stringify(payload);
      if (current.current?.payload !== fingerprint) current.current = { payload: fingerprint, key: await persistedKey(payload) };
      const result = await api<Order | { order: Order; accessToken?: string; guestToken?: string }>('/orders', {
        ...jsonBody('POST',payload), headers: { 'Idempotency-Key': current.current.key },
      });
      const order = readOrderResponse(result);
      try {
        sessionStorage.removeItem('comfort-skin-checkout-key');
      } catch {
        // The confirmation page also receives the order in navigation state.
      }
      clear();
      navigate(`/orders/${encodeURIComponent(orderReference(order))}`, { replace: true, state: { order } });
    } catch (error) {
      setProblem(errorMessage(error));
      submitGuard.current = false;
      setBusy(false);
    }
  }

  if (!items.length && !submitGuard.current) return <Navigate to="/cart" replace />;
  return <Page title="Checkout" summary="Delivery within Bangladesh. All amounts are in BDT.">
    <div className="shop-columns">
      <form className="shop-form" onSubmit={(event) => void submit(event)}>
        {user === null && <p>Checking out as a guest. <Link to="/account?next=%2Fcheckout">Sign in</Link></p>}
        <AddressFields key={user?.id ?? 'guest'} user={user} />
        <fieldset className="shop-form-section">
          <legend>Payment</legend>
          <label className="shop-inline"><input type="radio" name="paymentMethod" value="cod" defaultChecked /> Cash on delivery</label>
          <label className="shop-inline"><input type="radio" name="paymentMethod" value="manual" /> Arrange manual payment with staff</label>
          <label className="shop-field">Discount code <small>Optional</small><input name="discountCode" maxLength={40} autoComplete="off" /></label>
        </fieldset>
        {problem && <Failure message={problem} />}
        <button className="shop-button" type="submit" disabled={busy}>{busy ? 'Placing order…' : 'Place order'}</button>
      </form>
      <Summary items={items} checkout />
    </div>
  </Page>;
}

function OrderSummary({ order }: { order: Order }) {
  const created = order.createdAt ? new Date(order.createdAt) : undefined;
  const date = created && !Number.isNaN(created.valueOf()) ? bangladeshDate.format(created) : '';
  return <section className="shop-panel shop-stack">
    <header className="shop-inline">
      <h2>Order {orderReference(order)}</h2>
      {order.fulfillmentStatus ?? order.status ? <span className="shop-status"><Box size={14} aria-hidden="true" />{(order.fulfillmentStatus ?? order.status)?.replaceAll('_',' ')}</span> : null}
      {order.paymentStatus && <span className="shop-status">Payment {order.paymentStatus.replaceAll('_',' ')}</span>}
    </header>
    {date && <p>Placed {date}</p>}
    {order.trackingNumber && <p><Truck size={15} aria-hidden="true" /> {order.carrier ? order.carrier + ' · ' : ''}Tracking number {order.trackingNumber}</p>}
    {order.items && order.items.length > 0 && <div className="shop-table-wrap"><table className="shop-table">
      <thead><tr><th scope="col">Item</th><th scope="col">Qty</th><th scope="col">Amount</th></tr></thead>
      <tbody>{order.items.map((item,index) => {
        const amount = item.total ?? (typeof item.unitPrice === 'number' ? item.unitPrice * item.quantity : undefined);
        return <tr key={item.id ?? item.variantId ?? index}>
          <td>{item.productName ?? item.name ?? item.sku ?? 'Underwear'}<br /><small>{[item.color,item.size].filter(Boolean).join(' · ')}</small></td>
          <td>{item.quantity}</td><td>{typeof amount === 'number' ? money(amount) : '—'}</td>
        </tr>;
      })}</tbody>
    </table></div>}
    {typeof order.subtotal === 'number' && <p>Subtotal {money(order.subtotal)}</p>}
    {typeof order.shipping === 'number' && <p>Delivery {money(order.shipping)}</p>}
    {Boolean(order.discount) && <p>Discount −{money(order.discount ?? 0)}</p>}
    {typeof order.total === 'number' && <p><strong>Total {money(order.total)}</strong></p>}
    {order.paymentMethod && <p>{order.paymentMethod === 'cod' ? 'Cash on delivery' : 'Manual payment'}</p>}
  </section>;
}

export function OrderPage() {
  const { reference } = useParams();
  const location = useLocation();
  const display = (location.state as { order?: Order } | null)?.order;
  const track = `/track?reference=${encodeURIComponent(reference ?? '')}`;
  if (!display) return <Page title={reference ? `Order ${reference}` : 'Order confirmation'}>
    <Link className="shop-button" to={track}>Track this order</Link>
  </Page>;
  return <Page title="Order confirmed" summary="Keep your order reference and use the mobile number from checkout to track delivery.">
    <div className="shop-narrow shop-stack">
      <div className="shop-notice shop-inline"><CheckCircle2 size={20} aria-hidden="true" /> Your order has been placed.</div>
      <OrderSummary order={display} />
      <div className="shop-inline"><Link className="shop-button" to="/shop">Continue shopping</Link><Link className="shop-link" to={track}>Track order</Link></div>
    </div>
  </Page>;
}

export function TrackPage() {
  const location = useLocation();
  const initial = new URLSearchParams(location.search).get('reference') ?? '';
  const [order, setOrder] = useState<Order>();
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  async function track(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setOrder(undefined);
    setStatus('');
    const data = new FormData(event.currentTarget);
    try {
      const reference = formText(data,'reference');
      const phone = formText(data,'phone').replace(/[\s-]/g, '');
      const result = await api<Order>('/orders/track', jsonBody('POST',{code:reference,phone}));
      setOrder(result);
    } catch (error) {
      setStatus(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return <Page title="Track an order" summary="Enter the order reference and the mobile number you used at checkout.">
    <div className="shop-narrow shop-stack">
      <form className="shop-form" onSubmit={(event) => void track(event)}>
        <label className="shop-field">Order reference<input name="reference" defaultValue={initial} required autoCapitalize="characters" /></label>
        <label className="shop-field">Mobile number<input name="phone" type="tel" autoComplete="tel" inputMode="tel" required /></label>
        {status && <Failure message={status} />}
        <button className="shop-button" type="submit" disabled={busy}>{busy ? 'Looking up…' : 'Find order'}</button>
      </form>
      {order && <OrderSummary order={order} />}
    </div>
  </Page>;
}

function AccountHistory() {
  const result = useResource<Order[]>('/orders');
  if (result.error) return <Failure message={result.error} retry={result.retry} />;
  if (!result.data) return <p role="status">Loading orders…</p>;
  if (!result.data.length) return <p className="shop-blank">You have no orders yet.</p>;
  return <div className="shop-stack">{result.data.map((order) => <OrderSummary key={order.id} order={order} />)}</div>;
}

function AccountForm({ register = false }: { register?: boolean }) {
  const { setUser } = useAccount();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  const next = new URLSearchParams(location.search).get('next');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus('');
    const data = new FormData(event.currentTarget);
    try {
      const body = { email: formText(data,'email'), password: String(data.get('password') ?? ''), ...(register ? { name: formText(data,'name') } : {}) };
      const result = await api<{ user: User }>(register ? '/auth/register' : '/auth/login',jsonBody('POST',body));
      setUser(result.user);
      if (next && ['/checkout','/wholesale','/wholesale/portal'].includes(next)) navigate(next,{replace:true});
      else navigate('/account',{replace:true});
    } catch (error) {
      setStatus(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return <Page title={register ? 'Create an account' : 'Sign in'}>
    <div className="shop-narrow shop-stack">
      <form className="shop-form" onSubmit={(event) => void submit(event)}>
        {register && <label className="shop-field">Full name<input name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>}
        <label className="shop-field">Email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="shop-field">Password<input name="password" required minLength={register ? 12 : undefined} type="password" autoComplete={register ? 'new-password' : 'current-password'} />
          {register && <small>Use at least 12 characters.</small>}
        </label>
        {status && <Failure message={status} />}
        <button className="shop-button" type="submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      </form>
      <Link className="shop-link" to={(register ? '/account' : '/account/register') + location.search}>{register ? 'Already have an account? Sign in' : 'Create an account'}</Link>
    </div>
  </Page>;
}

export function AccountPage() {
  const { user, setUser } = useAccount();
  const [problem, setProblem] = useState('');
  const navigate = useNavigate();
  async function logout() {
    try {
      await api<null>('/auth/logout', { method: 'POST' });
      setUser(null);
      navigate('/account',{replace:true});
    } catch (error) {
      setProblem(errorMessage(error));
    }
  }
  if (user === undefined) return <Page title="Account"><p role="status">Loading account…</p></Page>;
  if (!user) return <Routes><Route path="register" element={<AccountForm register />} /><Route path="*" element={<AccountForm />} /></Routes>;
  return <Page title="Your account" summary={`Signed in as ${user.name}`}>
    <nav className="shop-tabs" aria-label="Account">
      <NavLink to="/account" end>Profile</NavLink><NavLink to="/account/orders">Orders</NavLink><NavLink to="/wholesale/portal">Wholesale portal</NavLink>
      {user.role !== 'customer' && <Link to="/admin">Staff dashboard</Link>}
    </nav>
    <Routes>
      <Route path="orders" element={<AccountHistory />} />
      <Route path="*" element={<section className="shop-panel shop-narrow shop-stack">
        <h2>Profile</h2><p>{user.name}</p><p>{user.email}</p>
        {problem && <Failure message={problem} />}
        <button className="shop-button shop-button--outline" type="button" onClick={() => void logout()}>Sign out</button>
      </section>} />
    </Routes>
  </Page>;
}
