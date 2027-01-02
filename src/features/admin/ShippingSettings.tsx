import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProviderConnections } from './ProviderConnections';
import { SelectControl } from '../../components/SelectControl';
import { Preloader } from '../../components/Preloader';
import { api, money } from '../../lib/api';
import { formText } from '../../lib/forms';
import { shippingCoverage, type ShippingMethod } from '../checkout/shipping';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, controlClass, fieldLabelClass } from './ui';

const path = '/admin/shipping-methods';

export function ShippingSettings() {
  const methods = useResource<ShippingMethod[]>(path);
  return <>
    <AdminPageHeading group="Settings" title="Shipping methods" />
    {methods.error ? <AdminNotice error>{methods.error}</AdminNotice>
      : methods.data ? <ShippingMethodForm initial={methods.data} />
      : <Preloader label="Loading shipping methods…" />}
    <ProviderConnections category="shipping" />
  </>;
}

function ShippingMethodForm({ initial }: { initial: ShippingMethod[] }) {
  const [methods, setMethods] = useState(initial);
  const [selection, setSelection] = useState(initial.length ? String(initial[0].id) : 'new');
  const [freeShipping, setFreeShipping] = useState(initial[0]?.fee === 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const method = methods.find(entry => String(entry.id) === selection);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const charge = formText(form, 'charge');
    setError('');
    setSaved(false);
    if (!freeShipping && !/^\d+(?:\.\d{1,2})?$/.test(charge)) {
      setError('Enter a charge in BDT with up to two decimal places.');
      return;
    }
    setBusy(true);
    try {
      const result = await api<ShippingMethod>(`${path}/${selection}`, jsonBody('PUT', {
        name: formText(form, 'name'),
        fee: freeShipping ? 0 : Math.round(Number(charge) * 100),
        active: form.has('active'),
        coverage: formText(form, 'coverage'),
      }));
      setMethods(previous => [...previous.filter(entry => entry.id !== result.id), result].sort((a, b) => a.id - b.id));
      setSelection(String(result.id));
      setFreeShipping(result.fee === 0);
      setSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <AdminPanel className="max-w-xl">
    <label className={fieldLabelClass}>Shipping method
      <SelectControl className={controlClass} value={selection} disabled={busy} onChange={event => {
        const next = event.target.value;
        setSelection(next);
        setFreeShipping(methods.find(entry => String(entry.id) === next)?.fee === 0);
        setError('');
        setSaved(false);
      }}>
        {methods.map(entry => <option key={entry.id} value={entry.id}>{entry.name} · {entry.fee === 0 ? 'Free shipping' : money(entry.fee)} · {entry.active ? 'Enabled' : 'Disabled'}</option>)}
        <option value="new">Add a shipping method</option>
      </SelectControl>
    </label>
    <form key={selection} className="mt-4 grid gap-4" onSubmit={save}>
      <label className={fieldLabelClass}>Checkout name
        <input className={controlClass} name="name" required maxLength={64} defaultValue={method?.name} disabled={busy} />
      </label>
      <label className={fieldLabelClass}>Delivery area
        <SelectControl className={controlClass} name="coverage" defaultValue={method?.coverage ?? 'all'} disabled={busy}>
          {Object.entries(shippingCoverage).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </SelectControl>
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={freeShipping} onChange={event => setFreeShipping(event.target.checked)} disabled={busy} /> Free shipping
      </label>
      <label className={freeShipping ? "hidden" : fieldLabelClass}>Shipping charge (BDT)
        <input className={controlClass} name="charge" type="number" min="0" max="10000" step="0.01" required defaultValue={method === undefined ? '' : method.fee / 100} disabled={busy || freeShipping} />
      </label>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" name="active" defaultChecked={method?.active ?? false} disabled={busy} /> Enable at checkout
      </label>
      {error && <AdminNotice error>{error}</AdminNotice>}
      {saved && <AdminNotice>Shipping method saved.</AdminNotice>}
      <AdminButton type="submit" tone="primary" disabled={busy}>{busy ? 'Saving…' : 'Save shipping method'}</AdminButton>
    </form>
    <Link to="/admin/discounts" className="mt-4 inline-block text-sm font-semibold underline underline-offset-4">Manage free-shipping discount codes</Link>
  </AdminPanel>;
}
