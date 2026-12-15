import { useRef, useState, type FormEvent } from 'react';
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

export function ProviderConnections({ category }: { category: Category }) {
  const settings = useResource<ProviderSettings>(path);
  const [selectedId, setSelectedId] = useState('');
  const providers = settings.data?.providers.filter(provider => provider.category === category) ?? [];
  const selected = providers.find(provider => provider.id === selectedId);

  return <AdminPanel className="mt-4 max-w-xl">
    <h2 className="font-semibold">{category === 'payment' ? 'Online payment gateways' : 'Courier connections'}</h2>
    {settings.error ? <AdminNotice error>{settings.error}</AdminNotice>
      : !settings.data ? <Preloader label="Loading providers…" />
      : <>
        <p className="text-sm text-neutral-600">Prepare credentials for your provider. Automatic processing requires a verified API connection.</p>
        {!settings.data.storageReady && <AdminNotice>Set the server’s PROVIDER_CREDENTIALS_SECRET before saving credentials.</AdminNotice>}
        <ul className="divide-y divide-neutral-200 rounded-md border border-neutral-200">
          {providers.map(provider => <li key={provider.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <span className="text-sm"><strong className="block">{provider.name}</strong>
              <span className="text-neutral-600">{provider.status === 'credentials_saved' ? 'Credentials saved · API connection pending' : 'Setup required'}</span>
            </span>
            <AdminButton size="small" type="button" onClick={() => setSelectedId(provider.id)} aria-pressed={selectedId === provider.id}>
              {provider.status === 'credentials_saved' ? 'Manage' : 'Set up'}
            </AdminButton>
          </li>)}
        </ul>
        {selected && <CredentialForm key={selected.id} provider={selected} storageReady={settings.data.storageReady} refresh={settings.retry} />}
      </>}
  </AdminPanel>;
}

function CredentialForm({ provider, storageReady, refresh }: { provider: Provider; storageReady: boolean; refresh: () => void }) {
  const nextField = useRef(2);
  const [fields, setFields] = useState([0, 1]);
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
      name: formText(values, `name-${field}`),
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
    <p className="text-sm text-neutral-600">Enter the field names and values from your merchant or courier account. Saving replaces the previous set.</p>
    <label className={fieldLabelClass}>Environment
      <SelectControl className={controlClass} value={mode} onChange={event => setMode(event.target.value === 'production' ? 'production' : 'sandbox')} disabled={busy || !storageReady}>
        <option value="sandbox">Sandbox</option><option value="production">Production</option>
      </SelectControl>
    </label>
    {fields.map((field, index) => <div key={field} className="grid gap-2 rounded-md border border-neutral-200 p-3 sm:grid-cols-2">
      <label className={fieldLabelClass}>Credential {index + 1} name
        <input className={controlClass} name={`name-${field}`} maxLength={60} required disabled={busy || !storageReady} />
      </label>
      <label className={fieldLabelClass}>Credential {index + 1} value
        <input className={controlClass} name={`value-${field}`} type="password" autoComplete="new-password" maxLength={4096} required disabled={busy || !storageReady} />
      </label>
      {fields.length > 1 && <AdminButton size="small" type="button" disabled={busy || !storageReady} onClick={() => setFields(fields.filter(value => value !== field))}>Remove field</AdminButton>}
    </div>)}
    <div className="flex flex-wrap gap-2">
      <AdminButton type="button" disabled={busy || !storageReady || fields.length >= 12} onClick={() => {
        const field = nextField.current++;
        setFields([...fields, field]);
      }}>Add credential field</AdminButton>
      <AdminButton type="submit" tone="primary" disabled={busy || !storageReady}>Save credentials</AdminButton>
      {provider.status === 'credentials_saved' && <AdminButton type="button" disabled={busy} onClick={() => void remove()}>Remove saved credentials</AdminButton>}
    </div>
    {status && <AdminNotice>{status}</AdminNotice>}
    {error && <AdminNotice error>{error}</AdminNotice>}
  </form>;
}
