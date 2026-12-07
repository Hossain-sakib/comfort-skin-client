import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type FormEvent } from 'react';
import { ChevronDown, ImagePlus, Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { resources, titleCase, type Field } from './config';
import { asRows, dataRows, encode, init, labelFor, rowId, string, type Row } from './model';
import { AdminButton, AdminNotice, AdminPanel, AdminPanelHeading, controlClass, fieldLabelClass, formGridClass } from './ui';

export function AssetUpload({ onUpload }: { onUpload: (src: string) => void }) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  return <div className="min-w-0">
    <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-neutral-400 bg-white px-3 py-2 text-sm font-semibold hover:bg-neutral-100 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-950">
      <ImagePlus size={16} aria-hidden="true" /><span>{pending ? 'Uploading…' : 'Upload image'}</span>
      <input className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-wait" type="file" accept="image/png,image/jpeg,image/webp" disabled={pending} onChange={async event => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = '';
        if (!file) return;
        setPending(true);
        setMessage('');
        try {
          const uploaded = await api<Row>('/admin/media', { method: 'POST', body: file, headers: { 'Content-Type': file.type, 'X-Filename': encodeURIComponent(file.name) } });
          onUpload(string(uploaded.src ?? uploaded.url));
        } catch (error) {
          setMessage(error instanceof Error ? error.message : 'Upload failed.');
        } finally {
          setPending(false);
        }
      }} />
    </label>
    {message && <p className="mt-1 text-sm" role="alert">{message}</p>}
  </div>;
}

function SelectControl(props: ComponentPropsWithoutRef<'select'>) {
  return <div className="relative min-w-0">
    <select {...props} className={`${controlClass} cursor-pointer appearance-none pr-9`} />
    <ChevronDown className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2" aria-hidden="true" size={16} />
  </div>;
}

function FieldInput({ item, value, onValue }: { item: Field; value: unknown; onValue: (v: unknown) => void }) {
  const id = useId();
  const [options, setOptions] = useState<Row[]>([]);
  const [lookupError, setLookupError] = useState('');

  useEffect(() => {
    const definition = item.resource ? resources[item.resource] : item.kind === 'image' ? resources.media : undefined;
    if (!definition) return;
    const abort = new AbortController();
    api<unknown>(definition.path, { signal: abort.signal }).then(result => setOptions(dataRows(result))).catch(error => {
      if (!abort.signal.aborted && (item.kind !== 'image' || error.status !== 403)) setLookupError(error.message);
    });
    return () => abort.abort();
  }, [item.kind, item.resource]);

  if (item.kind === 'check') {
    return <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
      <input className="size-5 shrink-0 accent-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2" type="checkbox" checked={Boolean(value)} onChange={event => onValue(event.target.checked)} />
      {item.label}
    </label>;
  }
  if (item.kind === 'array') {
    const rows = asRows(value);
    const fields = item.fields ?? [];
    return <fieldset className="col-span-full min-w-0 rounded-md border border-neutral-200 p-3">
      <legend className="px-1.5 font-semibold">{item.label}</legend>
      {rows.map((row, index) => <div className={`mb-3 ${formGridClass}`} key={index}>
        {fields.map(child => <FieldInput key={child.key} item={child} value={row[child.key]} onValue={next => onValue(rows.map((current, i) => i === index ? { ...current, [child.key]: next } : current))} />)}
        <AdminButton size="icon" aria-label={`Remove entry ${index + 1}`} onClick={() => onValue(rows.filter((_, i) => i !== index))}><Trash2 size={17} aria-hidden="true" /></AdminButton>
      </div>)}
      <AdminButton onClick={() => onValue([...rows, init(fields)])}><Plus size={15} aria-hidden="true" /> Add entry</AdminButton>
    </fieldset>;
  }
  const allowedValues = (Array.isArray(value) ? value : []).map(String);
  const basic = { id, required: item.required, value: string(value) };
  const onChange = (event: { target: { value: string } }) => onValue(event.target.value);
  const inputType = item.kind === 'time' ? 'datetime-local' : item.kind === 'number' || item.kind === 'amount' ? 'number' : item.kind === 'password' || item.kind === 'email' || item.kind === 'url' ? item.kind : 'text';

  return <div className={`min-w-0 ${fieldLabelClass} ${item.kind === 'area' ? 'col-span-full' : ''}`}>
    <label htmlFor={id}>{item.label}</label>
    {item.kind === 'area' ? <textarea className={controlClass} {...basic} onChange={onChange} rows={3} />
      : item.kind === 'select' ? <SelectControl {...basic} onChange={onChange}><option value="">Select</option>{item.options?.map(option => <option value={option} key={option}>{titleCase(option)}</option>)}</SelectControl>
      : item.kind === 'lookup' ? <SelectControl {...basic} onChange={onChange}><option value="">Select</option>{options.map(option => <option value={rowId(option)} key={rowId(option)}>{labelFor(option)}</option>)}</SelectControl>
      : item.kind === 'many' ? <select className={`${controlClass} min-h-20`} id={id} multiple value={allowedValues} onChange={event => onValue(Array.from(event.currentTarget.selectedOptions, option => Number(option.value)))}>{options.map(option => <option value={rowId(option)} key={rowId(option)}>{labelFor(option)}</option>)}</select>
      : item.kind === 'image' ? <>
        <input className={controlClass} {...basic} onChange={onChange} list={id + '-library'} placeholder="Image path" />
        <datalist id={id + '-library'}>{options.map(asset => <option key={rowId(asset)} value={string(asset.src)} label={string(asset.originalName)} />)}</datalist>
        <AssetUpload onUpload={onValue} />
      </> : <input className={controlClass} {...basic} type={inputType} step={item.kind === 'amount' ? '.01' : undefined} onChange={onChange} />}
    {lookupError && <small className="font-normal text-neutral-700" role="alert">{lookupError}</small>}
  </div>;
}

export function Editor({ title, fields, initial, onSave, onClose }: {
  title: string;
  fields: Field[];
  initial?: Row;
  onSave: (data: Row, key: string) => Promise<void>;
  onClose: () => void;
}) {
  const heading = useId();
  const [values, setValues] = useState<Row>(() => init(fields, initial));
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState('');
  const attempt = useRef({ payload: '', key: '' });

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFailure('');
    try {
      for (const item of fields) {
        if (item.kind === 'array' && item.required && !asRows(values[item.key]).length) {
          throw new Error(`Add at least one entry to ${item.label.toLowerCase()}.`);
        }
      }
      const data = encode(fields, values);
      const payload = JSON.stringify(data);
      if (attempt.current.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
      setPending(true);
      await onSave(data, attempt.current.key);
    } catch (error) {
      setFailure(error instanceof Error ? error.message : 'The update failed.');
    } finally {
      setPending(false);
    }
  }

  return <AdminPanel className="mb-4 print:hidden" aria-labelledby={heading}>
    <AdminPanelHeading id={heading} close={onClose}>{title}</AdminPanelHeading>
    <form onSubmit={submit}>
      <div className={`mb-4 ${formGridClass}`}>{fields.map(item =>
        <FieldInput key={item.key} item={item} value={values[item.key]} onValue={value => setValues(current => ({ ...current, [item.key]: value }))} />,
      )}</div>
      {failure && <AdminNotice error>{failure}</AdminNotice>}
      <AdminButton type="submit" tone="primary" disabled={pending}>{pending ? 'Saving…' : 'Save changes'}</AdminButton>
    </form>
  </AdminPanel>;
}
