import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarNav, MobileBottomNav } from '../components/SidebarNav';
import { DeleteAccountModal } from '../components/Modal';
import { PasswordInput } from '../components/PasswordInput';
import { logout, updateAccount, changePassword, deleteAccount, getCachedUser } from '../lib/api';

function AppFooter({ onLogout }: { onLogout: () => void }) {
  return (
    <footer className="mt-auto border-t border-[var(--color-outline-variant)]/40 bg-[var(--color-surface-lowest)] px-5 py-4 text-xs text-[var(--color-on-surface-variant)]">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        <div>© 2026 ResuMock. AI Interview Practice Platform.</div>
        <div className="flex gap-5">
          <a href="#" className="hover:text-[var(--color-primary)]">Privacy</a>
          <a href="#" className="hover:text-[var(--color-primary)]">Terms</a>
          <button onClick={onLogout} className="hover:text-[var(--color-primary)] cursor-pointer">Log Out</button>
        </div>
      </div>
    </footer>
  );
}

// Fix #6: No Quick Prep sidebarContent for Settings page
// Fix #7: No profile card at top of page (form already shows user details)

export default function SettingsPage() {
  const sessionUser = getCachedUser();
  const [name, setName] = useState(sessionUser?.name ?? '');
  const [email, setEmail] = useState(sessionUser?.email ?? '');
  const [role, setRole] = useState(sessionUser?.role ?? '');
  const [bio, setBio] = useState(sessionUser?.bio ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const navigate = useNavigate();

  async function handleLogout() {
    try { await logout(); } catch { /* session may already be gone */ }
    navigate('/');
  }

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveSuccess, setSaveSuccess] = useState('');

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaveSuccess('');
    try {
      await updateAccount({ name, email, role, bio });
      setSaveSuccess('Profile updated successfully!');
    } catch (err: any) {
      setSaveError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  }

  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');

  async function handleUpdatePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwSaving(true);
    setPwError('');
    setPwSuccess('');
    try {
      await changePassword(currentPassword, newPassword);
      setPwSuccess('Password updated successfully!');
      setNewPassword('');
      setCurrentPassword('');
    } catch (err: any) {
      setPwError(err.message || 'Failed to update password.');
    } finally {
      setPwSaving(false);
    }
  }

  const [deleting, setDeleting] = useState(false);

  async function handleDeleteConfirm() {
    setDeleting(true);
    try {
      await deleteAccount();
    } catch { /* account may already be gone */ }
    setShowDeleteModal(false);
    navigate('/');
  }

  const inputCls = 'w-full px-3.5 py-2.5 bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] rounded-xl text-xs text-[var(--color-on-surface)] outline-none focus:border-[var(--color-primary)]';

  return (
    <div className="flex min-h-screen bg-[var(--color-surface)] text-[var(--color-on-surface)]">
      {/* Fix #6: SidebarNav with no Quick Prep sidebar content */}
      <SidebarNav />

      <main className="md:ml-16 lg:ml-56 flex-1 flex flex-col min-w-0 pb-16 md:pb-6">
        {/* Fix #8: Uniform top header with user avatar badge */}
        <header className="sticky top-0 z-30 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-outline-variant)]/40 px-5 py-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">Account Settings</span>
            <h1 className="text-lg md:text-xl font-bold text-[var(--color-on-surface)] tracking-tight">Preferences &amp; Security</h1>
          </div>
          <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
            <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{sessionUser?.name?.[0]?.toUpperCase() ?? '?'}</div>
            <span className="hidden md:inline">{sessionUser?.name ?? ''}</span>
          </Link>
        </header>

        <div className="p-5 lg:p-6 max-w-3xl mx-auto w-full space-y-6">
          {/* Profile Details Section — Fix #7: No redundant profile card above this */}
          <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-outline-variant)]/40 pb-3">
              <div className="flex items-center gap-2 text-[var(--color-on-surface)]">
                <span className="material-symbols-outlined text-[var(--color-primary)]">person</span>
                <h2 className="text-sm font-bold">Profile Details</h2>
              </div>
              <span className="text-[10px] text-[var(--color-on-surface-variant)]">Personal Information</span>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1">Full Name</label>
                  <input
                    type="text" value={name} onChange={e => setName(e.target.value)}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1">Email Address</label>
                  <input
                    type="email" value={email} onChange={e => setEmail(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1">Target Professional Role</label>
                <select
                  value={role} onChange={e => setRole(e.target.value)}
                  className={inputCls}
                >
                  <option>Full-Stack Developer</option>
                  <option>Frontend Developer</option>
                  <option>Backend Engineer</option>
                  <option>Data Scientist</option>
                  <option>DevOps Engineer</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1">Professional Summary / Bio</label>
                <textarea
                  rows={3} value={bio} onChange={e => setBio(e.target.value)}
                  className={`${inputCls} resize-none`}
                />
              </div>

              <div className="flex justify-end items-center gap-3 pt-2">
                {saveError && <span className="text-xs text-rose-400">{saveError}</span>}
                {saveSuccess && <span className="text-xs text-emerald-400">{saveSuccess}</span>}
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-5 py-2 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Profile Changes'}
                </button>
              </div>
            </form>
          </section>

          {/* Security Section — Fix #9: Password visibility toggles */}
          <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--color-outline-variant)]/40 pb-3">
              <div className="flex items-center gap-2 text-[var(--color-on-surface)]">
                <span className="material-symbols-outlined text-[var(--color-secondary)]">lock</span>
                <h2 className="text-sm font-bold">Password &amp; Authentication</h2>
              </div>
              <span className="text-[10px] text-[var(--color-on-surface-variant)]">Security Preferences</span>
            </div>

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <PasswordInput
                  label="Current Password"
                  value={currentPassword}
                  onChange={e => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  inputClassName={inputCls}
                />
                <PasswordInput
                  label="New Password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Enter new password"
                  inputClassName={inputCls}
                />
              </div>

              <div className="flex justify-end items-center gap-3 pt-2">
                {pwError && <span className="text-xs text-rose-400">{pwError}</span>}
                {pwSuccess && <span className="text-xs text-emerald-400">{pwSuccess}</span>}
                <button
                  type="submit"
                  disabled={pwSaving}
                  className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-5 py-2 text-xs bg-[var(--color-surface-high)] text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-highest)] disabled:opacity-60"
                >
                  {pwSaving ? 'Updating…' : 'Update Password'}
                </button>
              </div>
            </form>
          </section>

          {/* Danger Zone */}
          <section className="bg-[var(--color-surface-container)] border border-red-500/40 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-red-500/20 pb-3">
              <div className="flex items-center gap-2 text-red-400">
                <span className="material-symbols-outlined">warning</span>
                <h2 className="text-sm font-bold">Danger Zone</h2>
              </div>
              <span className="text-[10px] text-red-400/80">Irreversible Actions</span>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-xs font-bold text-[var(--color-on-surface)]">Delete Account &amp; Associated Data</h3>
                <p className="text-[11px] text-[var(--color-on-surface-variant)] mt-0.5">
                  Permanently purge your account, uploaded resumes, past interview sessions, and report analytics.
                </p>
              </div>
              <button
                onClick={() => setShowDeleteModal(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-5 py-2 text-xs bg-[var(--color-error-container)] text-[var(--color-error)] border border-[var(--color-error)]/30 hover:bg-[#b31b25] hover:text-white shrink-0"
              >
                Delete Account
              </button>
            </div>
          </section>
        </div>

        <AppFooter onLogout={handleLogout} />
      </main>

      <DeleteAccountModal
        open={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDeleteConfirm}
        loading={deleting}
      />
      <MobileBottomNav />
    </div>
  );
}
