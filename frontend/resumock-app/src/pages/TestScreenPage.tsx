import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Timer } from '../components/Timer';
import { mockQuestions, mockUser } from '../mocks/mockData';
import type { Question } from '../types';


type Language = 'python' | 'javascript' | 'java' | 'cpp';

const EXT_MAP: Record<Language, string> = { python: 'py', javascript: 'js', java: 'java', cpp: 'cpp' };
const BADGE_CLASSES = {
  dsa: 'bg-[#60a5fa]/15 text-[#60a5fa] border border-[#60a5fa]/30',
  project: 'bg-[#f472b6]/15 text-[#f472b6] border border-[#f472b6]/30',
  culture: 'bg-[#34d399]/15 text-[#34d399] border border-[#34d399]/30',
};

type Judge0State = 'idle' | 'running' | 'passed';

function CodeEditor({ question, language }: { question: Question; language: Language }) {
  const code = question.codeTemplates[language] || question.codeTemplates.python;
  const lines = code.split('\n');
  return (
    <div className="p-4 flex-1 overflow-y-auto" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
      {lines.map((line, i) => (
        <div key={i} className="flex text-xs">
          <span className="w-8 text-[var(--color-outline-variant)] select-none text-right pr-3 shrink-0">{i + 1}</span>
          <span className="flex-1 whitespace-pre text-[var(--color-on-surface)]">{line}</span>
        </div>
      ))}
    </div>
  );
}

export default function TestScreenPage() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [language, setLanguage] = useState<Language>('python');
  const [judge0State, setJudge0State] = useState<Judge0State>('idle');
  const navigate = useNavigate();
  const q = mockQuestions[currentIdx];
  const total = mockQuestions.length;

  function navigateQuestion(dir: number) {
    if (dir === 1 && currentIdx === total - 1) { navigate('/processing'); return; }
    setCurrentIdx(prev => Math.max(0, Math.min(total - 1, prev + dir)));
    setJudge0State('idle');
  }

  function runJudge0() {
    setJudge0State('running');
    setTimeout(() => setJudge0State('passed'), 600);
  }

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
          <Timer initialSeconds={2700} onExpire={() => navigate('/processing')} />
          <button
            onClick={() => navigate('/processing')}
            className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-4 py-1.5 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-md"
          >
            Submit Interview
          </button>
          <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
            <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{mockUser.initials}</div>
            <span className="hidden md:inline">{mockUser.name}</span>
          </Link>
        </div>
      </header>


      {/* Split workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 min-h-0">
        {/* Left: Question Prompt */}
        <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 flex flex-col space-y-4 overflow-y-auto min-h-[35vh] lg:min-h-0 h-auto lg:h-[72vh] lg:max-h-[75vh]">

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase letter-spacing-wider ${BADGE_CLASSES[q.categoryBadge]}`}>
                {q.category}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--color-surface-highest)] text-[var(--color-on-surface-variant)] text-[10px] font-bold">{q.difficulty}</span>
            </div>
            <span className="text-[11px] text-[var(--color-on-surface-variant)]">Points: {q.points}</span>
          </div>

          <h1 className="text-xl font-extrabold text-[var(--color-on-surface)]">{q.title}</h1>

          <div
            className="text-xs text-[var(--color-on-surface-variant)] space-y-3 leading-relaxed"
            dangerouslySetInnerHTML={{ __html: q.statement }}
          />

          <div className="space-y-2 pt-2">
            <span className="text-[11px] font-bold text-[var(--color-primary)] uppercase tracking-wider">Example 1:</span>
            <div
              className="p-3 bg-[var(--color-surface-lowest)] border border-[var(--color-outline-variant)] rounded-xl text-xs text-[var(--color-on-surface)]"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
              dangerouslySetInnerHTML={{ __html: q.example }}
            />
          </div>

          <div className="space-y-2">
            <span className="text-[11px] font-bold text-[var(--color-primary)] uppercase tracking-wider">Constraints:</span>
            <ul
              className="list-disc pl-5 text-[11px] text-[var(--color-on-surface-variant)] space-y-0.5"
              style={{ fontFamily: "'JetBrains Mono', monospace" }}
              dangerouslySetInnerHTML={{ __html: q.constraints }}
            />
          </div>
        </section>

        {/* Right: Code Workspace */}
        <section className="bg-[var(--color-surface-lowest)] border border-[var(--color-outline-variant)] rounded-2xl flex flex-col overflow-hidden min-h-[45vh] lg:min-h-0 h-auto lg:h-[72vh] lg:max-h-[75vh]">

          {/* Editor bar */}
          <div className="px-4 py-2.5 bg-[var(--color-surface-container)] border-b border-[var(--color-outline-variant)] flex items-center justify-between">
            <div className="flex items-center gap-3 text-xs">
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
            </div>
            <button
              onClick={runJudge0}
              className="px-3 py-1 bg-[var(--color-surface-high)] hover:bg-[var(--color-surface-highest)] text-[var(--color-primary)] font-bold text-xs rounded-lg border border-[var(--color-outline-variant)] flex items-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-sm">play_arrow</span>
              Run Tests
            </button>
          </div>

          <CodeEditor question={q} language={language} />

          {/* Judge0 output */}
          <div className="p-3 bg-[var(--color-surface-container)] border-t border-[var(--color-outline-variant)] text-xs flex items-center justify-between" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            {judge0State === 'idle' && (
              <div className="flex items-center gap-2 text-[var(--color-primary)]">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                <span>Judge0: Ready for test case execution</span>
              </div>
            )}
            {judge0State === 'running' && (
              <div className="flex items-center gap-2 text-[var(--color-primary)] animate-pulse font-bold">
                <span className="material-symbols-outlined text-sm animate-spin">sync</span>
                <span>Running Judge0 Test Cases for Q{currentIdx + 1}...</span>
              </div>
            )}
            {judge0State === 'passed' && (
              <div className="flex items-center gap-2 text-[var(--color-primary)]">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                <span>Judge0: All 3/3 Test Cases Passed (Runtime: 38ms)</span>
              </div>
            )}
            <span className="text-[10px] text-[var(--color-on-surface-variant)]">
              {judge0State === 'passed' ? 'Memory: 16.1 MB' : 'Memory: -- MB'}
            </span>
          </div>
        </section>
      </main>

      {/* Bottom nav */}
      <footer className="bg-[var(--color-surface-lowest)] border-t border-[var(--color-outline-variant)]/40 py-3 px-5">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <button
            onClick={() => navigateQuestion(-1)}
            disabled={currentIdx === 0}
            className="px-4 py-2 border border-[var(--color-outline-variant)] text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] text-xs font-bold rounded-full flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="material-symbols-outlined text-sm">arrow_back</span>
            Previous
          </button>

          {/* Question dots */}
          <div className="hidden sm:flex items-center gap-2">
            {mockQuestions.map((_, i) => (
              <button
                key={i}
                onClick={() => { setCurrentIdx(i); setJudge0State('idle'); }}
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
            className="px-5 py-2 bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold text-xs rounded-full flex items-center gap-1.5 hover:bg-[var(--color-primary-hover)] transition-colors shadow-md"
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
