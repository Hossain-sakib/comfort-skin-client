import { useState, type FormEvent } from 'react';
import { api, type User } from '../../lib/api';
import { Failure } from '../../components/Page';
import { errorMessage, jsonBody } from '../storefront/model';
import { field, fieldControl, outlinedPanel, primarySubmit } from '../storefront/styles';

export function ProfileSettings({ user, onSave }: { user: User; onSave: (user: User) => void }) {
  const [name, setName] = useState(user.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      const result = await api<{ user: User }>('/auth/me', jsonBody('PATCH', { name }));
      onSave(result.user);
      setName(result.user.name);
      setSaved(true);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return <section className={`${outlinedPanel} max-w-xl`}>
    <h2 className="text-lg font-bold">Profile</h2>
    {(user.email || user.phone) && <dl className="grid gap-2 text-sm">
      {user.email && <div><dt className="font-semibold text-neutral-600">Email</dt><dd className="wrap-anywhere">{user.email}</dd></div>}
      {user.phone && <div><dt className="font-semibold text-neutral-600">Mobile number</dt><dd>{user.phone}</dd></div>}
    </dl>}
    <form className="grid gap-3" onSubmit={save}>
      <label className={field}>Display name
        <input className={fieldControl} value={name} minLength={2} maxLength={100} required autoComplete="name"
          onChange={(event) => { setName(event.target.value); setSaved(false); }} />
      </label>
      {error && <Failure message={error} />}
      {saved && <p role="status" className="text-sm font-medium">Profile updated.</p>}
      <button className={`${primarySubmit} justify-self-start`} type="submit" disabled={busy || name.trim() === user.name}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>
  </section>;
}
