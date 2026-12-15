import { useState, type FormEvent } from 'react';
import { Preloader } from '../../components/Preloader';
import { api } from '../../lib/api';
import { formText } from '../../lib/forms';
import { manualPaymentLabels, type ManualPaymentOption, type ManualPaymentProvider } from '../payments/manual';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, controlClass, fieldLabelClass } from './ui';

const path = '/admin/payment-methods';

export function PaymentSettings() {
  const settings = useResource<ManualPaymentOption[]>(path);

  return <>
    <AdminPageHeading group="Settings" title="Payment methods" />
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
  const [saved, setSaved] = useState(false);
  const current = options.find(option => option.provider === provider);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setBusy(true);
    setSaved(false);
    setError('');
    try {
      const option = await api<ManualPaymentOption>(`${path}/${provider}`, jsonBody('PUT', {
        accountType: formText(values, 'accountType'),
        recipient: formText(values, 'recipient'),
        instructions: formText(values, 'instructions'),
        active: values.has('active'),
      }));
      setOptions(previous => [...previous.filter(item => item.provider !== option.provider), option]);
      setSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <AdminPanel className="max-w-xl">
    <p className="text-sm text-neutral-600">Set up manual transfers. Your team confirms each payment in Orders.</p>
    <label className={fieldLabelClass}>Payment method
      <select className={controlClass} value={provider} disabled={busy} onChange={event => {
        setProvider(event.target.value as ManualPaymentProvider);
        setSaved(false);
        setError('');
      }}>
        {Object.entries(manualPaymentLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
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
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input name="active" type="checkbox" defaultChecked={current?.active ?? false} disabled={busy} /> Show at checkout
      </label>
      {error && <AdminNotice error>{error}</AdminNotice>}
      {saved && <AdminNotice>Payment method saved.</AdminNotice>}
      <AdminButton type="submit" tone="primary" disabled={busy}>{busy ? 'Saving…' : 'Save payment method'}</AdminButton>
    </form>
  </AdminPanel>;
}
