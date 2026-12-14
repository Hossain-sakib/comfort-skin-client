import { useId } from 'react';
import { pickedColourName } from './galleryColours';
import { AdminButton } from './ui';

export function SwatchPicker({ id, label, value, onChange, resettable = true }: {
  id?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  resettable?: boolean;
}) {
  const generatedId = useId();
  return <div className="flex min-w-0 items-center gap-2">
    <input id={id ?? generatedId} aria-label={label} type="color"
      className="h-12 w-12 shrink-0 cursor-pointer rounded border border-neutral-300 bg-white p-1"
      value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#171717'}
      onChange={event => onChange(event.target.value)} />
    <span className="min-w-0 flex-1 text-sm font-normal text-neutral-700" aria-live="polite">{pickedColourName(value) || 'Automatic'}</span>
    {resettable && value && <AdminButton size="small" onClick={() => onChange('')}>Reset</AdminButton>}
  </div>;
}
