import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { mockUser } from '../mocks/mockData';


const SUBTEXTS = [
  'Reviewing your DSA answers with Judge0 execution engine...',
  'Analyzing system architecture & API design tradeoffs...',
  'Evaluating behavioral responses against STAR methodology...',
  'Calculating SWOT metrics and finalizing your score report...',
];

type StreamStatus = 'running' | 'done';

export default function ProcessingPage() {
  const [progress, setProgress] = useState(0);
  const [subtextIdx, setSubtextIdx] = useState(0);
  const [streams, setStreams] = useState<StreamStatus[]>(['running', 'running', 'running']);
  const navigate = useNavigate();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      setProgress(prev => {
        const next = Math.min(100, prev + 1);

        if (next >= 30) setSubtextIdx(s => s === 0 ? 1 : s);
        if (next >= 65) setSubtextIdx(s => s === 1 ? 2 : s);
        if (next >= 90) setSubtextIdx(s => s === 2 ? 3 : s);

        if (next >= 30) setStreams(s => s[0] === 'running' ? ['done', s[1], s[2]] : s);
        if (next >= 65) setStreams(s => s[1] === 'running' ? [s[0], 'done', s[2]] : s);
        if (next >= 90) setStreams(s => s[2] === 'running' ? [s[0], s[1], 'done'] : s);

        if (next >= 100) {
          clearInterval(intervalRef.current!);
          setTimeout(() => navigate('/report/session_001'), 800);
        }
        return next;
      });
    }, 175);
    return () => clearInterval(intervalRef.current!);
  }, [navigate]);

  const streamConfigs = [
    { label: 'DSA Stream', color: '#60a5fa', desc: 'Code Logic & Complexity' },
    { label: 'System Design', color: '#f472b6', desc: 'Architecture & Tradeoffs' },
    { label: 'Behavioral', color: '#34d399', desc: 'Soft Skills & STAR' },
  ];

  return (
    <div className="bg-[var(--color-surface)] text-[var(--color-on-surface)] min-h-screen flex flex-col overflow-hidden">
      <header className="bg-[var(--color-surface-lowest)] border-b border-[var(--color-outline-variant)]/40 py-3.5 px-6 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-black text-lg">R</div>
          <span className="font-extrabold text-base text-[var(--color-on-surface)]">ResuMock AI Evaluator</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs text-[var(--color-on-surface-variant)]">
            <span className="w-2 h-2 rounded-full bg-[var(--color-primary)] animate-ping inline-block" />
            <span>Session #4421 Processing</span>
          </div>
          <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
            <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{mockUser.initials}</div>
            <span className="hidden md:inline">{mockUser.name}</span>
          </Link>
        </div>
      </header>


      {/* Central Processing */}
      <main className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-2xl mx-auto w-full space-y-8">
        {/* Pulse ring graphic */}
        <div className="relative w-48 h-48 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-2 border-[var(--color-primary)]/30 pulse-ring-anim" />
          <div className="absolute inset-4 rounded-full border border-[var(--color-secondary)]/40 pulse-ring-anim" style={{ animationDelay: '1s' }} />
          <div className="relative w-28 h-28 rounded-full bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] flex items-center justify-center shadow-2xl shadow-[var(--color-primary)]/10">
            <span className="material-symbols-outlined text-4xl text-[var(--color-primary)]" style={{ animation: 'spin 6s linear infinite' }}>psychology</span>
          </div>
        </div>

        {/* Headline */}
        <div className="space-y-2">
          <h1 className="text-2xl md:text-3xl font-extrabold text-[var(--color-on-surface)]">
            Grading your interview answers<span className="text-[var(--color-primary)]">...</span>
          </h1>
          <p className="text-xs text-[var(--color-on-surface-variant)] h-5 transition-all">{SUBTEXTS[subtextIdx]}</p>
        </div>

        {/* Stream cards */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-3 gap-3 text-left">
          {streamConfigs.map((s, i) => (
            <div key={i} className="p-3 bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase" style={{ color: s.color }}>{s.label}</span>
                {streams[i] === 'running' ? (
                  <span className="material-symbols-outlined text-sm text-[var(--color-primary)] animate-spin">sync</span>
                ) : (
                  <span className="material-symbols-outlined text-sm text-[var(--color-primary)]">check_circle</span>
                )}
              </div>
              <p className="text-xs font-bold text-[var(--color-on-surface)]">{s.desc}</p>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div className="w-full space-y-2">
          <div className="w-full bg-[var(--color-surface-high)] h-2 rounded-full overflow-hidden border border-[var(--color-outline-variant)]">
            <div
              className="bg-gradient-to-r from-[var(--color-secondary)] to-[var(--color-primary)] h-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-[var(--color-on-surface-variant)]" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            <span>Aggregating SWOT Report</span>
            <span>{progress}%</span>
          </div>
        </div>

        {/* Fallback link */}
        <div className="pt-2">
          <Link to="/report/session_001" className="text-xs text-[var(--color-primary)] hover:underline font-semibold flex items-center justify-center gap-1">
            View report directly →
          </Link>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[var(--color-surface-lowest)] border-t border-[var(--color-outline-variant)]/40 py-3.5 px-6 text-center text-xs text-[var(--color-on-surface-variant)]">
        <span>Please do not close this browser window while AI models generate your feedback.</span>
      </footer>
    </div>
  );
}
