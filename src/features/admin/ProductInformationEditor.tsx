import { Plus } from 'lucide-react';
import { useId, useState, type Dispatch, type SetStateAction } from 'react';
import type { InformationBlock } from '../catalog/product-information';
import { CloseButton } from '../../components/CloseButton';
import { FieldInput } from './fields';
import { AdminButton, controlClass, fieldLabelClass } from './ui';

type Entry = InformationBlock & { id: string };
const types = ['text', 'image', 'video', 'link'] as const;
const imageField = { key: 'src', label: 'Image', kind: 'image' } as const;
const blank = (type: InformationBlock['type']): InformationBlock => {
  if (type === 'text') return { type, title: '', text: '' };
  if (type === 'image') return { type, title: '', src: '', alt: '' };
  return { type, title: '', src: '' };
};

export function ProductInformationEditor({ entries, onChange, onBusy }: {
  entries: Entry[];
  onChange: Dispatch<SetStateAction<Entry[]>>;
  onBusy: (busy: boolean) => void;
}) {
  const id = useId();
  const [choosing, setChoosing] = useState(false);

  function update(key: string, values: Partial<InformationBlock>) {
    onChange(current => current.map(entry => entry.id === key ? { ...entry, ...values } as Entry : entry));
  }

  function move(key: string, direction: -1 | 1) {
    onChange(current => {
      const from = current.findIndex(entry => entry.id === key);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  return <section className="mt-5 grid gap-3 border-t border-neutral-200 pt-4" aria-labelledby={id}>
    <h3 id={id} className="text-base font-bold">Product page content</h3>
    {entries.map((entry, index) => <fieldset key={entry.id} className="grid min-w-0 gap-3 rounded-md border border-neutral-200 p-3">
      <legend className="px-1 text-sm font-semibold capitalize">{entry.type} {index + 1}</legend>
      <div className="flex min-w-0 items-end gap-2">
        <label className={`grow ${fieldLabelClass}`}>{entry.type === 'link' ? 'Link text' : 'Heading (optional)'}
          <input className={controlClass} value={entry.title} maxLength={160} required={entry.type === 'link'}
            onChange={event => update(entry.id, { title: event.target.value })} />
        </label>
        <CloseButton label={`Remove ${entry.type} ${index + 1}`} onClose={() => onChange(current => current.filter(item => item.id !== entry.id))} />
      </div>
      {entry.type === 'text' ? <label className={fieldLabelClass}>Text
        <textarea className={controlClass} rows={3} required maxLength={8000} value={entry.text}
          onChange={event => update(entry.id, { text: event.target.value })} />
      </label> : entry.type === 'image' ? <>
        <FieldInput item={imageField} value={entry.src} onUploadBusy={onBusy} onValue={src => update(entry.id, { src: String(src) })} />
        <label className={fieldLabelClass}>Image description (optional)
          <input className={controlClass} value={entry.alt} maxLength={200} onChange={event => update(entry.id, { alt: event.target.value })} />
        </label>
      </> : <label className={fieldLabelClass}>{entry.type === 'video' ? 'MP4 or WebM URL' : 'Link URL'}
        <input className={controlClass} type="url" required maxLength={2048} placeholder="https://" value={entry.src}
          onChange={event => update(entry.id, { src: event.target.value })} />
      </label>}
      {entries.length > 1 && <div className="flex items-center gap-2" role="group" aria-label={`Position of ${entry.type} ${index + 1}`}>
        <AdminButton size="small" aria-disabled={index === 0} className="aria-disabled:opacity-50"
          onClick={() => move(entry.id, -1)}>Move up</AdminButton>
        <AdminButton size="small" aria-disabled={index === entries.length - 1} className="aria-disabled:opacity-50"
          onClick={() => move(entry.id, 1)}>Move down</AdminButton>
      </div>}
    </fieldset>)}
    {entries.length < 20 && <>
      <AdminButton size="small" className="justify-self-start" aria-expanded={choosing} aria-controls={id + '-types'} onClick={() => setChoosing(!choosing)}>
        <Plus size={16} aria-hidden="true" /> Add more info
      </AdminButton>
      <div id={id + '-types'} hidden={!choosing} className={choosing ? 'flex flex-wrap gap-2' : undefined}>
        {types.map(type => <AdminButton key={type} size="small" className="capitalize" onClick={() => {
          const entry = { ...blank(type), id: crypto.randomUUID() };
          onChange(current => [...current, entry]);
          setChoosing(false);
        }}>{type}</AdminButton>)}
      </div>
    </>}
  </section>;
}
