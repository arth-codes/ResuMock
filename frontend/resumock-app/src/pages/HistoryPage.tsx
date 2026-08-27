import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SidebarNav, MobileBottomNav } from '../components/SidebarNav';
import { ErrorState } from '../components/ErrorState';
import { getHistory, getCachedUser } from '../lib/api';

function AppFooter() {
  return (
    <footer className="mt-auto border-t border-[var(--color-outline-variant)]/40 bg-[var(--color-surface-lowest)] px-5 py-4 text-xs text-[var(--color-on-surface-variant)]">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3">
        <div>© 2026 ResuMock. AI Interview Practice Platform.</div>
        <div className="flex gap-5">
          <a href="#" className="hover:text-[var(--color-primary)]">Privacy</a>
          <a href="#" className="hover:text-[var(--color-primary)]">Terms</a>
          <Link to="/settings" className="hover:text-[var(--color-primary)]">Settings</Link>
        </div>
      </div>
    </footer>
  );
}

type LoadState = 'loading' | 'loaded' | 'error';

function useFetchSessions() {
  const [state, setState] = useState<LoadState>('loading');
  const [sessions, setSessions] = useState<any[]>([]);

  function load() {
    setState('loading');
    getHistory()
      .then(data => { setSessions(data); setState('loaded'); })
      .catch(() => setState('error'));
  }

  useEffect(() => { load(); }, []);

  return { state, sessions, retry: load };
}

export default function HistoryPage() {
  const [searchParams] = useSearchParams();
  const isDevPreview = searchParams.get('devPreview') === 'true';
  const [devState, setDevState] = useState<'populated' | 'empty' | 'error'>('populated');
  const sessionUser = getCachedUser();

  const { state: loadState, sessions, retry } = useFetchSessions();

  // Determine which state to render
  const effectiveState: 'loading' | 'populated' | 'empty' | 'error' = (() => {
    // Dev preview overrides (only visible with ?devPreview=true)
    if (isDevPreview) {
      if (devState === 'empty') return 'empty';
      if (devState === 'error') return 'error';
    }
    // Automatic state-driven rendering
    if (loadState === 'loading') return 'loading';
    if (loadState === 'error') return 'error';
    if (sessions.length === 0) return 'empty';
    return 'populated';
  })();

  return (
    <div className="flex min-h-screen bg-[var(--color-surface)] text-[var(--color-on-surface)]">
      {/* Fix #6: No sidebarContent (Quick Prep card removed from History page) */}
      <SidebarNav />

      <main className="md:ml-16 lg:ml-56 flex-1 flex flex-col min-w-0 pb-16 md:pb-6">
        {/* Top Header — with uniform user profile badge (Fix #8) */}
        <header className="sticky top-0 z-30 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-outline-variant)]/40 px-5 py-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">Candidate Portal</span>
            <h1 className="text-lg md:text-xl font-bold text-[var(--color-on-surface)] tracking-tight">Interview History</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/test-setup" className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold text-xs rounded-full hover:scale-105 transition-all">
              <span className="material-symbols-outlined text-sm">add</span>
              New Session
            </Link>
            <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
              <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{sessionUser?.name?.[0]?.toUpperCase() ?? '?'}</div>
              <span className="hidden md:inline">{sessionUser?.name ?? ''}</span>
            </Link>
          </div>
        </header>

        {/* Main History Workspace */}
        <div className="p-5 lg:p-6 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-on-surface)]">Past Practice Sessions</h2>
              <p className="text-xs text-[var(--color-on-surface-variant)]">Review full report analytics, SWOT breakdowns, and chatbot history for every past interview.</p>
            </div>

            {/* Dev-only preview toggles — only visible at ?devPreview=true */}
            {isDevPreview && (
              <div className="flex items-center gap-1.5 p-1 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl text-xs">
                <span className="px-2 py-1 text-[10px] font-bold text-amber-400 uppercase">Dev</span>
                <button
                  onClick={() => setDevState('populated')}
                  className={`px-3 py-1.5 rounded-lg font-bold transition-all ${devState === 'populated' ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]' : 'text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'}`}
                >
                  Populated
                </button>
                <button
                  onClick={() => setDevState('empty')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${devState === 'empty' ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]' : 'text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'}`}
                >
                  Empty
                </button>
                <button
                  onClick={() => setDevState('error')}
                  className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${devState === 'error' ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]' : 'text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'}`}
                >
                  Error
                </button>
              </div>
            )}
          </div>

          {/* Loading skeleton */}
          {effectiveState === 'loading' && (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-16 bg-[var(--color-surface-container)] rounded-2xl animate-pulse" />
              ))}
            </div>
          )}

          {/* Populated Table */}
          {effectiveState === 'populated' && (
            <div className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl overflow-hidden shadow-xl">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--color-surface-high)] border-b border-[var(--color-outline-variant)] text-[10px] uppercase font-semibold text-[var(--color-on-surface-variant)]">
                    <tr>
                      <th className="px-5 py-3.5">Session Date</th>
                      <th className="px-5 py-3.5">Target Role &amp; Company</th>
                      <th className="px-5 py-3.5 text-center">Score</th>
                      <th className="px-5 py-3.5 text-center">Status</th>
                      <th className="px-5 py-3.5 text-right">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--color-outline-variant)]/40">
                    {sessions.map((session, idx) => (
                      <tr key={session.sessionId} className="hover:bg-[var(--color-surface-high)]/50 transition-colors">
                        <td className="px-5 py-4">
                          <span className="font-bold text-[var(--color-on-surface)] block">
                            {new Date(session.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                          <span className="text-[11px] text-[var(--color-on-surface-variant)]">
                            {new Date(session.date).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${idx === 0 ? 'bg-[var(--color-primary)]/10 text-[var(--color-primary)]' : 'bg-[var(--color-secondary)]/20 text-[var(--color-secondary-light)]'}`}>
                              <span className="material-symbols-outlined text-base">{idx === 0 ? 'code' : idx === 1 ? 'dns' : 'web'}</span>
                            </div>
                            <div>
                              <span className="font-bold text-[var(--color-on-surface)] block">{session.role}</span>
                              <span className="text-[11px] text-[var(--color-on-surface-variant)]">{session.targetCompany} Tier • {session.difficulty}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-center">
                          {session.overallScore != null ? (
                            <span className="px-2.5 py-0.5 bg-[var(--color-primary)]/20 text-[var(--color-primary)] rounded-full text-[11px] font-bold border border-[var(--color-primary)]/30">
                              {session.overallScore}%
                            </span>
                          ) : (
                            <span className="text-[var(--color-on-surface-variant)] text-[11px]">—</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            session.status === 'completed'
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-amber-500/15 text-amber-400'
                          }`}>
                            {session.status === 'completed' ? 'Completed' : 'In Progress'}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          {session.status === 'completed' ? (
                            <Link
                              to={`/report/${session.sessionId}`}
                              className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-3 py-1 text-[11px] bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]"
                            >
                              View Report →
                            </Link>
                          ) : (
                            <span className="text-[var(--color-on-surface-variant)] text-[11px]">Pending</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Auto-rendered Empty History State */}
          {effectiveState === 'empty' && (
            <ErrorState type="empty-history" />
          )}

          {/* Auto-rendered Network Error State */}
          {effectiveState === 'error' && (
            <div className="space-y-4">
              <ErrorState
                type="network"
                customAction={{
                  label: 'Return to Dashboard',
                  icon: 'home',
                  onClick: () => { window.location.href = '/dashboard'; },
                }}
              />
              <div className="text-center">
                <button
                  onClick={retry}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] rounded-full transition-colors"
                >
                  <span className="material-symbols-outlined text-sm">refresh</span>
                  Retry
                </button>
              </div>
            </div>
          )}
        </div>

        <AppFooter />
      </main>

      <MobileBottomNav />
    </div>
  );
}
