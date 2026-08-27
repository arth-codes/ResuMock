import { Link } from 'react-router-dom';

// ── Error/Empty State types — maps every scenario in TRD.md Error Code Contract ──
export type ErrorStateType =
  | 'network'           // Connection lost / network error
  | 'ai-busy'           // AI rate limit / 429 / grading busy
  | 'empty-history'     // No sessions yet
  | 'empty-resumes'     // No resumes uploaded
  | 'not-found'         // 404 — page / session / report not found
  | 'report-failed'     // Report generation failed
  | 'upload-failed'     // Resume upload failed
  | 'judge0-error'      // Code execution error
  | 'session-expired'   // JWT expired / auth error
  | 'server-error';     // Unexpected server / network error on init

interface ErrorConfig {
  icon: string;
  iconClass: string;
  title: string;
  description: string;
  action?: {
    label: string;
    icon?: string;
    to?: string;
    onClick?: () => void;
  };
}

function getConfig(type: ErrorStateType, customAction?: ErrorConfig['action']): ErrorConfig {
  switch (type) {
    case 'network':
      return {
        icon: 'wifi_off',
        iconClass: 'bg-[var(--color-error)]/15 text-[var(--color-error)]',
        title: 'Connection Lost',
        description: "We couldn't connect to the ResuMock evaluation servers. Please check your internet connection and try again.",
        action: customAction ?? { label: 'Retry Connection', icon: 'refresh', onClick: () => window.location.reload() },
      };
    case 'ai-busy':
      return {
        icon: 'hourglass_empty',
        iconClass: 'bg-[var(--color-warning)]/15 text-[var(--color-warning)]',
        title: 'AI Evaluation Queued',
        description: 'Our AI grading nodes are currently experiencing high traffic volume. Your request is queued and will process shortly.',
        action: customAction ?? { label: 'Check Queue Status', icon: 'sync', onClick: () => window.location.reload() },
      };
    case 'empty-history':
      return {
        icon: 'history_toggle_off',
        iconClass: 'bg-[var(--color-secondary)]/15 text-[var(--color-secondary-light)]',
        title: 'No Mock Interviews Completed Yet',
        description: "You haven't completed any practice sessions. Select your target role and resume to start your first mock interview.",
        action: customAction ?? { label: 'Start Your First Mock Interview', icon: 'bolt', to: '/test-setup' },
      };
    case 'empty-resumes':
      return {
        icon: 'upload_file',
        iconClass: 'bg-[var(--color-secondary)]/15 text-[var(--color-secondary-light)]',
        title: 'No Resumes Uploaded',
        description: "Upload your first resume so our AI can generate personalized interview questions tailored to your experience.",
        action: customAction ?? { label: 'Upload Resume', icon: 'upload_file', to: '/resume-library' },
      };
    case 'not-found':
      return {
        icon: 'find_in_page',
        iconClass: 'bg-[var(--color-outline)]/15 text-[var(--color-outline)]',
        title: 'Page Not Found',
        description: "The screen or report session you're looking for doesn't exist or may have been deleted from your library.",
        action: customAction ?? { label: 'Return to Dashboard', icon: 'home', to: '/dashboard' },
      };
    case 'report-failed':
      return {
        icon: 'report_off',
        iconClass: 'bg-[var(--color-error)]/15 text-[var(--color-error)]',
        title: 'Report Generation Failed',
        description: 'We encountered an error while generating your interview report. Your answers have been saved — please retry.',
        action: customAction ?? { label: 'Retry Report', icon: 'refresh', onClick: () => window.location.reload() },
      };
    case 'upload-failed':
      return {
        icon: 'cloud_off',
        iconClass: 'bg-[var(--color-error)]/15 text-[var(--color-error)]',
        title: 'Upload Failed',
        description: 'Your resume could not be uploaded. Please ensure the file is under 5MB and is a valid PDF, DOC, or DOCX format.',
        action: customAction ?? { label: 'Try Again', icon: 'refresh', onClick: () => window.location.reload() },
      };
    case 'judge0-error':
      return {
        icon: 'code_off',
        iconClass: 'bg-[var(--color-warning)]/15 text-[var(--color-warning)]',
        title: 'Code Execution Unavailable',
        description: 'The Judge0 code execution service is temporarily unavailable. You can still submit your answer as text.',
        action: customAction,
      };
    case 'session-expired':
      return {
        icon: 'lock_clock',
        iconClass: 'bg-[var(--color-outline)]/15 text-[var(--color-outline)]',
        title: 'Session Expired',
        description: 'Your login session has expired. Please log in again to continue your interview practice.',
        action: customAction ?? { label: 'Log In Again', icon: 'login', to: '/' },
      };
    case 'server-error':
      return {
        icon: 'cloud_off',
        iconClass: 'bg-[var(--color-error)]/15 text-[var(--color-error)]',
        title: 'Something Went Wrong',
        description: 'We encountered an unexpected error connecting to ResuMock servers. Please refresh the page to try again.',
        action: customAction ?? { label: 'Refresh', icon: 'refresh', onClick: () => window.location.reload() },
      };
  }
}

interface ErrorStateProps {
  type: ErrorStateType;
  customAction?: ErrorConfig['action'];
  className?: string;
}

export function ErrorState({ type, customAction, className = '' }: ErrorStateProps) {
  const config = getConfig(type, customAction);

  return (
    <div
      className={`
        flex flex-col items-center justify-center text-center
        py-16 px-8
        bg-[var(--color-surface-container-high)]
        border border-dashed border-[var(--color-outline)]
        rounded-2xl max-w-xl mx-auto my-8
        ${className}
      `}
    >
      <div className={`w-[72px] h-[72px] rounded-full flex items-center justify-center mb-6 ${config.iconClass}`}>
        <span className="material-symbols-outlined text-4xl">{config.icon}</span>
      </div>
      <h3 className="text-xl font-bold text-[var(--color-on-surface)] mb-2">{config.title}</h3>
      <p className="text-sm text-[var(--color-on-surface-variant)] mb-8 max-w-md">{config.description}</p>

      {config.action && (
        config.action.to ? (
          <Link
            to={config.action.to}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-6 py-2.5 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]"
          >
            {config.action.icon && <span className="material-symbols-outlined text-sm">{config.action.icon}</span>}
            {config.action.label}
          </Link>
        ) : (
          <button
            onClick={config.action.onClick}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-6 py-2.5 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]"
          >
            {config.action.icon && <span className="material-symbols-outlined text-sm">{config.action.icon}</span>}
            {config.action.label}
          </button>
        )
      )}
    </div>
  );
}
