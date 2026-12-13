import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Name is required.');
      return;
    }
    if (!email.trim()) {
      setError('Email is required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register account');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md border border-zinc-200 bg-white p-6 sm:p-8">
      <div className="mb-5 flex items-center gap-3 border-b border-zinc-200 pb-4">
        <img
          src="/tickii.png"
          alt="TICKII logo"
          className="h-9 w-9 rounded-lg object-cover ring-1 ring-zinc-900/10"
        />
        <div>
          <h1 className="text-xl font-medium uppercase tracking-[0.04em] text-zinc-950">
            Create Account
          </h1>
          <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-400">
            TICKII BOX OFFICE
          </p>
        </div>
      </div>

      <p className="text-sm text-zinc-600">
        Register as a member to reserve and manage your event tickets.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="register-name" className="block text-xs font-medium uppercase tracking-wider text-zinc-600">
            Full Name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="mt-1.5 w-full border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm text-zinc-950 transition focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="register-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-600">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="mt-1.5 w-full border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm text-zinc-950 transition focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="register-password" className="block text-xs font-medium uppercase tracking-wider text-zinc-600">
            Password (min 8 characters)
          </label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1.5 w-full border border-zinc-200 bg-zinc-50/70 px-3.5 py-2.5 text-sm text-zinc-950 transition focus:border-zinc-950 focus:bg-white focus:outline-none"
          />
        </div>

        {error && (
          <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full border border-zinc-950 bg-zinc-950 px-4 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-white transition hover:bg-zinc-800 disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-zinc-950 underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}
