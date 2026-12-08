import type { ComponentPropsWithoutRef } from 'react';
import { ChevronDown } from 'lucide-react';

export function SelectControl({ className = '', ...props }: ComponentPropsWithoutRef<'select'>) {
  return <span className="relative block min-w-0">
    <select {...props} className={`${className} block w-full min-w-0 cursor-pointer appearance-none pr-10 text-ellipsis disabled:cursor-default disabled:opacity-65`} />
    <span className="pointer-events-none absolute inset-y-2 right-0 grid w-9 place-items-center border-s border-[#ddd6cb] text-[#514a42]" aria-hidden="true">
      <ChevronDown size={16} strokeWidth={1.7} />
    </span>
  </span>;
}
