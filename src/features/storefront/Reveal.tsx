import { useEffect, useRef, useState, type ReactNode } from 'react';

export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  const element = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const target = element.current;
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setVisible(true);
      observer.disconnect();
    }, { threshold: 0.08 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return <div ref={element} data-visible={visible} className={`${className} motion-safe:translate-y-5 motion-safe:opacity-0 motion-safe:transition-[opacity,translate] motion-safe:duration-700 motion-safe:ease-out motion-safe:data-[visible=true]:translate-y-0 motion-safe:data-[visible=true]:opacity-100 motion-safe:focus-within:translate-y-0 motion-safe:focus-within:opacity-100`}>
    {children}
  </div>;
}
