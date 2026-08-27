import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarNav, MobileBottomNav } from '../components/SidebarNav';
import { ErrorState } from '../components/ErrorState';
import { getResumes, startInterview, getCachedUser } from '../lib/api';

import type { Difficulty, Resume } from '../types';

// Static UI config — no longer imported from mockData
const roleOptions: string[] = [
  'Frontend Developer', 'Backend Developer', 'Full-Stack Developer',
  'Software Engineer', 'Data Analyst', 'Data Scientist',
  'ML/AI Engineer', 'DevOps Engineer', 'Mobile Developer',
  'QA/SDET', 'Cybersecurity',
];

const difficultyOptions = [
  { value: 'easy' as const, label: 'Standard', sublabel: 'Mid-level bar', color: '#34d399' },
  { value: 'medium' as const, label: 'Tier 1 Tech', sublabel: 'Stripe / Linear bar', color: '#bef443' },
  { value: 'hard' as const, label: 'FAANG Hard', sublabel: 'Senior / Staff bar', color: '#f472b6' },
];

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

const sidebarContent = (
  <div className="hidden lg:block p-3.5 rounded-2xl bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)]/50 text-xs space-y-2">
    <div className="flex items-center gap-1.5 text-[var(--color-primary)] font-bold uppercase tracking-wider text-[10px]">
      <span className="material-symbols-outlined text-sm">tune</span>
      <span>Configuration</span>
    </div>
    <p className="text-[var(--color-on-surface-variant)] text-[11px]">Setup steps: 3 of 3 ready</p>
  </div>
);

export default function TestSetupPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loadingResumes, setLoadingResumes] = useState(true);
  const [resumesError, setResumesError] = useState(false);

  const [selectedResumeId, setSelectedResumeId] = useState('');
  const [selectedRole, setSelectedRole] = useState('Frontend Developer');
  const [targetCompany, setTargetCompany] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [loading, setLoading] = useState(false);
  const [startError, setStartError] = useState('');

  const navigate = useNavigate();
  const sessionUser = getCachedUser();

  useEffect(() => {
    getResumes()
      .then((data) => {
        const list = data.resumes ?? [];
        setResumes(list);
        if (list.length > 0) {
          const active = list.find((r: Resume) => r.isActive);
          setSelectedResumeId(active?._id ?? list[0]._id);
        }
      })
      .catch(() => setResumesError(true))
      .finally(() => setLoadingResumes(false));
  }, []);

  async function handleStartInterview() {
    if (!selectedResumeId) {
      setStartError('Please upload a resume first.');
      return;
    }
    setStartError('');
    setLoading(true);
    try {
      const company = targetCompany.trim() || 'General';
      const data = await startInterview(selectedResumeId, selectedRole, company);
      if (data?.session?._id) {
        sessionStorage.setItem('currentSessionId', data.session._id);
        navigate('/test-screen');
      } else {
        throw new Error('Invalid response structure');
      }
    } catch (err: any) {
      setStartError(err.message || 'Failed to start interview. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  if (loadingResumes) {
    return (
      <div className="flex min-h-screen bg-[var(--color-surface)] text-[var(--color-on-surface)]">
        <SidebarNav />
        <main className="md:ml-16 lg:ml-56 flex-1 flex items-center justify-center">
          <div className="w-8 h-8 rounded-lg bg-[var(--color-primary)] animate-spin" />
        </main>
      </div>
    );
  }

  if (resumesError) {
    return (
      <div className="flex min-h-screen bg-[var(--color-surface)] text-[var(--color-on-surface)]">
        <SidebarNav />
        <main className="md:ml-16 lg:ml-56 flex-1 flex items-center justify-center p-8">
          <ErrorState type="network" customAction={{ label: 'Retry', icon: 'refresh', onClick: () => window.location.reload() }} />
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-[var(--color-surface)] text-[var(--color-on-surface)]">
      <SidebarNav sidebarContent={sidebarContent} />

      <main className="md:ml-16 lg:ml-56 flex-1 flex flex-col min-w-0 pb-16 md:pb-6">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-outline-variant)]/40 px-5 py-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">Interview Preparation</span>
            <h1 className="text-lg md:text-xl font-bold text-[var(--color-on-surface)] tracking-tight">Configure Interview Session</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/dashboard" className="px-3 py-1.5 bg-[var(--color-surface-high)] text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] text-xs font-bold rounded-full transition-all">
              Cancel
            </Link>
            <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
              <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{sessionUser?.name?.[0]?.toUpperCase() ?? '?'}</div>
              <span className="hidden md:inline">{sessionUser?.name ?? ''}</span>
            </Link>
          </div>
        </header>

        {/* Setup Wizard */}
        <div className="p-5 lg:p-6 max-w-3xl mx-auto w-full space-y-6">
          <div className="space-y-1">
            <h2 className="text-2xl font-bold text-[var(--color-on-surface)]">Customize your practice test.</h2>
            <p className="text-xs text-[var(--color-on-surface-variant)]">
              Select your resume and job role so our multi-agent AI can generate relevant DSA, System Design, and Cultural fit questions.
            </p>
          </div>

          {/* Step 1: Resume */}
          <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-bold text-xs">1</div>
              <h3 className="text-sm font-bold text-[var(--color-on-surface)]">Select Active Resume</h3>
            </div>
            {resumes.length === 0 ? (
              <div className="p-4 border border-dashed border-[var(--color-outline-variant)] rounded-xl text-center space-y-3">
                <p className="text-xs text-[var(--color-on-surface-variant)]">No resumes found in your library.</p>
                <Link to="/resume-library" className="inline-flex items-center justify-center gap-2 rounded-full font-bold px-4 py-2 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]">
                  Upload Resume First
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {resumes.map(resume => {
                  const isSelected = selectedResumeId === resume._id;
                  return (
                    <div
                      key={resume._id}
                      onClick={() => setSelectedResumeId(resume._id)}
                      className={`p-3.5 rounded-xl flex items-center justify-between cursor-pointer transition-all ${isSelected
                        ? 'border-2 border-[var(--color-primary)] bg-[var(--color-surface-high)]'
                        : 'border border-[var(--color-outline-variant)] bg-[var(--color-surface)] hover:border-[var(--color-primary)]/40'
                        }`}
                    >
                      <div className="flex items-center gap-3 truncate">
                        <span className={`material-symbols-outlined ${isSelected ? 'text-[var(--color-primary)]' : 'text-[var(--color-secondary)]'}`}>description</span>
                        <div className="truncate">
                          <p className="text-xs font-bold text-[var(--color-on-surface)] truncate">{resume.fileName}</p>
                          <p className="text-[10px] text-[var(--color-on-surface-variant)]">{resume.isActive ? 'Active • ' : ''}Parsed {resume.parsedMatchScore}%</p>
                        </div>
                      </div>
                      <input type="radio" name="resume-select" readOnly checked={isSelected} className="accent-[var(--color-primary)]" />
                    </div>
                  );
                })}
              </div>
            )}
            {resumes.length > 0 && (
              <div className="flex justify-end">
                <Link to="/resume-library" className="text-[11px] font-bold text-[var(--color-primary)] hover:underline flex items-center gap-1">
                  Upload or manage resumes →
                </Link>
              </div>
            )}
          </section>

          {/* Step 2: Role */}
          <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-bold text-xs">2</div>
                <h3 className="text-sm font-bold text-[var(--color-on-surface)]">Select Target Role</h3>
              </div>
              <span className="text-[11px] text-[var(--color-on-surface-variant)]">Select one</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {roleOptions.map(role => (
                <button
                  key={role}
                  type="button"
                  onClick={() => setSelectedRole(role)}
                  className={`px-3.5 py-2 rounded-full font-semibold text-xs transition-all ${selectedRole === role
                    ? 'border border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold'
                    : 'border border-[var(--color-outline-variant)] bg-[var(--color-surface-high)] text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)]'
                    }`}
                >
                  {role}
                </button>
              ))}
            </div>
          </section>

          {/* Step 3: Company & Difficulty */}
          <section className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center font-bold text-xs">3</div>
              <h3 className="text-sm font-bold text-[var(--color-on-surface)]">Target Company & Difficulty Tier</h3>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">Target Company (Optional)</label>
                <input
                  type="text"
                  value={targetCompany}
                  onChange={e => setTargetCompany(e.target.value)}
                  placeholder="e.g. Stripe, Google, Microsoft, Netflix..."
                  className="w-full px-4 py-2.5 bg-[var(--color-surface-high)] border border-[var(--color-outline-variant)] rounded-xl text-xs text-[var(--color-on-surface)] focus:border-[var(--color-primary)] outline-none transition-colors placeholder:text-[var(--color-on-surface-variant)]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[var(--color-on-surface-variant)] mb-1.5">Difficulty Tier</label>
                <div className="grid grid-cols-3 gap-3">
                  {difficultyOptions.map(opt => (
                    <div
                      key={opt.value}
                      onClick={() => setSelectedDifficulty(opt.value)}
                      className={`p-3 rounded-xl text-center cursor-pointer transition-all ${selectedDifficulty === opt.value
                        ? 'border-2 border-[var(--color-primary)] bg-[var(--color-surface-high)] shadow-md shadow-[var(--color-primary)]/5'
                        : 'border border-[var(--color-outline-variant)] bg-[var(--color-surface-high)] hover:border-[var(--color-primary)]/40'
                        }`}
                    >
                      <span className="block text-xs font-bold" style={{ color: opt.color }}>{opt.label}</span>
                      <span className="text-[10px] text-[var(--color-on-surface-variant)]">{opt.sublabel}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Start Error message */}
          {startError && (
            <div className="p-3 bg-red-500/15 border border-red-500/30 text-red-500 rounded-xl text-xs font-semibold text-center">
              {startError}
            </div>
          )}

          {/* CTA */}
          <div className="pt-4 text-center space-y-3">
            <button
              onClick={handleStartInterview}
              disabled={loading || resumes.length === 0}
              className="w-full sm:w-2/3 inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 py-3.5 text-sm bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] shadow-xl disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <span className="material-symbols-outlined text-base animate-spin">sync</span>
                  Generating custom questions (takes few seconds)...
                </>
              ) : (
                <>
                  Start Mock Interview Now
                  <span className="material-symbols-outlined text-base">arrow_forward</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-[var(--color-on-surface-variant)]">Session length: ~45 mins • 10 Questions across DSA, System Architecture & Behavioral</p>
          </div>
        </div>

        <AppFooter />
      </main>

      <MobileBottomNav />
    </div>
  );
}
