import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { PasswordInput } from '../components/PasswordInput';
import { resetPassword } from '../lib/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!token) {
      setError('Invalid or missing reset token.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetPassword(token, password);
      setSuccess(res.message || 'Password reset successfully!');
      setTimeout(() => {
        navigate('/');
      }, 3000);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. Link may have expired.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-[var(--color-surface)] text-[var(--color-on-surface)] min-h-screen flex items-center justify-center relative overflow-hidden px-4">
      {/* Background Gradient */}
      <div className="absolute inset-0 bg-gradient-to-tr from-[var(--color-surface)] via-[var(--color-dark-section)] to-[var(--color-surface-container)] z-0" />
      
      <div className="relative z-10 w-full max-w-md bg-[var(--color-surface-high)]/90 border border-[var(--color-outline-variant)] rounded-3xl p-8 shadow-2xl backdrop-blur-xl">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-extrabold text-xl mx-auto mb-3">R</div>
          <h2 className="text-2xl font-bold tracking-tight text-[var(--color-on-surface)]">Set New Password</h2>
          <p className="text-xs text-[var(--color-on-surface-variant)] mt-1.5">Enter and confirm your new secure password.</p>
        </div>

        {!token ? (
          <div className="space-y-4">
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs font-semibold text-center">
              No reset token provided. Please request a new password reset link.
            </div>
            <Link
              to="/"
              className="w-full inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer py-3 text-xs bg-[var(--color-surface-high)] text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-highest)]"
            >
              Back to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">New Password</label>
              <PasswordInput
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                inputClassName="px-4 py-3 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-[var(--color-on-surface)] text-sm focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] outline-none transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">Confirm Password</label>
              <PasswordInput
                required
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                inputClassName="px-4 py-3 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-[var(--color-on-surface)] text-sm focus:border-[var(--color-primary)] focus:ring-1 focus:ring-[var(--color-primary)] outline-none transition-colors"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs font-semibold">
                {error}
              </div>
            )}

            {success && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl text-xs font-semibold">
                {success} Redirecting to login...
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !!success}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 py-3.5 text-sm bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-50"
            >
              {loading ? 'Updating…' : 'Reset Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
