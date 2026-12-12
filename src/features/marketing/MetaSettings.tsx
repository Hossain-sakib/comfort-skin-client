import { useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { Preloader } from '../../components/Preloader';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { AdminButton, AdminNotice, AdminPageHeading, AdminPanel, controlClass, fieldLabelClass } from '../admin/ui';

type Settings = { pixelId: string; enabled: boolean; tokenSaved: boolean; conversionsAvailable: boolean };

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
    const form = event.currentTarget;
    const accessToken = String(new FormData(form).get('accessToken') ?? '').trim();
    setBusy(true);
    setProblem('');
    setMessage('');
    try {
      setSettings(await api<Settings>('/admin/marketing/meta', jsonBody('PUT', { pixelId: settings.pixelId, enabled: settings.enabled, accessToken: accessToken || undefined })));
      form.reset();
      setMessage('Meta settings saved.');
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function sendTest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const testCode = String(new FormData(event.currentTarget).get('testCode') ?? '').trim();
    setBusy(true);
    setProblem('');
    setMessage('');
    try {
      await api('/admin/marketing/meta/test', jsonBody('POST', { testCode }));
      setMessage('Meta accepted the test event. Check Test events in Meta Events Manager.');
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    setBusy(true);
    setProblem('');
    setMessage('');
    try {
      setSettings(await api<Settings>('/admin/marketing/meta', jsonBody('PUT', { pixelId: settings.pixelId, enabled: settings.enabled, disconnect: true })));
      setMessage('Conversions API disconnected.');
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  return <AdminPanel className="max-w-xl">
    <form className="grid gap-4" onSubmit={submit}>
      <p className="text-sm text-neutral-600">Copy the Pixel ID from Meta Events Manager. Page views are sent after a visitor opts in to marketing cookies.</p>
      <label className={fieldLabelClass}>Meta Pixel or dataset ID
        <input className={controlClass} inputMode="numeric" pattern="[0-9]{5,30}" maxLength={30} required={settings.enabled}
          value={settings.pixelId} onChange={(event) => setSettings({ ...settings, pixelId: event.target.value })} />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" className="size-4 accent-black" checked={settings.enabled}
          onChange={(event) => setSettings({ ...settings, enabled: event.target.checked })} /> Enable Meta Pixel
      </label>
      <fieldset className="grid gap-3 border-t border-neutral-200 pt-4">
        <legend className="pr-2 text-sm font-semibold">Conversions API</legend>
        <p className="text-sm text-neutral-600">{settings.tokenSaved ? 'An access token is saved.' : 'Generate an access token under Settings in Meta Events Manager.'}</p>
        {settings.conversionsAvailable ? <label className={fieldLabelClass}>Access token
          <input className={controlClass} type="password" name="accessToken" autoComplete="off" maxLength={4096}
            placeholder={settings.tokenSaved ? 'Only enter a value to replace the saved token' : 'Paste your Meta access token'} />
        </label> : <AdminNotice>Set META_CREDENTIALS_SECRET in the hosting environment to save a token.</AdminNotice>}
      </fieldset>
      <AdminButton tone="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</AdminButton>
    </form>
    {settings.tokenSaved && <form className="mt-5 grid gap-3 border-t border-neutral-200 pt-4" onSubmit={sendTest}>
      <label className={fieldLabelClass}>Test event code
        <input className={controlClass} name="testCode" autoComplete="off" maxLength={64} pattern="[A-Za-z0-9_\-]{4,64}" required />
      </label>
      <div className="flex flex-wrap gap-2">
        <AdminButton type="submit" disabled={busy || !settings.conversionsAvailable}>Send test event</AdminButton>
        <AdminButton disabled={busy} onClick={() => void disconnect()}>Disconnect Conversions API</AdminButton>
      </div>
    </form>}
    {problem && <div className="mt-3"><AdminNotice error>{problem}</AdminNotice></div>}
    {message && <div className="mt-3"><AdminNotice>{message}</AdminNotice></div>}
  </AdminPanel>;
}
