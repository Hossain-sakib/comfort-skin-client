import { useState, type FormEvent } from 'react';
import { Preloader } from '../../components/Preloader';
import { api } from '../../lib/api';
import { formText } from '../../lib/forms';
import { manualPaymentLabels, type ManualPaymentOption, type ManualPaymentProvider } from '../payments/manual';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, controlClass, fieldLabelClass } from './ui';

const path = '/admin/payment-methods';
const codPath = '/admin/checkout-payment/cash-on-delivery';

export function PaymentSettings() {
  const settings = useResource<ManualPaymentOption[]>(path);
  const cod = useResource<{ enabled: boolean }>(codPath);

  return <>
    <AdminPageHeading group="Settings" title="Payment methods" />
    {cod.error ? <AdminNotice error>{cod.error}</AdminNotice>
      : cod.data ? <CashOnDeliverySettings enabled={cod.data.enabled} />
      : <Preloader label="Loading cash on delivery settings…" />}
    {settings.error ? <AdminNotice error>{settings.error}</AdminNotice>
      : settings.data ? <ManualPaymentForm initial={settings.data} />
      : <Preloader label="Loading payment methods…" />}
  </>;
}

function ManualPaymentForm({ initial }: { initial: ManualPaymentOption[] }) {
  const [options, setOptions] = useState(initial);
  const [provider, setProvider] = useState<ManualPaymentProvider>('bkash');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const current = options.find(option => option.provider === provider);

  async function update(method: 'PUT' | 'PATCH', changes: Record<string, string | boolean>, message: string) {
    setBusy(true);
    setStatus('');
    setError('');
    try {
      const option = await api<ManualPaymentOption>(`${path}/${provider}`, jsonBody(method, changes));
      setOptions(previous => [...previous.filter(item => item.provider !== option.provider), option]);
      setStatus(message);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void update('PUT', {
      accountType: formText(values, 'accountType'),
      recipient: formText(values, 'recipient'),
      instructions: formText(values, 'instructions'),
      active: false,
    }, 'Account details saved.');
  }

  return <AdminPanel className="max-w-xl">
    <p className="text-sm text-neutral-600">Manual transfers appear at checkout after you save and enable them.</p>
    <label className={fieldLabelClass}>Payment method
      <select className={controlClass} value={provider} disabled={busy} onChange={event => {
        setProvider(event.target.value as ManualPaymentProvider);
        setStatus('');
        setError('');
      }}>
        {Object.entries(manualPaymentLabels).map(([value, label]) => <option key={value} value={value}>{label}{options.some(option => option.provider === value && option.active) ? ' · Enabled' : ''}</option>)}
      </select>
    </label>
    <form key={provider} className="grid gap-4" onSubmit={save}>
      <label className={fieldLabelClass}>Account type
        <select name="accountType" className={controlClass} defaultValue={current?.accountType ?? 'merchant'} disabled={busy}>
          <option value="merchant">Merchant</option><option value="personal">Personal</option>
        </select>
      </label>
      <label className={fieldLabelClass}>Wallet number or bank account details
        <input name="recipient" className={controlClass} defaultValue={current?.recipient} minLength={4} maxLength={120} required disabled={busy} />
      </label>
      <label className={fieldLabelClass}>Customer instructions
        <textarea name="instructions" className={controlClass} rows={3} defaultValue={current?.instructions} maxLength={400} disabled={busy} />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <AdminButton type="submit" tone="primary" disabled={busy}>Save account details</AdminButton>
        {current && <AdminButton type="button" disabled={busy} onClick={() => {
          void update('PATCH', { active: !current.active }, current.active ? 'Payment method disabled.' : 'Payment method enabled.');
        }}>{current.active ? 'Disable at checkout' : 'Enable at checkout'}</AdminButton>}
      </div>
      {error && <AdminNotice error>{error}</AdminNotice>}
      {status && <AdminNotice>{status}</AdminNotice>}
    </form>
  </AdminPanel>;
}

function CashOnDeliverySettings({ enabled: initial }: { enabled: boolean }) {
  const [enabled, setEnabled] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function toggle() {
    setBusy(true);
    setError('');
    try {
      const result = await api<{ enabled: boolean }>(codPath, jsonBody('PATCH', { enabled: !enabled }));
      setEnabled(result.enabled);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <AdminPanel className="mb-4 max-w-xl">
    <h2 className="font-semibold">Cash on delivery</h2>
    <p role="status" className="text-sm text-neutral-600">{enabled ? 'Enabled at checkout' : 'Disabled at checkout'}</p>
    {error && <AdminNotice error>{error}</AdminNotice>}
    <AdminButton type="button" onClick={() => void toggle()} disabled={busy}>
      {busy ? 'Saving…' : enabled ? 'Disable cash on delivery' : 'Enable cash on delivery'}
    </AdminButton>
  </AdminPanel>;
}
