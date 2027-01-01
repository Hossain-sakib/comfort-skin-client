import { CloseButton } from '../../components/CloseButton';
import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { Preloader } from '../../components/Preloader';
import { SelectControl } from '../../components/SelectControl';
import { api } from '../../lib/api';
import { formText } from '../../lib/forms';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { AdminButton, AdminNotice, AdminPanel, controlClass, fieldLabelClass } from './ui';

type Category = 'payment' | 'shipping';
type Mode = 'sandbox' | 'production';
interface Provider {
  id: string;
  name: string;
  category: Category;
  mode: Mode | null;
  status: 'not_configured' | 'credentials_saved';
}
interface ProviderSettings {
  storageReady: boolean;
  providers: Provider[];
}

const path = '/admin/provider-connections';

export function ProviderConnections({ category, extraChoices }: { category: Category; extraChoices?: (close: () => void) => ReactNode }) {
  const picker = useRef<HTMLDialogElement>(null);
  const pickerHeading = useId();
  const settings = useResource<ProviderSettings>(path);
  const [selectedId, setSelectedId] = useState('');
  const providers = settings.data?.providers.filter(provider => provider.category === category) ?? [];
  const selected = providers.find(provider => provider.id === selectedId);

  const close = () => picker.current?.close();

  return <AdminPanel className="mt-4 max-w-xl">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="font-semibold">{category === 'payment' ? 'Payment setup' : 'Courier connections'}</h2>
      <AdminButton type="button" tone="primary" aria-haspopup="dialog" onClick={() => picker.current?.showModal()}>
        <Plus size={16} aria-hidden="true" /> {category === 'payment' ? 'Add payment method' : 'Add courier'}
      </AdminButton>
    </div>
    {settings.error && <AdminNotice error>{settings.error}</AdminNotice>}
    {providers.some(provider => provider.status === 'credentials_saved') && <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
      {providers.filter(provider => provider.status === 'credentials_saved').map(provider => <li key={provider.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
        <span className="text-sm"><strong className="block">{provider.name}</strong><span className="text-neutral-600">Credentials saved · API connection pending</span></span>
        <AdminButton size="small" type="button" onClick={() => setSelectedId(provider.id)}>Manage</AdminButton>
      </li>)}
    </ul>}
    {selected && <CredentialForm key={selected.id} provider={selected} storageReady={Boolean(settings.data?.storageReady)} refresh={settings.retry} />}
    <dialog ref={picker} aria-labelledby={pickerHeading} className="interface-drawer interface-drawer--modal max-w-sm">
      <div className="grid gap-3">
        <div className="interface-drawer-heading">
          <h3 id={pickerHeading} className="font-semibold">{category === 'payment' ? 'Choose a payment method' : 'Choose a courier'}</h3>
          <CloseButton label="Close provider picker" onClose={close} />
        </div>
        <div className="grid gap-2">
          {extraChoices?.(close)}
          {!settings.data && !settings.error && <Preloader inline label="Loading providers…" />}
          {providers.filter(provider => provider.status !== 'credentials_saved').map(provider => <AdminButton key={provider.id} type="button" className="w-full" onClick={() => {
            setSelectedId(provider.id);
            close();
          }}>{provider.name}</AdminButton>)}
        </div>
      </div>
    </dialog>
  </AdminPanel>;
}

function CredentialForm({ provider, storageReady, refresh }: { provider: Provider; storageReady: boolean; refresh: () => void }) {
  const namedFields = provider.id === 'sslcommerz' ? ['Store ID', 'Store password']
    : provider.id === 'steadfast' ? ['API Key', 'Secret Key']
    : provider.id === 'pathao' ? ['Client ID', 'Client Secret', 'Username', 'Password']
    : provider.id === 'redx' ? ['API Token'] : undefined;
  const nextField = useRef(2);
  const [fields, setFields] = useState(() => namedFields ? namedFields.map((_, index) => index) : [0, 1]);
  const [mode, setMode] = useState<Mode>(provider.mode ?? 'sandbox');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const endpoint = `${path}/${provider.id}`;

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const credentials = fields.map(field => ({
      name: namedFields?.[field] ?? formText(values, `name-${field}`),
      value: String(values.get(`value-${field}`) ?? ''),
    }));
    setBusy(true);
    setStatus('');
    setError('');
    form.reset();
    try {
      await api(endpoint, jsonBody('PUT', { mode, credentials }));
      setStatus('Credentials saved. An API connection is still required.');
      refresh();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Remove the saved credentials for ${provider.name}?`)) return;
    setBusy(true);
    setStatus('');
    setError('');
    try {
      await api(endpoint, { method: 'DELETE' });
      setStatus('Credentials removed.');
      refresh();
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <form className="grid gap-3 border-t border-neutral-200 pt-4" onSubmit={save}>
    <h3 className="font-semibold">{provider.name} credentials</h3>
    {!storageReady && <AdminNotice>Secure credential storage is unavailable. Contact your site administrator to restore access.</AdminNotice>}
    <p className="text-sm text-neutral-600">Use the credentials from your merchant or courier account. Saving replaces the previous set.</p>
    <label className={fieldLabelClass}>Environment
      <SelectControl className={controlClass} value={mode} onChange={event => setMode(event.target.value === 'production' ? 'production' : 'sandbox')} disabled={busy || !storageReady}>
        <option value="sandbox">Sandbox</option><option value="production">Production</option>
      </SelectControl>
    </label>
    {fields.map((field, index) => <div key={field} className="grid min-w-0 gap-3 rounded-md border border-neutral-200 p-3">
      {!namedFields && <label className={fieldLabelClass}>Credential {index + 1} name
        <input className={controlClass} name={`name-${field}`} maxLength={60} required disabled={busy || !storageReady} />
      </label>}
      <label className={fieldLabelClass}>{namedFields?.[field] ?? `Credential ${index + 1} value`}
        <input className={controlClass} name={`value-${field}`} type="password" autoComplete="new-password" maxLength={4096} required disabled={busy || !storageReady} />
      </label>
      {!namedFields && fields.length > 1 && <AdminButton size="small" type="button" disabled={busy || !storageReady} onClick={() => setFields(fields.filter(value => value !== field))}>Remove field</AdminButton>}
    </div>)}
    <div className="grid gap-2 sm:grid-cols-2">
      {!namedFields && <AdminButton type="button" disabled={busy || !storageReady || fields.length >= 12} onClick={() => {
        const field = nextField.current++;
        setFields([...fields, field]);
      }}>Add credential field</AdminButton>}
      <AdminButton type="submit" tone="primary" className="w-full" disabled={busy || !storageReady}>Save credentials</AdminButton>
      {provider.status === 'credentials_saved' && <AdminButton type="button" disabled={busy} onClick={() => void remove()}>Remove saved credentials</AdminButton>}
    </div>
    {status && <AdminNotice>{status}</AdminNotice>}
    {error && <AdminNotice error>{error}</AdminNotice>}
  </form>;
}
