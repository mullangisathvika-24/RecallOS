import { useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import Logo from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';

type Mode = 'signin' | 'signup';

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Enter your email and password.');
      return;
    }
    setError(null);
    setNotice(null);
    setSubmitting(true);

    if (mode === 'signin') {
      const failure = await signIn(cleanEmail, password);
      if (failure) setError(failure);
    } else {
      const result = await signUp(cleanEmail, password);
      if (result.error) {
        setError(result.error);
      } else if (!result.hasSession) {
        setNotice('Your account is ready. Sign in with your email and password.');
        setMode('signin');
        setPassword('');
      }
    }
    setSubmitting(false);
  }

  const isSignIn = mode === 'signin';

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-brand-800 p-12 text-paper lg:flex">
        <Logo variant="light" />
        <div className="max-w-md space-y-6">
          <p className="font-display text-4xl leading-tight">
            Keep what you learn, decide and build, and find it again when it matters.
          </p>
          <p className="text-sm leading-relaxed text-brand-100">
            Only you can see your memories. Answers in recall are drawn from your own saved entries and point back to them.
          </p>
        </div>
        <p className="text-xs text-brand-200">Your memories are private to your account.</p>
      </aside>

      <main className="flex items-center justify-center px-6 py-16 sm:px-10">
        <div className="animate-fade-up w-full max-w-sm space-y-8">
          <div className="space-y-3 lg:hidden">
            <Logo />
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl text-ink-950">{isSignIn ? 'Sign in' : 'Create your account'}</h1>
            <p className="text-sm text-ink-600">
              {isSignIn ? 'Welcome back. Enter your details to open your memories.' : 'Use an email address and a password of at least 6 characters.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="space-y-2">
              <label htmlFor="auth-email" className="text-sm font-medium text-ink-800">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field"
                required
              />
            </div>
            <div className="space-y-2">
              <label htmlFor="auth-password" className="text-sm font-medium text-ink-800">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                autoComplete={isSignIn ? 'current-password' : 'new-password'}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="field"
                required
              />
            </div>

            {notice && (
              <p role="status" className="border-l-2 border-success-500 pl-3 text-sm text-success-700">
                {notice}
              </p>
            )}
            {error && (
              <p role="alert" className="border-l-2 border-danger-500 pl-3 text-sm text-danger-700">
                {error}
              </p>
            )}

            <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? 'Please wait...' : isSignIn ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="text-sm text-ink-600">
            {isSignIn ? 'New to RecallOS?' : 'Already have an account?'}{' '}
            <button
              type="button"
              onClick={() => switchMode(isSignIn ? 'signup' : 'signin')}
              className="font-medium text-brand-700 underline-offset-4 hover:underline"
            >
              {isSignIn ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </div>
      </main>
    </div>
  );
}
