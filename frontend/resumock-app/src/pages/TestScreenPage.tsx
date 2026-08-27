import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Timer } from '../components/Timer';
import { ErrorState } from '../components/ErrorState';
import { getSession, saveAnswer, runCode, getCachedUser, submitInterview } from '../lib/api';

import type { Question } from '../types';

type Language = 'python' | 'javascript' | 'java' | 'cpp';

const EXT_MAP: Record<Language, string> = { python: 'py', javascript: 'js', java: 'java', cpp: 'cpp' };
const LANGUAGE_IDS: Record<Language, number> = {
  python: 71,
  javascript: 63,
  java: 62,
  cpp: 54
};

const BADGE_CLASSES = {
  dsa: 'bg-[#60a5fa]/15 text-[#60a5fa] border border-[#60a5fa]/30',
  project: 'bg-[#f472b6]/15 text-[#f472b6] border border-[#f472b6]/30',
  culture: 'bg-[#34d399]/15 text-[#34d399] border border-[#34d399]/30',
  'culture-fit': 'bg-[#34d399]/15 text-[#34d399] border border-[#34d399]/30',
};

const DEFAULT_TEMPLATES: Record<string, string> = {
  python: `class Solution:\n    def solve(self):\n        # Write your code here\n        pass`,
  javascript: `function solve() {\n    // Write your code here\n}`,
  java: `class Solution {\n    public void solve() {\n        // Write your code here\n    }\n}`,
  cpp: `class Solution {\npublic:\n    void solve() {\n        // Write your code here\n    }\n};`
};

type Judge0State = 'idle' | 'running' | 'done' | 'error';

export default function TestScreenPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const [session, setSession] = useState<any>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [pasteFlags, setPasteFlags] = useState<Record<string, boolean>>({});

  const [currentIdx, setCurrentIdx] = useState(0);
  const [language, setLanguage] = useState<Language>('python');
  const [judge0State, setJudge0State] = useState<Judge0State>('idle');
  const [runResult, setRunResult] = useState<any>(null);
  const [isSaving, setIsSaving] = useState(false);

  const navigate = useNavigate();
  const sessionUser = getCachedUser();
  const sessionId = sessionStorage.getItem('currentSessionId');

  useEffect(() => {
    if (!sessionId) {
      setError(true);
      setLoading(false);
      return;
    }

    getSession(sessionId)
      .then((data) => {
        setSession(data.session);
        setQuestions(data.questions ?? []);

        const initialAnswers: Record<string, string> = {};
        const initialPaste: Record<string, boolean> = {};
        (data.answers ?? []).forEach((ans: any) => {
          initialAnswers[ans.questionId] = ans.submittedText || '';
          if (ans.pasteFlag) initialPaste[ans.questionId] = true;
        });
        setAnswers(initialAnswers);
        setPasteFlags(initialPaste);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [sessionId]);

  // Clean title extraction helper
  function getCleanTitle(qText: string) {
    if (!qText) return 'Question';
    const firstLine = qText.split('\n')[0].replace(/^#+\s*/, '').trim();
    return firstLine.length > 60 ? firstLine.substring(0, 57) + '...' : firstLine;
  }

  // Active question helper
  const q = questions[currentIdx];
  const total = questions.length;

  async function handleSaveCurrentAnswer() {
    if (!q || !sessionId) return;
    setIsSaving(true);
    try {
      const submittedText = answers[q._id] ?? '';
      const pasteFlag = pasteFlags[q._id] || false;
      await saveAnswer(sessionId, q._id, { submittedText, pasteFlag });
    } catch (err) {
      console.error('Failed to save answer:', err);
    } finally {
      setIsSaving(false);
    }
  }

  async function navigateQuestion(dir: number) {
    await handleSaveCurrentAnswer();
    if (dir === 1 && currentIdx === total - 1) {
      if (sessionId) submitInterview(sessionId).catch(() => {});
      navigate('/processing');
      return;
    }
    setCurrentIdx(prev => Math.max(0, Math.min(total - 1, prev + dir)));
    setJudge0State('idle');
    setRunResult(null);
  }

  async function jumpToQuestion(idx: number) {
    await handleSaveCurrentAnswer();
    setCurrentIdx(idx);
    setJudge0State('idle');
    setRunResult(null);
  }

  async function handleHeaderSubmit() {
    await handleSaveCurrentAnswer();
    if (sessionId) submitInterview(sessionId).catch(() => {});
    navigate('/processing');
  }

  async function runJudge0() {
    if (!q || !sessionId) return;
    setJudge0State('running');
    setRunResult(null);
    try {
      const code = answers[q._id] ?? DEFAULT_TEMPLATES[language];
      const result = await runCode(sessionId, q._id, code, LANGUAGE_IDS[language]);
      setRunResult(result);
      setJudge0State('done');
    } catch {
      setJudge0State('error');
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-surface)] flex items-center justify-center">
        <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] animate-spin" />
      </div>
    );
  }

  if (error || !q) {
    return (
      <div className="min-h-screen bg-[var(--color-surface)] flex items-center justify-center p-8">
        <ErrorState type="network" customAction={{ label: 'Return to Dashboard', icon: 'home', to: '/dashboard' }} />
      </div>
    );
  }

  const initialSeconds = session?.startedAt
    ? Math.max(0, 2700 - Math.floor((Date.now() - new Date(session.startedAt).getTime()) / 1000))
    : 2700;

  const categoryLabel = q.phase === 'dsa' ? 'DSA' : q.phase === 'project' ? 'System Design' : 'Behavioral';
  const categoryBadge = q.phase === 'culture-fit' ? 'culture' : q.phase;

  return (
    <div className="bg-[var(--color-surface)] text-[var(--color-on-surface)] min-h-screen flex flex-col text-sm" style={{ userSelect: 'none' }}>
      {/* Header */}
      <header className="bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)]/40 h-14 sticky top-0 z-50 px-5 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link to="/dashboard" className="flex items-center gap-2" title="Return to Dashboard">
            <div className="w-7 h-7 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-black text-sm">R</div>
            <span className="font-bold text-sm text-[var(--color-on-surface)] hidden sm:inline">ResuMock Test</span>
          </Link>
          <div className="h-4 w-px bg-[var(--color-outline-variant)]/60 hidden sm:block" />
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-[var(--color-on-surface-variant)]">Question {currentIdx + 1} of {total}</span>
            <div className="w-32 h-1.5 bg-[var(--color-surface-high)] rounded-full overflow-hidden hidden md:block">
              <div
                className="h-full bg-[var(--color-primary)] transition-all duration-300"
                style={{ width: `${((currentIdx + 1) / total) * 100}%` }}
              />
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Timer initialSeconds={initialSeconds} onExpire={() => navigate('/processing')} />
          <button
            onClick={handleHeaderSubmit}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-4 py-1.5 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-md disabled:opacity-60"
          >
            Submit Interview
          </button>
          <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
            <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{sessionUser?.name?.[0]?.toUpperCase() ?? '?'}</div>
            <span className="hidden md:inline">{sessionUser?.name ?? ''}</span>
          </Link>
        </div>
      </header>

      {/* Split workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">
        {/* Left: Question Prompt */}
        <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 flex flex-col space-y-4 overflow-y-auto min-h-[35vh] lg:min-h-0 h-auto lg:h-[72vh] lg:max-h-[75vh]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${BADGE_CLASSES[categoryBadge as keyof typeof BADGE_CLASSES]}`}>
                {categoryLabel}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--color-surface-highest)] text-[var(--color-on-surface-variant)] text-[10px] font-bold uppercase">{session?.difficulty || 'Medium'}</span>
            </div>
            <span className="text-[11px] text-[var(--color-on-surface-variant)]">Points: {q.phase === 'project' ? 150 : 100}</span>
          </div>

          <h1 className="text-xl font-extrabold text-[var(--color-on-surface)]">{getCleanTitle(q.questionText)}</h1>

          <div
            className="text-xs text-[var(--color-on-surface-variant)] space-y-3 leading-relaxed whitespace-pre-wrap"
          >
            {q.questionText}
          </div>
        </section>

        {/* Right: Code/Answer Workspace */}
        <section className="bg-[var(--color-surface-lowest)] border border-[var(--color-outline-variant)] rounded-2xl flex flex-col overflow-hidden min-h-[45vh] lg:min-h-0 h-auto lg:h-[72vh] lg:max-h-[75vh]">
          {/* Editor bar */}
          <div className="px-4 py-2.5 bg-[var(--color-surface-container)] border-b border-[var(--color-outline-variant)] flex items-center justify-between">
            <div className="flex items-center gap-3 text-xs">
              {q.phase === 'dsa' ? (
                <>
                  <span className="font-bold text-[var(--color-on-surface)]">Solution.{EXT_MAP[language]}</span>
                  <select
                    value={language}
                    onChange={e => setLanguage(e.target.value as Language)}
                    className="bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] rounded-lg px-2 py-1 text-xs text-[var(--color-on-surface-variant)] outline-none"
                  >
                    <option value="python">Python 3</option>
                    <option value="javascript">JavaScript (Node.js)</option>
                    <option value="java">Java 17</option>
                    <option value="cpp">C++ 20</option>
                  </select>
                </>
              ) : (
                <span className="font-bold text-[var(--color-on-surface)]">Response Editor</span>
              )}
            </div>
            {q.phase === 'dsa' && (
              <button
                onClick={runJudge0}
                disabled={judge0State === 'running'}
                className="px-3 py-1 bg-[var(--color-surface-high)] hover:bg-[var(--color-surface-highest)] text-[var(--color-primary)] font-bold text-xs rounded-lg border border-[var(--color-outline-variant)] flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">play_arrow</span>
                Run Tests
              </button>
            )}
          </div>

          {/* Editable Textarea Workspace */}
          <div className="flex-1 flex flex-col overflow-hidden relative">
            {q.phase === 'dsa' ? (
              <textarea
                value={answers[q._id] ?? DEFAULT_TEMPLATES[language]}
                onChange={e => setAnswers(prev => ({ ...prev, [q._id]: e.target.value }))}
                onPaste={() => setPasteFlags(prev => ({ ...prev, [q._id]: true }))}
                className="w-full h-full p-4 bg-[var(--color-surface-lowest)] text-[var(--color-on-surface)] font-mono text-xs outline-none resize-none flex-1 leading-normal"
                style={{ fontFamily: "'JetBrains Mono', monospace" }}
                spellCheck="false"
              />
            ) : (
              <textarea
                value={answers[q._id] || ''}
                onChange={e => setAnswers(prev => ({ ...prev, [q._id]: e.target.value }))}
                onPaste={() => setPasteFlags(prev => ({ ...prev, [q._id]: true }))}
                placeholder="Explain your approach, architectural trade-offs, and details here..."
                className="w-full h-full p-5 bg-[var(--color-surface-lowest)] text-[var(--color-on-surface)] font-sans text-sm outline-none resize-none flex-1 leading-relaxed"
                spellCheck="true"
              />
            )}
          </div>

          {/* Execution / Save status bar */}
          <div className="p-3 bg-[var(--color-surface-container)] border-t border-[var(--color-outline-variant)] text-xs flex items-center justify-between" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            {q.phase === 'dsa' ? (
              <>
                {judge0State === 'idle' && (
                  <div className="flex items-center gap-2 text-[var(--color-primary)]">
                    <span className="material-symbols-outlined text-sm">check_circle</span>
                    <span>Judge0: Ready for test case execution</span>
                  </div>
                )}
                {judge0State === 'running' && (
                  <div className="flex items-center gap-2 text-[var(--color-primary)] animate-pulse font-bold">
                    <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                    <span>Running Judge0 Test Cases...</span>
                  </div>
                )}
                {judge0State === 'done' && runResult && (
                  <div className="flex items-center gap-2 text-[var(--color-primary)]">
                    <span className="material-symbols-outlined text-sm">{runResult.passed === runResult.total ? 'check_circle' : 'warning'}</span>
                    <span>Judge0: Passed {runResult.passed}/{runResult.total} Test Cases {runResult.time !== null && `(Runtime: ${Math.round(runResult.time * 1000)}ms)`}</span>
                  </div>
                )}
                {judge0State === 'error' && (
                  <div className="flex items-center gap-2 text-red-500 font-bold">
                    <span className="material-symbols-outlined text-sm">error</span>
                    <span>Judge0: Compilation or execution error</span>
                  </div>
                )}
                <span className="text-[10px] text-[var(--color-on-surface-variant)]">
                  {runResult?.memory ? `Memory: ${(runResult.memory / 1024).toFixed(1)} MB` : 'Memory: -- MB'}
                </span>
              </>
            ) : (
              <div className="flex items-center gap-2 text-[var(--color-primary)]">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                <span>Response automatically saved on navigation</span>
              </div>
            )}
          </div>
        </section>
      </main>

      {/* Bottom nav */}
      <footer className="bg-[var(--color-surface-lowest)] border-t border-[var(--color-outline-variant)]/40 py-3 px-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigateQuestion(-1)}
            disabled={currentIdx === 0 || isSaving}
            className="px-4 py-2 border border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Previous
          </button>

          {/* Question dots */}
          <div className="hidden sm:flex items-center gap-2">
            {questions.map((_, i) => (
              <button
                key={i}
                disabled={isSaving}
                onClick={() => jumpToQuestion(i)}
                title={`Q${i + 1}`}
                className={`rounded-full transition-all ${
                  i === currentIdx
                    ? 'w-3.5 h-3.5 bg-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/40'
                    : i < currentIdx
                      ? 'w-2.5 h-2.5 bg-[var(--color-primary)]'
                      : 'w-2.5 h-2.5 bg-[var(--color-surface-highest)] hover:bg-[var(--color-primary)]/50'
                }`}
              />
            ))}
          </div>

          <button
            onClick={() => navigateQuestion(1)}
            disabled={isSaving}
            className="px-5 py-2 bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold text-xs rounded-full flex items-center gap-1.5 hover:bg-[var(--color-primary-hover)] transition-colors shadow-md disabled:opacity-60"
          >
            {currentIdx === total - 1 ? (
              <>Submit Interview <span className="material-symbols-outlined text-sm">check_circle</span></>
            ) : (
              <>Next Question <span className="material-symbols-outlined text-sm">arrow_forward</span></>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
}
