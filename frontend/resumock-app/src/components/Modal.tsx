import { useEffect, type ReactNode } from 'react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
}

export function Modal({ open, onClose, children, title }: ModalProps) {
  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-6 max-w-md w-full shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

// ── Delete Account Modal variant ──────────────────────────────────────────────
interface DeleteAccountModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
}

export function DeleteAccountModal({ open, onClose, onConfirm, loading }: DeleteAccountModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Delete Account Confirmation">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-red-400">
          <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">delete_forever</span>
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--color-on-surface)]">Delete Account Confirmation</h3>
            <span className="text-[11px] text-red-400">This action cannot be undone.</span>
          </div>
        </div>

        <p className="text-xs text-[var(--color-on-surface-variant)] leading-relaxed">
          Are you sure you want to permanently delete your ResuMock account? All of your uploaded
          resumes, generated practice sessions, and score reports will be permanently purged.
        </p>

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-4 py-2 text-xs bg-[var(--color-surface-high)] text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-highest)]"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-4 py-2 text-xs bg-[var(--color-error-container)] text-[var(--color-error)] border border-[var(--color-error)]/30 hover:bg-[#b31b25] hover:text-white disabled:opacity-60"
          >
            {loading ? 'Deleting…' : 'Confirm Permanent Delete'}
          </button>
        </div>
      </div>
    </Modal>
  );
}

// ── Delete Resume Modal variant ───────────────────────────────────────────────
interface DeleteResumeModalProps {
  open: boolean;
  fileName: string;
  onClose: () => void;
  onConfirm: () => void;
  loading?: boolean;
}

export function DeleteResumeModal({ open, fileName, onClose, onConfirm, loading }: DeleteResumeModalProps) {
  return (
    <Modal open={open} onClose={onClose} title="Delete Resume Confirmation">
      <div className="space-y-4">
        <div className="flex items-center gap-3 text-red-400">
          <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-2xl">delete_forever</span>
          </div>
          <div>
            <h3 className="text-base font-bold text-[var(--color-on-surface)]">Delete Resume</h3>
            <span className="text-[11px] text-red-400">This action cannot be undone.</span>
          </div>
        </div>

        <p className="text-xs text-[var(--color-on-surface-variant)] leading-relaxed">
          Are you sure you want to permanently delete <strong className="text-[var(--color-on-surface)]">"{fileName}"</strong>? This will also remove it from Cloudinary storage.
        </p>

        <div className="flex justify-end gap-3 pt-2">
          <button
            onClick={onClose}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-4 py-2 text-xs bg-[var(--color-surface-high)] text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-highest)]"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-4 py-2 text-xs bg-[var(--color-error-container)] text-[var(--color-error)] border border-[var(--color-error)]/30 hover:bg-[#b31b25] hover:text-white disabled:opacity-60"
          >
            {loading ? 'Deleting…' : 'Delete Resume'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
