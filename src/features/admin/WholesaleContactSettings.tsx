import { useState, type FormEvent } from 'react';
import { Preloader } from '../../components/Preloader';
import { api } from '../../lib/api';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, controlClass, fieldLabelClass } from './ui';

export function WholesaleContactSettings() {
  const settings = useResource<{ message: string }>('/admin/wholesale-contact');
  return <>
    <AdminPageHeading title="Wholesale contact" />
    {settings.error ? <AdminNotice error>{settings.error}</AdminNotice>
      : settings.data ? <MessageForm initial={settings.data.message} />
      : <Preloader label="Loading contact settings…" />}
  </>;
}

function MessageForm({ initial }: { initial: string }) {
  const [message, setMessage] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const response = await api<{ message: string }>('/admin/wholesale-contact', jsonBody('PUT', { message }));
      setMessage(response.message);
      setSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <AdminPanel className="max-w-xl">
    <form className="grid gap-4" onSubmit={save}>
      <p className="text-sm text-neutral-600">This message opens as a draft when a shopper chooses WhatsApp or email.</p>
      <label className={fieldLabelClass}>Default wholesale message
        <textarea className={controlClass} rows={5} maxLength={800} required value={message}
          onChange={(event) => { setMessage(event.target.value); setSaved(false); }} />
      </label>
      {error && <AdminNotice error>{error}</AdminNotice>}
      {saved && <AdminNotice>Wholesale message saved.</AdminNotice>}
      <AdminButton type="submit" tone="primary" disabled={busy}>{busy ? 'Saving…' : 'Save message'}</AdminButton>
    </form>
  </AdminPanel>;
}
