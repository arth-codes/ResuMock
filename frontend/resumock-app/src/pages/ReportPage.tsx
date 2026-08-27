import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SidebarNav, MobileBottomNav } from '../components/SidebarNav';
import { AiCoach } from '../components/ChatWidget';
import { ErrorState } from '../components/ErrorState';
import { getSession, getReport, getCachedUser, addBookmark, getBookmarks, deleteBookmark, sendChatMessage } from '../lib/api';

// SVG score circle: radius=60, circumference=377
const CIRCUMFERENCE = 377;
function scoreDashOffset(score: number) { return CIRCUMFERENCE - (score / 100) * CIRCUMFERENCE; }

const BADGE_CLASSES = {
  dsa: 'bg-[#60a5fa]/15 text-[#60a5fa] border border-[#60a5fa]/30',
  project: 'bg-[#f472b6]/15 text-[#f472b6] border border-[#f472b6]/30',
  culture: 'bg-[#34d399]/15 text-[#34d399] border border-[#34d399]/30',
  'culture-fit': 'bg-[#34d399]/15 text-[#34d399] border border-[#34d399]/30',
};

const sidebarContent = (
  <div className="hidden lg:block p-3.5 rounded-2xl bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)]/50 text-xs space-y-2">
    <div className="flex items-center gap-1.5 text-[var(--color-primary)] font-bold uppercase tracking-wider text-[10px]">
      <span className="material-symbols-outlined text-sm">assessment</span>
      <span>Report Saved</span>
    </div>
    <p className="text-[var(--color-on-surface-variant)] text-[11px]">Permanently saved in History</p>
  </div>
);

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

export default function ReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [session, setSession] = useState<any>(null);
  const [report, setReport] = useState<any>(null);

  const sessionUser = getCachedUser();
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!sessionId) {
      setError(true);
      setLoading(false);
      return;
    }

    Promise.all([
      getSession(sessionId),
      getReport(sessionId),
      getBookmarks().catch(() => ({ bookmarks: [] })),
    ])
      .then(([sessionData, reportData, bmData]) => {
        setSession(sessionData.session);
        setReport(reportData);
        // bmData may be an array directly or { bookmarks: [] }
        const bms: any[] = Array.isArray(bmData) ? bmData : (bmData?.bookmarks ?? []);
        setBookmarkedIds(new Set(bms.map((b: any) =>
          typeof b.questionId === 'object' ? b.questionId._id : b.questionId
        )));
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [sessionId]);

  async function handleBookmark(questionId: string) {
    if (bookmarkedIds.has(questionId)) {
      // Find the bookmark id — re-fetch bookmarks to locate it
      try {
        const bms: any[] = await getBookmarks().then(d => Array.isArray(d) ? d : []);
        const bm = bms.find((b: any) => {
          const qid = typeof b.questionId === 'object' ? b.questionId._id : b.questionId;
          return qid === questionId;
        });
        if (bm) await deleteBookmark(bm._id);
        setBookmarkedIds(prev => { const s = new Set(prev); s.delete(questionId); return s; });
      } catch { /* silently ignore */ }
    } else {
      try {
        await addBookmark(questionId);
        setBookmarkedIds(prev => new Set(prev).add(questionId));
      } catch { /* silently ignore */ }
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen bg-[var(--color-surface)]">
        <SidebarNav />
        <main className="md:ml-16 lg:ml-56 flex-1 flex items-center justify-center">
          <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] animate-spin" />
        </main>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="flex min-h-screen bg-[var(--color-surface)]">
        <SidebarNav />
        <main className="md:ml-16 lg:ml-56 flex-1 flex items-center justify-center p-8">
          <ErrorState type="network" customAction={{ label: 'Return to Dashboard', icon: 'home', to: '/dashboard' }} />
        </main>
      </div>
    );
  }

  const sessionLabel = session ? `${session.role} (${session.targetCompany} Tier)` : 'Practice Session';
  const hasPasteFlags = report.integrityFlags?.some((f: any) => f.type === 'paste') || false;

  const mockChatInitial = [
    {
      role: 'ai' as const,
      content: `Hi ${sessionUser?.name || 'there'}! I've reviewed your score of ${report.overallScore}/100 for the ${session?.role} interview. What specific questions or feedback points would you like to deep dive into?`,
    },
  ];

  async function handleChatSend(message: string): Promise<string> {
    const qId = report?.perQuestionBreakdown?.[0]?.questionId || '';
    const data = await sendChatMessage(sessionId!, qId, message);
    return data.reply ?? data.message ?? 'No response from AI.';
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-surface)]">
      <SidebarNav sidebarContent={sidebarContent} />

      <main className="md:ml-16 lg:ml-56 flex-1 flex flex-col min-w-0 pb-16 md:pb-6">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-outline-variant)]/40 px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs">
            <Link to="/history" className="text-[var(--color-on-surface-variant)] hover:text-[var(--color-primary)]">History</Link>
            <span className="text-[var(--color-outline-variant)]">/</span>
            <span className="font-bold text-[var(--color-on-surface)]">{sessionLabel}</span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="px-3.5 py-1.5 bg-[var(--color-surface-high)] text-[var(--on-surface-variant)] hover:text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] text-xs font-bold rounded-full transition-all flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-sm">arrow_back</span>
              Dashboard
            </Link>
            <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
              <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{sessionUser?.name?.[0]?.toUpperCase() ?? '?'}</div>
              <span className="hidden md:inline">{sessionUser?.name ?? ''}</span>
            </Link>
          </div>
        </header>

        <div className="p-5 lg:p-6 max-w-6xl mx-auto w-full space-y-6">
          {/* Score Banner */}
          <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-3xl p-6 flex flex-col md:flex-row items-center gap-6 shadow-xl">
            {/* Radial score meter */}
            <div className="relative flex items-center justify-center w-36 h-36 shrink-0">
              <svg className="w-full h-full -rotate-90">
                <circle cx="72" cy="72" fill="transparent" r="60" stroke="var(--color-surface-high)" strokeWidth="10" />
                <circle
                  cx="72" cy="72" fill="transparent" r="60"
                  stroke="var(--color-primary)"
                  strokeDasharray={CIRCUMFERENCE}
                  strokeDashoffset={scoreDashOffset(report.overallScore)}
                  strokeLinecap="round" strokeWidth="10"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-4xl font-extrabold text-[var(--color-on-surface)]">{report.overallScore}</span>
                <span className="text-[9px] text-[var(--color-on-surface-variant)] font-bold uppercase tracking-widest">Score / 100</span>
              </div>
            </div>

            <div className="flex-1 space-y-3 text-center md:text-left">
              <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                <span className="px-2.5 py-0.5 bg-[var(--color-primary)]/15 text-[var(--color-primary)] text-[10px] font-bold rounded-full uppercase border border-[var(--color-primary)]/30">{session?.role || 'Developer'}</span>
                <span className="px-2.5 py-0.5 bg-[var(--color-secondary)]/20 text-[var(--color-secondary-light)] text-[10px] font-bold rounded-full uppercase border border-[var(--color-secondary)]/30">{session?.targetCompany} • {session?.difficulty || 'Medium'} Tier</span>
                {hasPasteFlags ? (
                  <span className="px-2.5 py-0.5 bg-rose-500/15 text-rose-400 text-[10px] font-bold rounded-full border border-rose-500/30 flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">warning</span>
                    Copy-Paste Flagged
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 bg-emerald-500/15 text-emerald-400 text-[10px] font-bold rounded-full border border-emerald-500/30 flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">verified</span>
                    Clean Integrity Log
                  </span>
                )}
              </div>
              <h1 className="text-2xl md:text-3xl font-extrabold text-[var(--color-on-surface)]">
                Performance Rating: <span className="text-[var(--color-primary)]">{report.performanceRating}</span>
              </h1>
              <p className="text-xs text-[var(--color-on-surface-variant)] leading-relaxed max-w-2xl">{report.summaryText}</p>
            </div>
          </section>

          {/* SWOT 2x2 */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-[var(--color-surface-container)] border border-emerald-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-emerald-400">
                <span className="material-symbols-outlined">trending_up</span>
                <h3 className="text-sm font-bold uppercase tracking-wider">Strengths</h3>
              </div>
              <ul className="space-y-2 text-xs text-[var(--color-on-surface)]">
                {(report.swotSummary?.strengths || []).map((s: string, i: number) => (
                  <li key={i} className="flex items-start gap-2"><span className="text-emerald-400 font-bold">✓</span>{s}</li>
                ))}
              </ul>
            </div>

            <div className="bg-[var(--color-surface-container)] border border-amber-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-amber-400">
                <span className="material-symbols-outlined">report</span>
                <h3 className="text-sm font-bold uppercase tracking-wider">Weaknesses</h3>
              </div>
              <ul className="space-y-2 text-xs text-[var(--color-on-surface)]">
                {(report.swotSummary?.weaknesses || []).map((w: string, i: number) => (
                  <li key={i} className="flex items-start gap-2"><span className="text-amber-400 font-bold">!</span>{w}</li>
                ))}
              </ul>
            </div>

            <div className="bg-[var(--color-surface-container)] border border-[var(--color-secondary)]/30 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-[var(--color-secondary-light)]">
                <span className="material-symbols-outlined">lightbulb</span>
                <h3 className="text-sm font-bold uppercase tracking-wider">Opportunities</h3>
              </div>
              <ul className="space-y-2 text-xs text-[var(--color-on-surface)]">
                {(report.swotSummary?.opportunities || []).map((o: string, i: number) => (
                  <li key={i} className="flex items-start gap-2"><span className="text-[var(--color-secondary-light)] font-bold">→</span>{o}</li>
                ))}
              </ul>
            </div>

            <div className="bg-[var(--color-surface-container)] border border-rose-500/30 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2.5 text-rose-400">
                <span className="material-symbols-outlined">warning</span>
                <h3 className="text-sm font-bold uppercase tracking-wider">Critical Risks</h3>
              </div>
              <ul className="space-y-2 text-xs text-[var(--color-on-surface)]">
                {(report.swotSummary?.threats || []).map((t: string, i: number) => (
                  <li key={i} className="flex items-start gap-2"><span className="text-rose-400 font-bold">✕</span>{t}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* Per-question breakdown */}
          <section className="space-y-4">
            <h2 className="text-lg font-bold text-[var(--color-on-surface)]">Detailed Phase Breakdown</h2>
            <div className="space-y-3">
              {(report.perQuestionBreakdown || []).map((q: any, idx: number) => (
                <div key={q.questionId} className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--color-outline-variant)]/40 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${BADGE_CLASSES[(q.badgeVariant || q.phase) as keyof typeof BADGE_CLASSES]}`}>
                        {q.phase === 'dsa' ? 'DSA' : q.phase === 'project' ? 'System Design' : 'Behavioral'} • Q{idx + 1}
                      </span>
                      <h3 className="text-xs font-bold text-[var(--color-on-surface)]">{q.questionTitle}</h3>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      <span className={`font-bold px-2 py-0.5 rounded-full border ${q.score >= 90 ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30' : 'text-[var(--color-primary)] bg-[var(--color-primary)]/10 border-[var(--color-primary)]/30'}`}>
                        {q.score}/100{q.testCasesPassed ? ` • ${q.testCasesPassed} Testcases Passed` : ''}
                      </span>
                      <span className="text-[var(--color-on-surface-variant)]">
                        Time: {Math.floor((q.timeSpentSeconds || 0) / 60)}m {(q.timeSpentSeconds || 0) % 60}s
                      </span>
                      <button
                        onClick={() => handleBookmark(q.questionId)}
                        title={bookmarkedIds.has(q.questionId) ? 'Remove bookmark' : 'Bookmark this question'}
                        className={`p-1 rounded-full transition-colors ${
                          bookmarkedIds.has(q.questionId)
                            ? 'text-[var(--color-primary)] hover:text-[var(--color-on-surface-variant)]'
                            : 'text-[var(--color-on-surface-variant)] hover:text-[var(--color-primary)]'
                        }`}
                      >
                        <span className="material-symbols-outlined text-base">
                          {bookmarkedIds.has(q.questionId) ? 'bookmark' : 'bookmark_border'}
                        </span>
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--color-on-surface-variant)]">
                    <strong>AI Feedback:</strong> {q.feedback}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[var(--color-outline-variant)]/40">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-6 py-2.5 text-xs bg-[var(--color-surface-high)] text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] hover:bg-[var(--color-surface-highest)]"
            >
              ← Return to Dashboard
            </Link>
            <Link
              to="/test-setup"
              className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-6 py-2.5 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]"
            >
              Retake Practice Interview
            </Link>
          </div>
        </div>

        <AppFooter />
      </main>

      {/* AI Coach floating drawer — desktop right-side panel, mobile overlay */}
      <AiCoach
        initialMessages={mockChatInitial}
        title="Ask AI Coach About This Report"
        placeholder="Ask a follow-up question about your report..."
        titleIcon="smart_toy"
        onSend={handleChatSend}
      />

      <MobileBottomNav />
    </div>
  );
}
