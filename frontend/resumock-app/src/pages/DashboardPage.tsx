import { Link } from 'react-router-dom';
import { SidebarNav, MobileBottomNav } from '../components/SidebarNav';
import { AiCoach } from '../components/ChatWidget';
import { getCachedUser, getBookmarks, getResumes, getHistory } from '../lib/api';
import { useState, useEffect, useMemo } from 'react';
import { toDateKey, dateKeyFromInput, todayKey } from '../lib/date';

const HEATMAP_LEVELS = [
  'bg-[#161b22] border border-[#434935]/30',
  'bg-[#0e4429]',
  'bg-[#006d32]',
  'bg-[#26a641]',
  'bg-[#39d353]',
];

function getHeatmapLevel(count: number): number {
  if (count === 0) return 0;
  if (count >= 5) return 4;
  if (count >= 4) return 3;
  if (count >= 3) return 2;
  return 1;
}

function ActivityHeatmap({ activityData }: { activityData: Record<string, number> }) {
  // # Derive the current year dynamically instead of hard-coding a fixed one so the
  // # heatmap always covers the year the user is actually practicing in.
  const now = new Date();
  const year = now.getFullYear();
  const todayK = todayKey();

  const cells = useMemo(() => {
    const result = [];
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const key = toDateKey(d);
      const count = activityData[key] || 0;
      // # YYYY-MM-DD keys compare lexicographically, so string comparison is a safe
      // # "is this a future calendar day" check with no per-render Date objects.
      const isFuture = key > todayK;
      const isToday = key === todayK;
      const levelIdx = isFuture ? 0 : getHeatmapLevel(count);
      const dateStr = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
      const tooltip = isFuture ? `${dateStr}: Upcoming` : count === 0 ? `${dateStr}: No practice` : `${dateStr}: ${count} mock session${count > 1 ? 's' : ''} completed`;
      result.push({ key, levelIdx, isToday, isFuture, tooltip });
    }
    return result;
  }, [activityData, year, todayK]);

  const totalSessions = cells.reduce((sum, c) => sum + (activityData[c.key] || 0), 0);

  return (
    <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 space-y-3 overflow-hidden">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#39d353] text-base">calendar_month</span>
          <h2 className="text-xs font-bold text-[var(--color-on-surface)] uppercase tracking-wider">Practice Activity Heatmap</h2>
        </div>
        <span className="text-[11px] text-[var(--color-on-surface-variant)]">{totalSessions} practice sessions in {year}</span>
      </div>

      {/* Scrollable heatmap container — only this scrolls horizontally on mobile */}
      <div className="overflow-x-auto w-full" style={{ WebkitOverflowScrolling: 'touch' }}>
        <div className="min-w-[680px]">
          <div className="flex justify-between text-[10px] font-semibold text-[var(--color-on-surface-variant)] px-1 pb-1">
            {['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'].map(m => <span key={m}>{m}</span>)}
          </div>
          <div className="inline-grid grid-rows-7 grid-flow-col gap-1 pb-1">
            {cells.map(({ key, levelIdx, isToday, isFuture, tooltip }) => (
              <div
                key={key}
                title={tooltip}
                className={`w-2.5 h-2.5 rounded-[2px] activity-square cursor-default
                  ${HEATMAP_LEVELS[levelIdx]}
                  ${isToday ? ' ring-1 ring-[#39d353] ring-offset-1 ring-offset-[var(--color-surface-container)]' : ''}
                  ${isFuture ? ' opacity-30' : ''}
                `}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between text-[10px] text-[var(--color-on-surface-variant)] pt-2 border-t border-[var(--color-outline-variant)]/40">
        <span>Scroll to explore all months.</span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          {HEATMAP_LEVELS.map((cls, i) => <span key={i} className={`w-2.5 h-2.5 rounded-[2px] ${cls}`} />)}
          <span>More</span>
        </div>
      </div>
    </section>
  );
}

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

export default function DashboardPage() {
  const sessionUser = getCachedUser();
  const [bookmarks, setBookmarks] = useState<any[]>([]);
  const [activeResume, setActiveResume] = useState<any>(null);
  const [sessions, setSessions] = useState<any[]>([]);
  const [activityData, setActivityData] = useState<Record<string, number>>({});

  useEffect(() => {
    getBookmarks()
      .then(data => setBookmarks(data))
      .catch(() => { /* silently ignore; bookmarks widget is non-critical */ });

    getResumes()
      .then(data => {
        const resumes: any[] = data.resumes ?? [];
        setActiveResume(resumes.find(r => r.isActive) || resumes[0] || null);
      })
      .catch(() => { /* non-critical; widget shows placeholder */ });

    getHistory()
      .then((data: any[]) => {
        setSessions(data);
        // Build activity map: count completed sessions per calendar day,
        // ignoring entries whose date is missing or unparseable.
        const map: Record<string, number> = {};
        data.forEach((s: any) => {
          const key = dateKeyFromInput(s?.date);
          if (!key) return;
          map[key] = (map[key] || 0) + 1;
        });
        setActivityData(map);
      })
      .catch(() => { /* non-critical; heatmap just shows empty */ });
  }, []);
  return (
    <div className="flex min-h-screen bg-[var(--color-surface)]">
      <SidebarNav />

      <main className="md:ml-16 lg:ml-56 flex-1 flex flex-col min-w-0 pb-16 md:pb-6">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-outline-variant)]/40 px-5 py-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">Candidate Portal</span>
            <h1 className="text-lg md:text-xl font-bold text-[var(--color-on-surface)] tracking-tight">Welcome back, {sessionUser?.name?.split(' ')[0] ?? 'there'}</h1>
          </div>
          <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
            <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{sessionUser?.name?.[0]?.toUpperCase() ?? '?'}</div>
            <span className="hidden md:inline">{sessionUser?.name ?? ''}</span>
          </Link>
        </header>

        {/* Dashboard Content */}
        <div className="p-5 lg:p-6 max-w-6xl mx-auto w-full space-y-5">
          {/* Hero Action Banner */}
          <div className="relative overflow-hidden rounded-2xl bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] p-6 lg:p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 shadow-xl">
            <div className="space-y-2.5 max-w-xl">
              <span className="inline-flex px-2.5 py-0.5 bg-[var(--color-primary)]/15 text-[var(--color-primary)] rounded-full text-[10px] font-bold uppercase tracking-wider border border-[var(--color-primary)]/30">
                System Ready • AI Model Active
              </span>
              <h2 className="text-2xl md:text-3xl font-bold text-[var(--color-on-surface)] leading-tight">Master your next tech interview.</h2>
              <p className="text-xs text-[var(--color-on-surface-variant)] leading-relaxed">
                Multi-agent AI evaluates your resume, generates targeted DSA & System Design questions, and grades solutions with real-time test cases.
              </p>
            </div>
            <div className="shrink-0 w-full lg:w-auto">
              <Link
                to="/test-setup"
                className="inline-flex items-center justify-center gap-2 rounded-full font-bold px-6 py-3 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-lg transition-all w-full lg:w-auto"
              >
                Start new interview
                <span className="material-symbols-outlined text-base">bolt</span>
              </Link>
            </div>
          </div>

          {/* Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Active Resume Card */}
            <div className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-4 flex flex-col justify-between space-y-3 hover:border-[var(--color-primary)]/40 transition-all">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-lg bg-[var(--color-secondary)]/20 text-[var(--color-secondary-light)] flex items-center justify-center">
                  <span className="material-symbols-outlined text-lg">description</span>
                </div>
                <Link to="/resume-library" className="text-[11px] font-bold text-[var(--color-primary)] hover:underline">Manage</Link>
              </div>
              <div>
                <span className="text-[10px] font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">Active Resume</span>
                {activeResume ? (
                  <>
                    <p className="text-sm font-bold text-[var(--color-on-surface)] truncate">{activeResume.fileName}</p>
                    <div className="mt-2 w-full bg-[var(--color-surface-highest)] h-1.5 rounded-full overflow-hidden">
                      <div className="bg-[var(--color-primary)] h-full" style={{ width: `${activeResume.parsedMatchScore ?? 0}%` }} />
                    </div>
                    <p className="text-[11px] text-[var(--color-on-surface-variant)] mt-1.5">Parsed {activeResume.parsedMatchScore ?? 0}% skills match rating</p>
                  </>
                ) : (
                  <p className="text-xs text-[var(--color-on-surface-variant)] mt-1">
                    No resume uploaded yet. <Link to="/resume-library" className="text-[var(--color-primary)] hover:underline">Upload one</Link>.
                  </p>
                )}
              </div>
            </div>

            {/* Streak Card — computed from real session data */}
            {(() => {
              // Calculate streak: consecutive days (up to today) that have at least one session
              let streak = 0;
              const now = new Date();
              for (let i = 0; i < 365; i++) {
                const d = new Date(now);
                d.setDate(d.getDate() - i);
                const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                if (activityData[k]) streak++;
                else if (i > 0) break;
              }
              return (
                <div className="bg-gradient-to-br from-[var(--color-secondary)] to-[#4b1ec9] rounded-2xl p-4 text-white flex flex-col justify-between space-y-3 shadow-md shadow-[var(--color-secondary)]/20">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider opacity-90">Practice Streak</span>
                    <span className="material-symbols-outlined text-yellow-300 text-lg">local_fire_department</span>
                  </div>
                  <div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-extrabold">{streak}</span>
                      <span className="text-xs font-semibold opacity-90">Days Active Streak</span>
                    </div>
                    <p className="text-[11px] opacity-80 mt-1">Updates automatically after each session!</p>
                  </div>
                </div>
              );
            })()}

            {/* Average Score Card — computed from real session history */}
            {(() => {
              const completed = sessions.filter(s => s.status === 'completed' && s.overallScore != null);
              const avg = completed.length > 0
                ? Math.round(completed.reduce((sum, s) => sum + s.overallScore, 0) / completed.length)
                : 0;
              const recentScores = completed.slice(-6);
              return (
                <div className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-4 flex flex-col justify-between space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">Average Score</span>
                    <span className="text-[10px] font-bold text-[var(--color-primary)] bg-[var(--color-primary)]/10 px-2 py-0.5 rounded-full">{completed.length} session{completed.length !== 1 ? 's' : ''}</span>
                  </div>
                  <div>
                    <span className="text-2xl font-extrabold text-[var(--color-on-surface)]">{avg > 0 ? `${avg}/100` : '—'}</span>
                    {recentScores.length > 0 ? (
                      <div className="h-10 w-full flex items-end gap-1.5 mt-2">
                        {recentScores.map((s, i) => (
                          <div
                            key={s.sessionId || i}
                            title={`${s.role}: ${s.overallScore}%`}
                            className={`w-full rounded-t hover:bg-[var(--color-primary)] transition-colors ${i === recentScores.length - 1 ? 'bg-[var(--color-primary)]' : 'bg-[var(--color-primary)]/40'}`}
                            style={{ height: `${s.overallScore}%` }}
                          />
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-[var(--color-on-surface-variant)] mt-2">Complete a session to see your score trend.</p>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Activity Heatmap */}
          <ActivityHeatmap activityData={activityData} />

          {/* AI Recommendation + Flagged Questions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* AI Recommendation */}
            <div className="lg:col-span-2 bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] rounded-2xl p-5 flex flex-col justify-between space-y-3 relative overflow-hidden">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-lg">auto_awesome</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-[var(--color-primary)] uppercase tracking-wider">Dynamic Gemini AI Recommendation</span>
                    <h3 className="text-sm font-bold text-[var(--color-on-surface)]">
                      {sessions.length === 0 ? 'Start your first mock interview' : `Focus: ${sessions[0]?.role ?? 'your target role'}`}
                    </h3>
                  </div>
                </div>
                <span className="text-[9px] px-2 py-0.5 bg-[var(--color-secondary)]/20 text-[var(--color-secondary-light)] rounded-full border border-[var(--color-secondary)]/30 font-semibold">Updated After Every Test</span>
              </div>
              <p className="text-xs text-[var(--color-on-surface-variant)] leading-relaxed">
                {sessions.length === 0
                  ? 'Upload a resume and complete your first session. Your personalized AI recommendation will appear here after analysis.'
                  : `Based on your last session in ${sessions[0]?.role ?? 'your role'}, we recommend focusing on data structures and system design fundamentals to improve your score.`
                }
              </p>
              <div className="pt-2 flex items-center justify-between border-t border-[var(--color-outline-variant)]/40 text-xs">
                <span className="text-[11px] text-[var(--color-on-surface-variant)]">Est. prep duration: 45 mins</span>
                <Link to="/test-setup" className="text-xs font-bold text-[var(--color-primary)] hover:underline flex items-center gap-1">
                  Start Targeted Practice
                  <span className="material-symbols-outlined text-xs">arrow_forward</span>
                </Link>
              </div>
            </div>

            {/* Bookmarked / Flagged Questions */}
            <div className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-4 flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-semibold text-[var(--color-on-surface-variant)] uppercase tracking-wider">Flagged Questions</h3>
                <Link to="/history" className="text-[11px] font-bold text-[var(--color-primary)] hover:underline">View All</Link>
              </div>
              <div className="space-y-2">
                {bookmarks.length === 0 ? (
                  <p className="text-[11px] text-[var(--color-on-surface-variant)] py-2">No bookmarks yet. Flag questions from your reports!</p>
                ) : bookmarks.slice(0, 3).map((bm: any) => {
                  const q = bm.questionId || {};
                  const phase = q.phase || 'dsa';
                  const title = q.questionText?.slice(0, 60) || 'Bookmarked question';
                  const sessionId = q.sessionId;
                  return (
                    <Link
                      key={bm._id}
                      to={sessionId ? `/report/${sessionId}` : '/history'}
                      className="block p-2.5 rounded-xl bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] hover:border-[var(--color-primary)]/40 transition-colors"
                    >
                      <span className={`text-[10px] font-bold block ${phase === 'dsa' ? 'text-[#60a5fa]' : 'text-[#f472b6]'}`}>
                        {phase === 'dsa' ? 'DSA' : phase === 'project' ? 'System Design' : 'Behavioral'}
                      </span>
                      <span className="text-xs text-[var(--color-on-surface)] font-medium truncate block">{title}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <AppFooter />
      </main>

      {/* AI Coach — pre-test assistant, desktop drawer / mobile overlay */}
      <AiCoach title="AI Pre-Test Assistant" titleIcon="bolt" />
      <MobileBottomNav />

    </div>
  );
}
