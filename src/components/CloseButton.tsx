import { X } from 'lucide-react';

export function CloseButton({ label, onClose, className = '', autoFocus = false }: {
  label: string;
  onClose: () => void;
  className?: string;
  autoFocus?: boolean;
}) {
  return <button type="button" aria-label={label} autoFocus={autoFocus} onClick={onClose}
    className={`grid size-11 shrink-0 place-items-center rounded-md border border-neutral-300 bg-white text-neutral-950 hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 ${className}`}>
    <X size={18} aria-hidden="true" />
  </button>;
}
