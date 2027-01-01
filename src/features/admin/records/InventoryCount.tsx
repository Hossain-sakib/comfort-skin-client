import { useRef, useState, type FormEvent } from 'react';
import { CloseButton } from '../../../components/CloseButton';
import { AdminButton, controlClass } from '../ui';

export function InventoryCount({ sku, location, onHand, reserved, onSave }: {
  sku: string;
  location: string;
  onHand: number;
  reserved: number;
  onSave: (count: number, expected: number, key: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const startingCount = useRef(onHand);
  const attempt = useRef({ count: -1, expected: -1, key: '' });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || draft === undefined) return;
    const count = Number(draft);
    if (!draft.trim() || !Number.isSafeInteger(count) || count < reserved) {
      setError(`Enter a whole number of at least ${reserved}.`);
      return;
    }
    const expected = startingCount.current;
    if (count === expected) { setDraft(undefined); return; }
    if (Math.abs(count - expected) > 10_000) {
      setError('Enter a change of up to 10,000 units.');
      return;
    }
    if (attempt.current.count !== count || attempt.current.expected !== expected) {
      attempt.current = { count, expected, key: crypto.randomUUID() };
    }
    setBusy(true);
    setError('');
    try {
      await onSave(count, expected, attempt.current.key);
      attempt.current = { count: -1, expected: -1, key: '' };
      setDraft(undefined);
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : 'Unable to save stock.');
    } finally {
      setBusy(false);
    }
  }

  if (draft === undefined) return <button type="button" aria-label={`Edit on-hand stock for ${sku} at ${location}`}
    className="min-h-11 rounded-md border border-neutral-300 px-2.5 font-semibold tabular-nums hover:bg-neutral-100"
    onClick={() => { startingCount.current = onHand; setError(''); setDraft(String(onHand)); }}>{onHand}</button>;

  return <form className="grid min-w-0 max-w-52 gap-2" onSubmit={save}>
    <input className={controlClass} aria-label={`On-hand stock for ${sku}`} type="number" inputMode="numeric" min={reserved} step={1}
      required autoFocus disabled={busy} value={draft} onChange={event => setDraft(event.target.value)} />
    <div className="flex flex-wrap items-center gap-1">
      <AdminButton size="small" tone="primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</AdminButton>
      {!busy && <CloseButton label="Cancel stock edit" onClose={() => setDraft(undefined)} />}
    </div>
    {error && <p role="alert" className="text-xs wrap-anywhere">{error}</p>}
  </form>;
}
