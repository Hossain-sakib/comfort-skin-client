import { PasswordChange } from './PasswordChange';
import { Preloader } from '../../components/Preloader';
import { useState, type FormEvent } from 'react';
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { api, type User } from '../../lib/api';
import { Failure, Page } from '../../components/Page';
import { formText } from '../../lib/forms';
import { AccountHistory } from '../orders/OrderPages';
import PasswordlessAccount, { accountDestination } from './PasswordlessAccount';
import type { VerificationSettings } from '../identity/contact';
import { errorMessage, jsonBody, canOpenOwnerDashboard, useAccount, useResource } from '../storefront/model';
import { buttonOutline, field, fieldControl, narrowStack as narrow, optionalLabel as optional, outlinedPanel as panel, primarySubmit as submitButton, stacked as stack, underlinedLink } from '../storefront/styles';

const tab = 'flex min-h-11 items-center px-1.5 py-0.5 no-underline aria-[current=page]:border-b-2 aria-[current=page]:border-neutral-950 aria-[current=page]:font-[750]';

function AccountForm({ register = false }: { register?: boolean }) {
  const { setUser } = useAccount();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const location = useLocation();
  const navigate = useNavigate();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setStatus('');
    const data = new FormData(event.currentTarget);
    try {
      const body = { email: formText(data,'email'), password: String(data.get('password') ?? ''), ...(register ? { name: formText(data,'name') } : {}) };
      const result = await api<{ user: User }>(register ? '/auth/register' : '/auth/login',jsonBody('POST',body));
      setUser(result.user);
      navigate(accountDestination(location.search), { replace: true });
    } catch (error) {
      setStatus(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }
  return <Page title={register ? 'Create an account' : 'Sign in'}>
    <div className={narrow}>
      <form className={stack} onSubmit={(event) => void submit(event)}>
        {register && <label className={field}>Full name<input className={fieldControl} name="name" required minLength={2} maxLength={100} autoComplete="name" /></label>}
        <label className={field}>Email<input className={fieldControl} name="email" type="email" required autoComplete="email" /></label>
        <label className={field}>Password<input className={fieldControl} name="password" required minLength={register ? 12 : undefined} type="password" autoComplete={register ? 'new-password' : 'current-password'} />
          {register && <small className={optional}>Use at least 12 characters.</small>}
        </label>
        {status && <Failure message={status} />}
        <button className={submitButton} type="submit" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}</button>
      </form>
      <Link className={`${underlinedLink} justify-self-start`} to={(register ? '/account' : '/account/register') + location.search}>{register ? 'Already have an account? Sign in' : 'Create an account'}</Link>
    </div>
  </Page>;
}

export function AccountPage() {
  const { user, setUser } = useAccount();
  const settings = useResource<VerificationSettings>(user === null ? '/checkout/settings' : undefined);
  const [problem, setProblem] = useState('');
  const navigate = useNavigate();
  const [signingOut, setSigningOut] = useState(false);
  async function logout() {
    setProblem('');
    setSigningOut(true);
    try {
      await api<null>('/auth/logout', { method: 'POST' });
      setUser(null);
      navigate('/account',{replace:true});
    } catch (error) {
      setProblem(errorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }
  if (user === undefined || (user === null && !settings.data && !settings.error)) return <Page title="Account"><Preloader label="Loading account…" /></Page>;
  if (!user) {
    if (settings.error) return <Page title="Account"><Failure message={settings.error} retry={settings.retry} /></Page>;
    const methods = settings.data?.verificationMethods ?? [];
    const passwordless = settings.data?.verificationRequired;
    return <>
    <Routes>
      <Route path="register" element={passwordless ? <PasswordlessAccount key="register" methods={methods} register /> : <AccountForm key="register" register />} />
      <Route path="*" element={passwordless ? <PasswordlessAccount key="sign-in" methods={methods} /> : <AccountForm key="sign-in" />} />
    </Routes>
    <div className="px-4 pb-5 sm:px-[3.8vw]"><Link className={`${underlinedLink} text-sm`} to="/admin">Staff sign in</Link></div>
    </>;
  }
  return <Page title="Your account" summary={`Signed in as ${user.name}`}>
    {canOpenOwnerDashboard(user) && <Link className={`${buttonOutline} mb-4 w-fit`} to="/admin">Open dashboard</Link>}
    <nav className="mb-4 flex flex-wrap gap-[.9rem] border-b border-neutral-300" aria-label="Account">
      <NavLink className={tab} to="/account" end>Profile</NavLink><NavLink className={tab} to="/account/orders">Orders</NavLink><NavLink className={tab} to="/wholesale/portal">Wholesale portal</NavLink>
    </nav>
    <div className="mb-4">
      {problem && <Failure message={problem} />}
      <button className={buttonOutline} type="button" disabled={signingOut} onClick={() => void logout()}>{signingOut ? 'Signing out…' : 'Sign out'}</button>
    </div>
    <Routes>
      <Route path="orders" element={<AccountHistory />} />
      <Route path="*" element={<section className={`${panel} max-w-[580px]`}>
        <h2 className="font-display text-[1.3rem] font-bold tracking-[-.04em]">Profile</h2><p>{user.name}</p>{user.email && <p className="[overflow-wrap:anywhere]">{user.email}</p>}{user.phone && <p>{user.phone}</p>}
      <PasswordChange /></section>} />
    </Routes>
  </Page>;
}
