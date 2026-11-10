import type { ReactNode } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';

interface StatusPanelProps {
  kind: 'loading' | 'error' | 'empty';
  title: string;
  message?: string;
  action?: ReactNode;
}

export default function StatusPanel({ kind, title, message, action }: StatusPanelProps) {
  if (kind === 'loading') {
    return (
      <div className="flex items-center gap-3 py-16 text-sm text-ink-500" role="status">
        <Loader2 className="h-4 w-4 animate-spin text-brand-600" aria-hidden="true" />
        {title}
      </div>
    );
  }

  const isError = kind === 'error';
  return (
    <div
      role={isError ? 'alert' : undefined}
      className={`flex flex-col gap-3 border-l-2 py-4 pl-5 ${isError ? 'border-danger-500' : 'border-ink-200'}`}
    >
      <div className="flex items-start gap-2.5">
        {isError && <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" aria-hidden="true" />}
        <div>
          <p className="font-medium text-ink-900">{title}</p>
          {message && <p className="mt-1 text-sm leading-relaxed text-ink-600">{message}</p>}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}
