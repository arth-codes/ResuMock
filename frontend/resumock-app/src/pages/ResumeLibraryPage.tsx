import { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SidebarNav, MobileBottomNav } from '../components/SidebarNav';
import { mockResumes, mockUser } from '../mocks/mockData';

import type { Resume } from '../types';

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


export default function ResumeLibraryPage() {
  const [resumes, setResumes] = useState<Resume[]>(mockResumes);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  function handleSelectForTest(id: string) {
    setResumes(prev => prev.map(r => ({ ...r, isActive: r._id === id })));
    navigate('/test-setup');
  }

  function handleDelete(id: string) {
    if (confirm('Delete this resume from your library?')) {
      setResumes(prev => prev.filter(r => r._id !== id));
    }
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const newResume: Resume = {
      _id: `resume_${Date.now()}`,
      userId: 'user_001',
      fileName: file.name,
      cloudinaryUrl: '#',
      parsedData: {
        projects: ['Uploaded Project'],
        skills: ['TypeScript', 'React', 'Node.js'],
        experience: ['Software Engineer'],
      },
      uploadedAt: new Date().toISOString(),
      sizeDisplay: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
      parsedMatchScore: 85,
      isActive: false,
    };

    setResumes(prev => [...prev, newResume]);
    alert(`Successfully uploaded and parsed "${file.name}"!`);
  }

  const activeResume = resumes.find(r => r.isActive) || resumes[0];

  return (
    <div className="flex min-h-screen bg-[var(--color-surface)] text-[var(--color-on-surface)]">
      <SidebarNav />

      <main className="md:ml-16 lg:ml-56 flex-1 flex flex-col min-w-0 pb-16 md:pb-6">
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-[var(--color-surface)]/90 backdrop-blur-md border-b border-[var(--color-outline-variant)]/40 px-5 py-3 flex items-center justify-between">
          <div>
            <span className="text-[11px] font-semibold text-[var(--color-primary)] uppercase tracking-wider">Career Assets</span>
            <h1 className="text-lg md:text-xl font-bold text-[var(--color-on-surface)] tracking-tight">Resume Library</h1>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/test-setup" className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[var(--color-primary)] text-[var(--color-on-primary)] font-bold text-xs rounded-full hover:scale-105 transition-all">
              <span className="material-symbols-outlined text-sm">play_arrow</span>
              Use for Interview
            </Link>
            <Link to="/settings" className="flex items-center gap-2.5 p-1 pr-3 rounded-full border border-[var(--color-outline-variant)] bg-[var(--color-surface-container)] hover:border-[var(--color-primary)] transition-colors text-xs font-bold text-[var(--color-on-surface)]">
              <div className="w-7 h-7 rounded-full bg-[var(--color-secondary)] text-white flex items-center justify-center font-bold text-[11px]">{mockUser.initials}</div>
              <span className="hidden md:inline">{mockUser.name}</span>
            </Link>
          </div>
        </header>

        {/* Content Container */}
        <div className="p-5 lg:p-6 max-w-6xl mx-auto w-full space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-[var(--color-on-surface)]">Uploaded Resumes</h2>
              <p className="text-xs text-[var(--color-on-surface-variant)]">
                Manage the resumes used by our AI engine to generate custom DSA, system architecture, and behavioral questions.
              </p>
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-2 rounded-full font-bold cursor-pointer transition-all duration-200 px-4 py-2 text-xs bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)] flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-base">upload_file</span>
              Upload New Resume
            </button>
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              className="hidden"
              accept=".pdf,.doc,.docx"
            />
          </div>

          {/* Resumes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {resumes.map(r => (
              <div
                key={r._id}
                className={`rounded-2xl p-4 flex flex-col justify-between space-y-4 relative transition-all ${
                  r.isActive
                    ? 'bg-[var(--color-surface-high)] border-2 border-[var(--color-primary)]/60 shadow-lg shadow-[var(--color-primary)]/5'
                    : 'bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] hover:border-[var(--color-primary)]/40'
                }`}
              >
                {r.isActive && (
                  <div className="absolute top-3 right-3 px-2 py-0.5 bg-[var(--color-primary)]/20 text-[var(--color-primary)] text-[10px] font-bold rounded-full border border-[var(--color-primary)]/40">
                    ACTIVE FOR TEST
                  </div>
                )}
                <div className="space-y-2 pt-2">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${r.isActive ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]' : 'bg-[var(--color-secondary)]/20 text-[var(--color-secondary-light)]'}`}>
                    <span className="material-symbols-outlined text-xl">description</span>
                  </div>
                  <h3 className="text-sm font-bold text-[var(--color-on-surface)] truncate" title={r.fileName}>{r.fileName}</h3>
                  <p className="text-[11px] text-[var(--color-on-surface-variant)] flex items-center gap-1">
                    <span className="material-symbols-outlined text-xs">calendar_today</span>
                    Uploaded {new Date(r.uploadedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} • {r.sizeDisplay}
                  </p>
                </div>

                <div className="bg-[var(--color-surface-container)] p-3 rounded-xl border border-[var(--color-outline-variant)]/40 text-xs space-y-1.5">
                  <div className="flex justify-between items-center text-[10px] font-semibold text-[var(--color-on-surface-variant)]">
                    <span>Parsed Match Score</span>
                    <span className="text-[var(--color-primary)] font-bold">{r.parsedMatchScore}%</span>
                  </div>
                  <p className="text-[11px] text-[var(--color-on-surface)]">Key skills: {r.parsedData.skills.slice(0, 5).join(', ')}</p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => handleSelectForTest(r._id)}
                    className={`flex-1 py-2 text-center font-bold text-xs rounded-xl transition-colors ${
                      r.isActive
                        ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-hover)]'
                        : 'bg-[var(--color-surface-high)] text-[var(--color-on-surface)] hover:text-[var(--color-primary)] border border-[var(--color-outline-variant)] hover:border-[var(--color-primary)]'
                    }`}
                  >
                    Select for Test
                  </button>
                  <button
                    onClick={() => alert(`Previewing parsed data for "${r.fileName}"`)}
                    className="p-2 bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] hover:text-[var(--color-on-surface)] border border-[var(--color-outline-variant)] rounded-xl hover:border-[var(--color-primary)]/40"
                    title="Preview"
                  >
                    <span className="material-symbols-outlined text-base">visibility</span>
                  </button>
                  <button
                    onClick={() => handleDelete(r._id)}
                    className="p-2 bg-[var(--color-surface-container)] text-red-400 hover:text-red-300 border border-[var(--color-outline-variant)] rounded-xl hover:border-red-500/40"
                    title="Delete"
                  >
                    <span className="material-symbols-outlined text-base">delete</span>
                  </button>
                </div>
              </div>
            ))}

            {/* Drag & Drop Card */}
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[var(--color-outline-variant)] hover:border-[var(--color-primary)] rounded-2xl p-6 flex flex-col items-center justify-center text-center space-y-3 cursor-pointer group transition-all min-h-[220px]"
            >
              <div className="w-12 h-12 rounded-full bg-[var(--color-surface-container)] text-[var(--color-on-surface-variant)] group-hover:text-[var(--color-primary)] group-hover:bg-[var(--color-primary)]/10 flex items-center justify-center transition-colors">
                <span className="material-symbols-outlined text-2xl">cloud_upload</span>
              </div>
              <div>
                <p className="text-xs font-bold text-[var(--color-on-surface)] group-hover:text-[var(--color-primary)] transition-colors">Click or drag resume here</p>
                <p className="text-[10px] text-[var(--color-on-surface-variant)] mt-1">PDF, DOC, DOCX up to 5MB</p>
              </div>
            </div>
          </div>

          {/* Analysis Banner */}
          {activeResume && (
            <div className="bg-[var(--color-surface-container)] border border-[var(--color-outline-variant)] rounded-2xl p-5 space-y-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[var(--color-primary)] text-lg">analytics</span>
                <h3 className="text-sm font-bold text-[var(--color-on-surface)]">Resume Parsing Insights • {activeResume.fileName}</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="p-3.5 bg-[var(--color-surface-high)] rounded-xl border border-[var(--color-outline-variant)]/40 space-y-1">
                  <span className="text-[10px] font-bold text-[var(--color-primary)] uppercase">Top Technical Keywords</span>
                  <p className="text-[var(--color-on-surface)]">{activeResume.parsedData.skills.join(', ')}</p>
                </div>
                <div className="p-3.5 bg-[var(--color-surface-high)] rounded-xl border border-[var(--color-outline-variant)]/40 space-y-1">
                  <span className="text-[10px] font-bold text-[#f472b6] uppercase">Suggested Focus Areas</span>
                  <p className="text-[var(--color-on-surface)]">Sharding strategies, Distributed Caching, CI/CD pipeline details</p>
                </div>
                <div className="p-3.5 bg-[var(--color-surface-high)] rounded-xl border border-[var(--color-outline-variant)]/40 space-y-1">
                  <span className="text-[10px] font-bold text-[#60a5fa] uppercase">Recommended Interview Roles</span>
                  <p className="text-[var(--color-on-surface)]">Full-Stack Developer, Senior Backend Engineer, Software Architect</p>
                </div>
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
