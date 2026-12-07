import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { api, type User } from '../../lib/api';
import { Page } from '../../components/Page';
import { useAccount } from '../storefront/model';
import { field, fieldControl, notice, underlinedLink } from '../storefront/styles';
import { ContactCode, ContactMethodPicker } from '../identity/ContactControls';
import { contactLabel, normalizeContact, type ContactKind, type VerificationResult } from '../identity/contact';

export function accountDestination(search: string) {
  const next = new URLSearchParams(search).get('next');
  return next && ['/checkout', '/wholesale', '/wholesale/portal'].includes(next) ? next : '/account';
}

export default function PasswordlessAccount({ methods, register = false }: { methods: ContactKind[]; register?: boolean }) {
  const [method, setMethod] = useState<ContactKind>(methods[0] ?? 'email');
  const [contact, setContact] = useState('');
  const [name, setName] = useState('');
  const { setUser } = useAccount();
  const navigate = useNavigate();
  const location = useLocation();

  async function verify(result: VerificationResult) {
    const user = result.user ?? (await api<{ user: User | null }>('/auth/me')).user;
    if (!user) throw new Error('We could not start your account session. Try again.');
    setUser(user);
    navigate(accountDestination(location.search), { replace: true });
  }

  return <Page title={register ? 'Create an account' : 'Sign in'} summary="Use one verification code sent to your email or mobile number.">
    <div className="grid max-w-xl gap-4">
      {methods.length ? <>
        <ContactMethodPicker methods={methods} value={method} onChange={next => { setMethod(next); setContact(''); }} />
        {register && <label className={field}>Full name
          <input className={fieldControl} autoComplete="name" required minLength={2} maxLength={100} value={name} onChange={event => setName(event.currentTarget.value)} />
        </label>}
        <label className={field}>{contactLabel(method)}
          <input className={fieldControl} type={method === 'email' ? 'email' : 'tel'} inputMode={method === 'email' ? 'email' : 'tel'}
            autoComplete={method === 'email' ? 'email' : 'tel'} required value={contact} onChange={event => setContact(event.currentTarget.value)} maxLength={method === 'email' ? 254 : 30} />
        </label>
        <ContactCode key={method + ':' + normalizeContact(method, contact)} kind={method} contact={contact} name={register ? name : undefined}
          requireName={register} purpose="account" onVerified={verify} />
        <Link className={`${underlinedLink} justify-self-start`} to={(register ? '/account' : '/account/register') + location.search}>
          {register ? 'Already have an account? Sign in' : 'Create an account'}
        </Link>
      </> : <p className={`${notice} text-sm`} role="alert">Verification codes are currently unavailable.</p>}
    </div>
  </Page>;
}
