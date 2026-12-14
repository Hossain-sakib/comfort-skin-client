import { ImagePlus } from 'lucide-react';
import { useRef, useState } from 'react';
import { api } from '../../lib/api';
import { estimatePhotoColour } from './galleryColours';
import { rowId, string, type Row } from './model';
import { AdminButton, AdminPanelHeading, controlClass } from './ui';

export function AssetUpload({ onUpload, estimateColour = false, multiple = false, onBusy }: {
  onUpload: (src: string, filename: string, estimate?: string) => void;
  estimateColour?: boolean;
  multiple?: boolean;
  onBusy?: (busy: boolean) => void;
}) {
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const label = multiple ? 'Upload photos' : 'Upload image';
  return <div className="min-w-0">
    <label className="relative inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-dashed border-neutral-400 bg-white px-3 py-2 text-sm font-semibold hover:bg-neutral-100 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-neutral-950">
      <ImagePlus size={16} aria-hidden="true" /><span aria-live="polite">{pending ? 'Uploading…' : label}</span>
      <input className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-wait" aria-label={label} type="file"
        accept="image/png,image/jpeg,image/webp" multiple={multiple} disabled={pending} onChange={async event => {
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = '';
          if (!files.length) return;
          setPending(true);
          setMessage('');
          onBusy?.(true);
          const errors: string[] = [];
          try {
            for (const file of files) {
              try {
                const uploaded = await api<Row>('/admin/media', {
                  method: 'POST', body: file, headers: { 'Content-Type': file.type, 'X-Filename': encodeURIComponent(file.name) },
                });
                onUpload(string(uploaded.src ?? uploaded.url), file.name, estimateColour ? await estimatePhotoColour(file) : undefined);
              } catch (error) {
                errors.push(`${file.name}: ${error instanceof Error ? error.message : 'Upload failed.'}`);
              }
            }
            setMessage(errors.join(' '));
          } finally {
            setPending(false);
            onBusy?.(false);
          }
        }} />
    </label>
    {message && <p className="mt-1 break-words text-sm" role="alert">{message}</p>}
  </div>;
}

export function MediaPicker({ id, options, value, onValue }: { id: string; options: Row[]; value: string; onValue: (src: string, filename: string) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const visible = options.filter(asset => string(asset.originalName).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <AdminButton id={id} className="justify-self-start" aria-haspopup="dialog" onClick={() => {
      setQuery('');
      dialog.current?.showModal();
    }}><ImagePlus size={16} aria-hidden="true" /> Choose from Media Library</AdminButton>
    <dialog ref={dialog} aria-labelledby={id + '-media-title'} className="m-auto max-h-[85dvh] w-[min(94vw,48rem)] overflow-auto rounded-lg border border-neutral-200 bg-white p-4 shadow-xl backdrop:bg-black/50 sm:p-5">
      <AdminPanelHeading id={id + '-media-title'} close={() => dialog.current?.close()}>Media Library</AdminPanelHeading>
      <input type="search" className={controlClass} aria-label="Search images" placeholder="Search images" value={query}
        onChange={event => setQuery(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') event.preventDefault(); }} />
      {visible.length === 0 ? <p className="mt-4 text-sm text-neutral-700">{query ? 'No matching images.' : 'No images in the library yet.'}</p>
        : <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {visible.map(asset => {
            const src = string(asset.src);
            const name = string(asset.originalName) || 'Image';
            return <button key={rowId(asset)} type="button" aria-pressed={src === value}
              className="min-w-0 overflow-hidden rounded-md border border-neutral-300 bg-white text-left text-neutral-950 hover:border-neutral-950 aria-pressed:border-neutral-950 aria-pressed:ring-1 aria-pressed:ring-neutral-950"
              onClick={() => { onValue(src, name); dialog.current?.close(); }}>
              <img className="aspect-square w-full bg-neutral-50 object-contain" alt="" src={src} loading="lazy" />
              <span className="block wrap-anywhere px-2 py-1.5 text-xs">{name}{src === value && ' · Selected'}</span>
            </button>;
          })}
        </div>}
    </dialog>
  </>;
}
