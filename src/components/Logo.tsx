import { Compass } from 'lucide-react';

interface LogoProps {
  variant?: 'light' | 'dark';
}

export default function Logo({ variant = 'dark' }: LogoProps) {
  const isLight = variant === 'light';
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg ${
          isLight ? 'bg-paper text-brand-800' : 'bg-brand-700 text-paper'
        }`}
      >
        <Compass className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
      </span>
      <span
        className={`font-display text-[1.35rem] leading-none tracking-tight ${
          isLight ? 'text-paper' : 'text-ink-950'
        }`}
      >
        Recall<span className={isLight ? 'text-sand-300' : 'text-sand-600'}>OS</span>
      </span>
    </div>
  );
}
