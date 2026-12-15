import { useState, type FormEvent } from 'react';
import { api, apiBase, type User } from '../../lib/api';
import { Failure } from '../../components/Page';
import { errorMessage, jsonBody } from '../storefront/model';
import { buttonOutline, field, fieldControl, outlinedPanel, primarySubmit } from '../storefront/styles';

async function preparePhoto(file: File) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
    throw new Error('Choose a JPEG, PNG or WebP image up to 10 MB.');
  }
  const image = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 384;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('The image could not be prepared.');
    const side = Math.min(image.width, image.height);
    context.fillStyle = '#fff';
    context.fillRect(0, 0, 384, 384);
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 384, 384);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('The image could not be prepared.')), 'image/jpeg', 0.85);
    });
  } finally {
    image.close();
  }
}

export function ProfileAvatar({ user, className }: { user: User; className: string }) {
  if (user.photoVersion) {
    return <img className={`${className} object-cover`} alt="" src={`${apiBase}/auth/me/photo?v=${encodeURIComponent(user.photoVersion)}`} />;
  }
  if (user.role === 'admin') {
    return <img className={`${className} bg-neutral-100 p-1 object-contain`} src="/brand/comfort-skin-logo.webp" alt="Comfort Skin" />;
  }
  return <span aria-hidden="true" className={`${className} grid place-items-center bg-neutral-100 font-bold`}>{user.name.trim().charAt(0).toUpperCase()}</span>;
}

export function ProfileSettings({ user, onSave }: { user: User; onSave: (user: User) => void }) {
  const [name, setName] = useState(user.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [photoStatus, setPhotoStatus] = useState('');

  async function changePhoto(file?: File) {
    setBusy(true);
    setError('');
    setSaved(false);
    setPhotoStatus('');
    try {
      const result = await api<{ user: User }>('/auth/me/photo', file ? {
        method: 'PUT', body: await preparePhoto(file), headers: { 'Content-Type': 'image/jpeg' },
      } : { method: 'DELETE' });
      onSave(result.user);
      setPhotoStatus(file ? 'Profile photo updated.' : 'Profile photo removed.');
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setSaved(false);
    setPhotoStatus('');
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
    <div className="flex flex-wrap items-center gap-4">
      <ProfileAvatar user={user} className="size-20 shrink-0 rounded-md text-2xl" />
      <div className="flex flex-wrap gap-2">
        <label className={`${buttonOutline} relative focus-within:outline-2 focus-within:outline-offset-2 has-disabled:opacity-60`}>
          {user.photoVersion ? 'Change profile photo' : 'Upload profile photo'}
          <input className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-wait" type="file"
            accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => {
              const file = event.currentTarget.files?.[0];
              event.currentTarget.value = '';
              if (file) void changePhoto(file);
            }} />
        </label>
        {user.photoVersion && <button type="button" className={buttonOutline} disabled={busy} onClick={() => void changePhoto()}>Remove photo</button>}
      </div>
    </div>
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
      {photoStatus && <p role="status" className="text-sm font-medium">{photoStatus}</p>}
      {saved && <p role="status" className="text-sm font-medium">Profile updated.</p>}
      <button className={`${primarySubmit} justify-self-start`} type="submit" disabled={busy || name.trim() === user.name}>{busy ? 'Saving…' : 'Save profile'}</button>
    </form>
  </section>;
}
