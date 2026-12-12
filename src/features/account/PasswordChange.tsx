import { useId, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import { Failure } from '../../components/Page';
import { errorMessage, jsonBody, useResource } from '../storefront/model';
import { field, fieldControl, primarySubmit } from '../storefront/styles';

export function PasswordChange() {
  const passwordHint = useId();
  const settings = useResource<{ available: boolean }>('/auth/password');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const newPassword = fields.get('newPassword');
    setSaved(false);
    setError('');
    if (newPassword !== fields.get('confirmation')) {
      setError('The new passwords must match.');
      return;
    }
    setBusy(true);
    try {
      await api('/auth/password', jsonBody('PUT', { currentPassword: fields.get('currentPassword'), newPassword }));
      form.reset();
      setSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  if (settings.error) return <Failure message={settings.error} retry={settings.retry} />;
  if (!settings.data?.available) return null;
  return <details className="rounded-md border border-neutral-200 bg-white p-4">
    <summary className="cursor-pointer font-semibold">Change password</summary>
    <form className="mt-4 grid max-w-md gap-3" onSubmit={submit}>
      <label className={field}>Current password<input className={fieldControl} type="password" name="currentPassword" autoComplete="current-password" maxLength={128} required /></label>
      <label className={field}>New password<input className={fieldControl} type="password" name="newPassword" autoComplete="new-password" minLength={12} maxLength={128} aria-describedby={passwordHint} required /></label>
      <small id={passwordHint} className="-mt-1 text-neutral-600">Use at least 12 characters.</small>
      <label className={field}>Confirm new password<input className={fieldControl} type="password" name="confirmation" autoComplete="new-password" maxLength={128} required /></label>
      {error && <Failure message={error} />}
      {saved && <p className="text-sm" role="status">Password updated. Other sessions were signed out.</p>}
      <button type="submit" className={primarySubmit} disabled={busy}>{busy ? 'Saving…' : 'Update password'}</button>
    </form>
  </details>;
}
