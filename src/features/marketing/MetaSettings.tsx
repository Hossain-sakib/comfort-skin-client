import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { Preloader } from '../../components/Preloader';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, controlClass, fieldLabelClass } from '../admin/ui';

type Settings = { pixelId: string; enabled: boolean };

export function MetaSettings() {
  const settings = useResource<Settings>('/admin/marketing/meta');
  return <>
    <AdminPageHeading title="Meta marketing" />
    {settings.error ? <AdminNotice error>{settings.error}</AdminNotice>
      : settings.data ? <MetaForm initial={settings.data} /> : <Preloader label="Loading marketing settings…" />}
  </>;
}

function MetaForm({ initial }: { initial: Settings }) {
  const [settings, setSettings] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [problem, setProblem] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setProblem('');
    setMessage('');
    try {
      setSettings(await api<Settings>('/admin/marketing/meta', jsonBody('PUT', settings)));
      setMessage('Meta settings saved.');
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return <AdminPanel className="max-w-xl">
    <form className="grid gap-4" onSubmit={submit}>
      <p className="text-sm text-neutral-600">Copy the Pixel ID from Meta Events Manager. Page views are sent after a visitor opts in to marketing cookies.</p>
      <label className={fieldLabelClass}>Meta Pixel ID
        <input className={controlClass} inputMode="numeric" pattern="[0-9]{5,30}" maxLength={30} required={settings.enabled}
          value={settings.pixelId} onChange={(event) => setSettings({ ...settings, pixelId: event.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-black" checked={settings.enabled}
          onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })} /> Enable Meta Pixel
      </label>
      {problem && <AdminNotice error>{problem}</AdminNotice>}
      {message && <AdminNotice>{message}</AdminNotice>}
      <AdminButton tone="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</AdminButton>
    </form>
  </AdminPanel>;
}
