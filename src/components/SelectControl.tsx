import type { ComponentPropsWithoutRef } from 'react';
import { ChevronDown } from 'lucide-react';

export function SelectControl({ className = '', ...props }: ComponentPropsWithoutRef<'select'>) {
  return <span className="relative block min-w-0">
    <select {...props} className={`${className} block w-full min-w-0 cursor-pointer appearance-none pr-10 text-ellipsis disabled:cursor-default disabled:opacity-65`} />
    <span className="pointer-events-none absolute inset-y-0 right-0 grid w-10 place-items-center text-neutral-700" aria-hidden="true">
      <ChevronDown size={16} strokeWidth={1.7} />
    </span>
  </span>;
}
