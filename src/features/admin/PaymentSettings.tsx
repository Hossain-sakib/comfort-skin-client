import { useState, type FormEvent } from 'react';
import { ProviderConnections } from './ProviderConnections';
import { SelectControl } from '../../components/SelectControl';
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

  if ((!cod.data && !cod.error) || (!settings.data && !settings.error)) {
    return <Preloader label="Loading payment settings…" />;
  }

  return <>
    <AdminPageHeading group="Settings" title="Payment methods" />
    {cod.error ? <AdminNotice error>{cod.error}</AdminNotice>
      : cod.data ? <CashOnDeliverySettings enabled={cod.data.enabled} />
      : null}
    {settings.error ? <AdminNotice error>{settings.error}</AdminNotice>
      : settings.data ? <ManualPaymentForm initial={settings.data} />
      : null}
  </>;
}

function ManualPaymentForm({ initial }: { initial: ManualPaymentOption[] }) {
  const [options, setOptions] = useState(initial);
  const [provider, setProvider] = useState<ManualPaymentProvider>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const current = options.find(option => option.provider === provider);

  async function update(target: ManualPaymentProvider, method: 'PUT' | 'PATCH', changes: Record<string, string | boolean>, message: string) {
    setBusy(true);
    setStatus('');
    setError('');
    try {
      const option = await api<ManualPaymentOption>(`${path}/${target}`, jsonBody(method, changes));
      setOptions(previous => [...previous.filter(item => item.provider !== option.provider), option]);
      setStatus(message);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  function chooseProvider(next: ManualPaymentProvider) {
    setProvider(next);
    setStatus('');
    setError('');
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!provider) return;
    const values = new FormData(event.currentTarget);
    void update(provider, 'PUT', {
      accountType: provider === 'bank-transfer' ? 'merchant' : formText(values, 'accountType'),
      recipient: formText(values, 'recipient'),
      instructions: formText(values, 'instructions'),
    }, 'Account details saved.');
  }

  return <>
    <ProviderConnections category="payment" extraChoices={close => Object.entries(manualPaymentLabels)
      .filter(([provider]) => !options.some(option => option.provider === provider))
      .map(([value, label]) => <AdminButton key={value} type="button" className="w-full" onClick={() => {
        chooseProvider(value as ManualPaymentProvider);
        close();
      }}>{label}</AdminButton>)} />
    <AdminPanel className="mt-4 max-w-xl">
    <h2 className="font-semibold">Manual payment methods</h2>
    {options.length > 0 && <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
      {options.map(option => <li key={option.provider} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <span className="text-sm">
          <strong>{manualPaymentLabels[option.provider]}</strong>
          <span className="block text-neutral-600">{option.active ? 'Enabled' : 'Disabled'} · {option.accountType}</span>
        </span>
        <div className="flex flex-wrap gap-2">
          <AdminButton size="small" type="button" disabled={busy} onClick={() => chooseProvider(option.provider)}>Edit</AdminButton>
          <AdminButton size="small" type="button" disabled={busy} onClick={() => {
            void update(option.provider, 'PATCH', { active: !option.active }, option.active ? 'Payment method disabled.' : 'Payment method enabled.');
          }}>{option.active ? 'Disable' : 'Enable'}</AdminButton>
        </div>
      </li>)}
    </ul>}
    <p className="text-sm text-neutral-600">Manual transfers appear at checkout after you save and enable them.</p>
    {provider && <form key={provider} className="grid gap-4" onSubmit={save}>
      <h3 className="font-semibold">{manualPaymentLabels[provider]}</h3>
      {provider !== 'bank-transfer' && <label className={fieldLabelClass}>Account type
        <SelectControl name="accountType" className={controlClass} defaultValue={current?.accountType ?? 'merchant'} disabled={busy}>
          <option value="merchant">Merchant</option><option value="personal">Personal</option>
        </SelectControl>
      </label>}
      <label className={fieldLabelClass}>{provider === 'bank-transfer' ? 'Bank account details' : 'Wallet number'}
        <input name="recipient" className={controlClass} defaultValue={current?.recipient} minLength={4} maxLength={120} required disabled={busy} />
      </label>
      <label className={fieldLabelClass}>Customer instructions
        <textarea name="instructions" className={controlClass} rows={3} defaultValue={current?.instructions} maxLength={400} disabled={busy} />
      </label>
      <AdminButton type="submit" tone="primary" disabled={busy}>Save account details</AdminButton>
    </form>}
    {error && <AdminNotice error>{error}</AdminNotice>}
    {status && <AdminNotice>{status}</AdminNotice>}
    </AdminPanel>
  </>;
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
