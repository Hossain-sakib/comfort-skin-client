import { useEffect, useRef, useState } from 'react';
import { api } from '../../lib/api';
import { errorMessage, jsonBody } from '../storefront/model';
import { buttonPrimary, field, fieldControl, notice, underlinedLink } from '../storefront/styles';
import { contactLabel, isContactValid, normalizeContact, type ContactKind, type VerificationResult } from './contact';

export function ContactMethodPicker({ methods, value, onChange }: {
  methods: ContactKind[];
  value: ContactKind;
  onChange: (kind: ContactKind) => void;
}) {
  return <fieldset className="grid gap-2 border-0 p-0">
    <legend className="mb-2 text-sm font-semibold">Receive a code by</legend>
    <div className="flex flex-wrap gap-2">
      {methods.map(kind => <label key={kind} className="flex min-h-11 cursor-pointer items-center gap-2 border border-neutral-500 bg-white px-3 py-2 text-sm text-neutral-900 has-checked:border-neutral-950 has-checked:font-semibold">
        <input className="size-4 accent-neutral-950" type="radio" name="verificationMethod" value={kind} checked={value === kind} onChange={() => onChange(kind)} />
        {contactLabel(kind)}
      </label>)}
    </div>
  </fieldset>;
}

export function ContactCode({ kind, contact, purpose, name, requireName = false, onVerified }: {
  kind: ContactKind;
  contact: string;
  purpose: 'checkout' | 'account';
  name?: string;
  requireName?: boolean;
  onVerified: (result: VerificationResult) => void | Promise<void>;
}) {
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState<'send' | 'verify'>();
  const [problem, setProblem] = useState('');
  const active = useRef<AbortController | null>(null);
  const codeField = useRef<HTMLInputElement>(null);

  useEffect(() => () => active.current?.abort(), []);
  useEffect(() => { if (sent) codeField.current?.focus(); }, [sent]);

  function validDestination() {
    if (requireName && (name?.trim().length ?? 0) < 2) {
      setProblem('Enter your full name.');
      return false;
    }
    if (isContactValid(kind, contact)) return true;
    setProblem(kind === 'email' ? 'Enter a valid email address.' : 'Enter a valid Bangladesh mobile number.');
    return false;
  }

  async function run(action: 'send' | 'verify') {
    if (active.current || !validDestination()) return;
    if (action === 'verify' && !/^\d{6}$/.test(code)) {
      setProblem('Enter the six-digit code.');
      return;
    }
    const controller = new AbortController();
    const destination = normalizeContact(kind, contact);
    active.current = controller;
    setBusy(action);
    setProblem('');
    try {
      if (action === 'send') {
        await api<{ sent: true }>('/auth/contact/request', { ...jsonBody('POST', { kind, contact: destination }), signal: controller.signal });
        if (!controller.signal.aborted) {
          setCode('');
          setSent(true);
          if (sent) codeField.current?.focus();
        }
      } else {
        const response = await api<VerificationResult>('/auth/contact/verify', {
          ...jsonBody('POST', { kind, contact: destination, purpose, code, name: name?.trim() || undefined }), signal: controller.signal,
        });
        if (!controller.signal.aborted) await onVerified(response);
      }
    } catch (error) {
      if (!controller.signal.aborted) setProblem(errorMessage(error));
    } finally {
      if (!controller.signal.aborted) setBusy(undefined);
      active.current = null;
    }
  }

  return <div className="grid gap-3">
    {sent ? <>
      <p className="text-sm text-neutral-700" role="status">Code sent to {normalizeContact(kind, contact)}.</p>
      <label className={`${field} max-w-60`}>
        Verification code
        <input ref={codeField} className={`${fieldControl} tracking-widest`}
          inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event => setCode(event.currentTarget.value.replace(/\D/g, ''))}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void run('verify'); } }} />
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button className={`${buttonPrimary} disabled:opacity-50`} type="button" disabled={Boolean(busy)} onClick={() => void run('verify')}>
          {busy === 'verify' ? 'Verifying…' : 'Verify code'}
        </button>
        <button className={`${underlinedLink} px-1 text-sm disabled:opacity-50`} type="button" disabled={Boolean(busy)} onClick={() => void run('send')}>
          {busy === 'send' ? 'Sending…' : 'Resend code'}
        </button>
      </div>
    </> : <div>
      <button className={`${buttonPrimary} disabled:opacity-50`} type="button" disabled={Boolean(busy)} onClick={() => void run('send')}>{busy === 'send' ? 'Sending…' : 'Send code'}</button>
    </div>}
    {problem && <p className={`${notice} text-sm`} role="alert">{problem}</p>}
  </div>;
}
