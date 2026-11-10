import type { ReactNode } from 'react';
import { BookOpen, LayoutGrid, LogOut, MessageSquare, Plus } from 'lucide-react';
import Logo from '@/components/Logo';
import { navigate, type Route } from '@/hooks/useRoute';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';

interface AppShellProps {
  route: Route;
  children: ReactNode;
}

const NAV_ITEMS = [
  { label: 'Overview', path: '/', icon: LayoutGrid, active: ['dashboard'] },
  { label: 'Library', path: '/library', icon: BookOpen, active: ['library', 'memory'] },
  { label: 'Recall', path: '/recall', icon: MessageSquare, active: ['recall'] },
] as const;

export default function AppShell({ route, children }: AppShellProps) {
  const { session, signOut } = useAuth();
  const { notify } = useToast();
  const isActive = (active: readonly string[]) => active.includes(route.name);

  async function handleSignOut() {
    const failure = await signOut();
    if (failure) notify(failure);
  }

  return (
    <div className="min-h-screen lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-ink-200 bg-paper px-5 py-7 lg:flex">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mb-10 w-fit rounded-md text-left"
          aria-label="RecallOS overview"
        >
          <Logo />
        </button>

        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.active);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                aria-current={active ? 'page' : undefined}
                className={`group flex items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm transition-colors ${
                  active
                    ? 'bg-white font-medium text-ink-950 shadow-[inset_2px_0_0_0] shadow-brand-600'
                    : 'text-ink-600 hover:bg-white/60 hover:text-ink-900'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-auto space-y-4">
          <button type="button" onClick={() => navigate('/new')} className="btn-primary w-full">
            <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            New memory
          </button>
          <div className="flex items-center justify-between gap-3 border-t border-ink-200 pt-4">
            <p className="min-w-0 truncate text-xs text-ink-500" title={session?.user.email}>
              {session?.user.email}
            </p>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-ink-600 hover:text-ink-950"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-ink-200 bg-paper/95 px-5 py-4 backdrop-blur lg:hidden">
          <button type="button" onClick={() => navigate('/')} className="rounded-md" aria-label="RecallOS overview">
            <Logo />
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/new')}
              className="btn-primary px-3 py-2"
              aria-label="New memory"
            >
              <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span className="hidden sm:inline">New memory</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-md p-2 text-ink-600 hover:bg-white hover:text-ink-950"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="animate-fade-up flex-1 px-5 pb-28 pt-8 sm:px-8 lg:px-12 lg:pb-16 lg:pt-12">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>

        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 border-t border-ink-200 bg-paper/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.active);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => navigate(item.path)}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center gap-1 rounded-md py-1.5 text-[0.7rem] transition-colors ${
                  active ? 'font-medium text-brand-700' : 'text-ink-500'
                }`}
              >
                <Icon className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
