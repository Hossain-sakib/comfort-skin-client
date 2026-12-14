import { Palette } from 'lucide-react';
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
  const name = pickedColourName(value);
  return <div className="flex min-w-0 items-center gap-2">
    <span className="relative grid size-12 shrink-0 place-items-center rounded border border-neutral-300 bg-white focus-within:outline-2 focus-within:outline-offset-[-2px]">
      {!name && <Palette size={17} className="pointer-events-none" aria-hidden="true" />}
      <input id={id ?? generatedId} aria-label={label} type="color"
        className={`absolute inset-0 size-full cursor-pointer p-1 outline-none ${name ? '' : 'opacity-0'}`}
        value={name ? value : '#171717'} onChange={event => onChange(event.target.value)} />
    </span>
    <span className="min-w-0 flex-1 text-sm font-normal text-neutral-700" aria-live="polite">{name || 'Choose colour'}</span>
    {resettable && value && <AdminButton size="small" onClick={() => onChange('')}>Reset</AdminButton>}
  </div>;
}
